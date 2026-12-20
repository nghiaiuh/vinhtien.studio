import {
  advanceCarouselMotion,
  beginCarouselDrag,
  buildTiledCarouselLayout,
  carouselMaxSpeed,
  createCarouselMotion,
  endCarouselDrag,
  itemAxisCenter,
  moveCarouselDrag,
  moveCarouselWheel,
  normalizeWheelDelta,
  offsetToCenterSlide,
  wrapOffset,
  type CarouselInputSlide,
  type CarouselLayout,
  type LaidOutCarouselSlide,
} from '@/core/interaction/carousel-motion';
import { createImageTextureLoader, type CachedTexture } from './shader-utils';
import {
  GLSL_COMPUTE_COVER_BOUNDS,
  UNIT_QUAD_VERTS,
  bindContextLifecycle,
  initQuadProgram,
  syncCanvasDpr,
} from './gl-runtime';

export type FilmstripViewportBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
  vertical: boolean;
  compact: boolean;
};

export type FilmstripRendererOptions = {
  onCenteredSlideChange?: (slide: LaidOutCarouselSlide | null) => void;
  onWebGLUnavailable?: () => void;
  onWebGLAvailable?: () => void;
};

const VERTEX_SOURCE = `
attribute vec2 a_position;
uniform vec2 u_viewport;
uniform vec4 u_slideRect;
varying vec2 v_uv;

void main() {
  v_uv = a_position;
  float px = u_slideRect.x + a_position.x * u_slideRect.z;
  float py = u_slideRect.y + a_position.y * u_slideRect.w;
  float ndcX = (px / max(u_viewport.x, 1.0)) * 2.0 - 1.0;
  float ndcY = 1.0 - (py / max(u_viewport.y, 1.0)) * 2.0;
  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
}
`;

// Direct GLSL ES 1.00 translation of thomasgertenbach.com's SLIDE_WGSL,
// cover-cropped cleanly into 4:5 or 16:9 quantized slide boxes.
const FRAGMENT_SOURCE = `
precision highp float;

uniform sampler2D u_image;
uniform vec4 u_slideRect;
uniform vec4 u_stripBounds;
uniform float u_fade;
uniform float u_feather;
uniform float u_stripFeather;
uniform float u_compact;
uniform float u_vertical;
uniform float u_focus;
uniform float u_naturalAspect;
uniform float u_slotAspect;

varying vec2 v_uv;

float slideRoundedBox(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + vec2(radius);
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - radius;
}

${GLSL_COMPUTE_COVER_BOUNDS}

vec3 sampleCover(vec2 uv, float boxAspect, float texAspect) {
  vec4 bounds = computeCoverBounds(boxAspect, texAspect, 0.5);
  vec2 coverUv = mix(bounds.xy, bounds.zw, uv);
  return texture2D(u_image, clamp(coverUv, 0.002, 0.998)).rgb;
}

void main() {
  vec2 size = u_slideRect.zw;
  float stripLeft = u_stripBounds.x;
  float stripTop = u_stripBounds.y;
  float stripW = max(u_stripBounds.z, 1.0);
  float stripH = max(u_stripBounds.w, 1.0);
  float stripRight = stripLeft + stripW;
  float stripBottom = stripTop + stripH;
  float centerX = stripLeft + stripW * 0.5;
  float centerY = stripTop + stripH * 0.5;

  float worldX = u_slideRect.x + v_uv.x * size.x;
  float worldY = u_slideRect.y + v_uv.y * size.y;

  // Normalized distance from window center (0 at middle -> 1 at roll ends).
  float stripDistance = mix(
    abs(worldX - centerX) / max(stripW * 0.5, 1.0),
    abs(worldY - centerY) / max(stripH * 0.5, 1.0),
    u_vertical
  );
  float centerFocus = 1.0 - smoothstep(mix(0.48, 0.68, u_compact), mix(0.95, 0.97, u_compact), stripDistance);

  // CRT / filmstrip parabolic curve in normal view; completely straight when focused.
  float edgeDistance = min(stripDistance, 1.0);
  float crossScale = mix(1.0 - edgeDistance * edgeDistance * 0.12 * (1.0 - u_focus), 1.0, u_compact);
  float widthScale = mix(1.0, crossScale, u_vertical);
  float heightScale = mix(crossScale, 1.0, u_vertical);
  vec2 coord = vec2(
    (v_uv.x - 0.5) / max(widthScale, 0.01) + 0.5,
    (v_uv.y - 0.5) / max(heightScale, 0.01) + 0.5
  );

  if (coord.x < -0.02 || coord.x > 1.02 || coord.y < -0.02 || coord.y > 1.02) {
    discard;
  }

  // Diagonal wipe reveal across the strip.
  vec2 wipeCoord = vec2(
    (worldX - stripLeft) / stripW,
    (worldY - stripTop) / stripH
  );
  float along = (1.0 - wipeCoord.x + wipeCoord.y) * 0.5;
  float wipeSoft = 0.16;
  float wipeOvershoot = 0.10;
  float wipeT = u_fade * (1.0 + wipeSoft + wipeOvershoot);
  float wipeMask = smoothstep(along, along + wipeSoft, wipeT);
  if (wipeMask <= 0.001) discard;

  float wipeD = abs(along - (wipeT - wipeSoft * 0.45));
  float glow = (smoothstep(0.12, 0.0, wipeD) * 0.55 + smoothstep(0.045, 0.0, wipeD))
    * smoothstep(0.02, 0.12, u_fade) * smoothstep(1.0, 0.72, u_fade);

  // Cover-crop natural texture cleanly into the snapped 4:5 or 16:9 slide frame.
  vec3 sampledRgb = sampleCover(coord, u_slotAspect, u_naturalAspect);

  // Subtle paper-white edge wash on white Home bg; fades out completely in dark Focus Mode.
  float wash = mix(0.22, 0.01, centerFocus) * (1.0 - u_focus);
  vec3 washColor = vec3(1.0, 1.0, 1.0);
  float brightness = mix(mix(1.05, 1.0, centerFocus), 1.0, u_focus);
  vec3 washed = mix(washColor, sampledRgb, vec3(1.0 - wash)) * brightness;
  vec3 glowColor = vec3(1.0, 0.985, 0.94);
  vec3 finalColor = washed + glowColor * (glow * 0.14);

  // Keep exact outer filmstrip perimeter feathering & rounded corner softness across normal & focus modes.
  float imageFeather = max(mix(u_feather, min(u_feather, 0.008), centerFocus), 0.0005);
  float verticalFeather = mix(imageFeather, min(imageFeather, 0.008), u_compact);
  float edgeAlpha =
    smoothstep(0.0, imageFeather, coord.x) *
    smoothstep(0.0, imageFeather, 1.0 - coord.x) *
    smoothstep(0.0, verticalFeather, coord.y) *
    smoothstep(0.0, verticalFeather, 1.0 - coord.y);

  vec2 p = (coord - vec2(0.5)) * size;
  float radius = min(size.x, size.y) * mix(0.032, 0.02, u_focus);
  float roundSdf = slideRoundedBox(p, size * 0.5, radius);
  float roundFeather = max(min(size.x, size.y) * 0.012, 1.5);
  float roundedMask = smoothstep(roundFeather, -roundFeather, roundSdf);

  // Left/right roll fade (or top/bottom on compact vertical mobile strip).
  float sf = max(u_stripFeather, 2.0);
  float stripEdge = smoothstep(stripLeft, stripLeft + sf, worldX)
                  * smoothstep(stripRight, stripRight - sf, worldX);
  float endEdge = mix(1.0,
    smoothstep(stripTop, stripTop + sf, worldY) * smoothstep(stripBottom, stripBottom - sf, worldY),
    u_vertical);

  // Compact mobile overall rounded window mask.
  float silhouette = 1.0;
  if (u_compact > 0.5) {
    vec2 halfWin = vec2(stripW, stripH) * 0.5;
    float winR = min(halfWin.x, halfWin.y) * 0.09;
    float winSdf = slideRoundedBox(vec2(worldX - centerX, worldY - centerY), halfWin, winR);
    silhouette = smoothstep(2.0, -2.0, winSdf);
  }

  float alpha = edgeAlpha * roundedMask * stripEdge * endEdge * silhouette * wipeMask;
  if (alpha <= 0.001) discard;

  gl_FragColor = vec4(finalColor * alpha, alpha);
}
`;

export function createFilmstripRenderer(
  canvas: HTMLCanvasElement,
  options: FilmstripRendererOptions = {}
) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    depth: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    options.onWebGLUnavailable?.();
    return null;
  }

  let program: WebGLProgram;
  let vbo: WebGLBuffer;
  let uViewport: WebGLUniformLocation | null;
  let uSlideRect: WebGLUniformLocation | null;
  let uStripBounds: WebGLUniformLocation | null;
  let uFade: WebGLUniformLocation | null;
  let uFeather: WebGLUniformLocation | null;
  let uStripFeather: WebGLUniformLocation | null;
  let uCompact: WebGLUniformLocation | null;
  let uVertical: WebGLUniformLocation | null;
  let uFocus: WebGLUniformLocation | null;
  let uNaturalAspect: WebGLUniformLocation | null;
  let uSlotAspect: WebGLUniformLocation | null;
  let uImage: WebGLUniformLocation | null;
  const initializeResources = () => {
    const setup = initQuadProgram(gl, {
      vertexSource: VERTEX_SOURCE,
      fragmentSource: FRAGMENT_SOURCE,
      label: 'Filmstrip',
      vertices: UNIT_QUAD_VERTS,
      blendPremultiplied: true,
    });
    if (!setup) return false;
    program = setup.program;
    vbo = setup.buffer;

    uViewport = gl.getUniformLocation(program, 'u_viewport');
    uSlideRect = gl.getUniformLocation(program, 'u_slideRect');
    uStripBounds = gl.getUniformLocation(program, 'u_stripBounds');
    uFade = gl.getUniformLocation(program, 'u_fade');
    uFeather = gl.getUniformLocation(program, 'u_feather');
    uStripFeather = gl.getUniformLocation(program, 'u_stripFeather');
    uCompact = gl.getUniformLocation(program, 'u_compact');
    uVertical = gl.getUniformLocation(program, 'u_vertical');
    uFocus = gl.getUniformLocation(program, 'u_focus');
    uNaturalAspect = gl.getUniformLocation(program, 'u_naturalAspect');
    uSlotAspect = gl.getUniformLocation(program, 'u_slotAspect');
    uImage = gl.getUniformLocation(program, 'u_image');
    gl.uniform1i(uImage, 0);
    return true;
  };
  if (!initializeResources()) {
    options.onWebGLUnavailable?.();
    return null;
  }

  let disposed = false;
  let contextLost = false;
  let notifyAvailableAfterDraw = true;
  let fade = 0;
  let focusAmount = 0;
  let reducedMotion = false;
  let rafId = 0;
  let lastTime = 0;
  let lastCenteredId: string | null = null;
  let rawSlides: CarouselInputSlide[] = [];
  let pendingCenterSourceIndex = 0;

  let viewportW = canvas.clientWidth || window.innerWidth;
  let viewportH = canvas.clientHeight || window.innerHeight;
  let stripBounds: FilmstripViewportBounds = {
    left: 0,
    top: 0,
    width: viewportW,
    height: viewportH,
    vertical: false,
    compact: false,
  };
  let layout: CarouselLayout = { items: [], period: 1, size: 1, gap: 0, vertical: false };
  const motion = createCarouselMotion(0, false);

  const textureLoader = createImageTextureLoader(gl, {
    maxTextureDimension: 1024,
    maxTextureBytes: 96 * 1024 * 1024,
    flipY: false,
    mipmaps: true,
    isUnavailable: () => disposed || contextLost,
  });
  const requestedTextures = new Map<string, Promise<CachedTexture | null>>();

  const ensureTexture = (src: string): CachedTexture | null => {
    const cached = textureLoader.getCached(src);
    if (cached) return cached;
    if (requestedTextures.has(src)) return null;
    const request = textureLoader.loadTexture(src);
    requestedTextures.set(src, request);
    void request.then((entry) => {
      if (requestedTextures.get(src) !== request) return;
      requestedTextures.delete(src);
      if (disposed || !entry) return;
      const needsAspectUpdate = rawSlides.some(
        (s) => s.src === src && Math.abs(s.aspect - entry.width / Math.max(entry.height, 1)) > 0.02
      );
      if (needsAspectUpdate) {
        rawSlides = rawSlides.map((s) =>
          s.src === src ? { ...s, aspect: entry.width / Math.max(entry.height, 1) } : s
        );
        rebuildLayout(false);
      }
      scheduleFrame();
    });
    return null;
  };

  const syncCanvasSize = () => {
    const rect = canvas.getBoundingClientRect();
    viewportW = Math.max(1, rect.width || window.innerWidth);
    viewportH = Math.max(1, rect.height || window.innerHeight);
    syncCanvasDpr(gl, canvas, viewportW, viewportH, Math.min(window.devicePixelRatio || 1, 2));
  };

  const rebuildLayout = (centerTarget = false) => {
    const prevSize = layout.size;
    if (!rawSlides.length) {
      layout = { items: [], period: 1, size: 1, gap: 0, vertical: stripBounds.vertical };
      return;
    }
    const spanSize = stripBounds.vertical ? stripBounds.height : stripBounds.width;
    const crossSize = stripBounds.vertical ? stripBounds.width * 0.88 : stripBounds.height;
    layout = buildTiledCarouselLayout(rawSlides, spanSize, crossSize, undefined, {
      vertical: stripBounds.vertical,
      maxExtent: stripBounds.vertical ? stripBounds.height * 0.82 : Infinity,
    });

    if (centerTarget) {
      const matchIndex = Math.max(
        0,
        layout.items.findIndex((item) => item.sourceIndex === pendingCenterSourceIndex)
      );
      const centeredOffset = offsetToCenterSlide(layout, matchIndex);
      motion.offset = centeredOffset;
      motion.target = centeredOffset;
      motion.velocity = 0;
      motion.autoVelocity = 0;
    } else if (prevSize > 1 && layout.size > 1 && Math.abs(layout.size - prevSize) > 0.05) {
      const scale = layout.size / prevSize;
      const wrapped = wrapOffset(motion.offset * scale, layout.period);
      const targetDelta = (motion.target - motion.offset) * scale;
      motion.offset = wrapped;
      motion.target = wrapped + targetDelta;
      motion.velocity *= scale;
      motion.autoVelocity *= scale;
    }
  };

  const getSlideRect = (item: LaidOutCarouselSlide) => {
    const centerX = stripBounds.left + stripBounds.width * 0.5;
    const centerY = stripBounds.top + stripBounds.height * 0.5;
    const stripCenter = stripBounds.vertical ? centerY : centerX;
    const axisCenter = itemAxisCenter(item, motion.offset, stripCenter, layout.period);
    const cx = stripBounds.vertical ? centerX : axisCenter;
    const cy = stripBounds.vertical ? axisCenter : centerY;
    return {
      left: cx - item.width * 0.5,
      top: cy - item.height * 0.5,
      width: item.width,
      height: item.height,
      center: axisCenter,
    };
  };

  const notifyCenteredSlide = () => {
    if (!layout.items.length || !options.onCenteredSlideChange) return;
    const stripCenter = stripBounds.vertical
      ? stripBounds.top + stripBounds.height * 0.5
      : stripBounds.left + stripBounds.width * 0.5;
    let closest: LaidOutCarouselSlide | null = null;
    let minDistance = Infinity;
    for (const item of layout.items) {
      const rect = getSlideRect(item);
      const d = Math.abs(rect.center - stripCenter);
      if (d < minDistance) {
        minDistance = d;
        closest = item;
      }
    }
    const logicalKey = closest ? `${closest.exhibitId ?? ''}:${closest.sourceIndex}` : null;
    if (logicalKey !== lastCenteredId) {
      lastCenteredId = logicalKey;
      options.onCenteredSlideChange(closest);
    }
  };

  const renderFrame = (now: number) => {
    rafId = 0;
    if (disposed || contextLost) return;
    const delta = lastTime > 0 ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;

    syncCanvasSize();
    const axisSize = stripBounds.vertical ? stripBounds.width : stripBounds.height;
    if (fade > 0.01 && layout.items.length) {
      advanceCarouselMotion(motion, delta, now, axisSize, reducedMotion);
      const unwrappedOffset = motion.offset;
      const wrappedOffset = wrapOffset(unwrappedOffset, layout.period);
      motion.offset = wrappedOffset;
      motion.target += wrappedOffset - unwrappedOffset;
    }
    notifyCenteredSlide();

    gl.clear(gl.COLOR_BUFFER_BIT);
    if (fade <= 0.005 || !layout.items.length) {
      lastTime = 0;
      return;
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.uniform2f(uViewport, viewportW, viewportH);
    gl.uniform4f(
      uStripBounds,
      stripBounds.left,
      stripBounds.top,
      stripBounds.width,
      stripBounds.height
    );
    gl.uniform1f(uFade, fade);
    gl.uniform1f(uFeather, 0.075);
    const baseFeather = stripBounds.vertical
      ? stripBounds.height * 0.11
      : Math.max(stripBounds.width * 0.1, stripBounds.height * 0.14) * (stripBounds.compact ? 0.6 : 1);
    gl.uniform1f(uStripFeather, baseFeather);
    gl.uniform1f(uCompact, stripBounds.compact ? 1 : 0);
    gl.uniform1f(uVertical, stripBounds.vertical ? 1 : 0);
    gl.uniform1f(uFocus, focusAmount);

    const viewLow = stripBounds.vertical ? stripBounds.top : stripBounds.left;
    const viewHigh = stripBounds.vertical
      ? stripBounds.top + stripBounds.height
      : stripBounds.left + stripBounds.width;

    let drewImage = false;
    for (const item of layout.items) {
      const rect = getSlideRect(item);
      const extent = stripBounds.vertical ? rect.height : rect.width;
      if (rect.center + extent * 0.5 < viewLow - 4 || rect.center - extent * 0.5 > viewHigh + 4) {
        // Warm nearby upcoming slides within 1 viewport width outside the strip.
        if (
          rect.center + extent * 0.5 >= viewLow - extent * 2 &&
          rect.center - extent * 0.5 <= viewHigh + extent * 2
        ) {
          ensureTexture(item.src);
        }
        continue;
      }

      const entry = ensureTexture(item.src);
      if (!entry) continue;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      const texAspect = entry.width / Math.max(entry.height, 1);
      gl.uniform4f(uSlideRect, rect.left, rect.top, rect.width, rect.height);
      gl.uniform1f(uNaturalAspect, texAspect);
      gl.uniform1f(uSlotAspect, item.slotAspect);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      drewImage = true;
    }

    if (drewImage && notifyAvailableAfterDraw) {
      notifyAvailableAfterDraw = false;
      options.onWebGLAvailable?.();
    }

    const moving = Math.abs(motion.target - motion.offset) > 0.01 ||
      Math.abs(motion.velocity) > 0.01 || Math.abs(motion.autoVelocity) > 0.01;
    if ((!motion.paused && !reducedMotion) || moving) scheduleFrame();
    else lastTime = 0;
  };

  function scheduleFrame() {
    if (!rafId && !disposed && !contextLost) rafId = requestAnimationFrame(renderFrame);
  }

  const unbindContextLifecycle = bindContextLifecycle(
    canvas,
    () => {
      contextLost = true;
      textureLoader.clear();
      requestedTextures.clear();
      options.onWebGLUnavailable?.();
      cancelAnimationFrame(rafId);
      rafId = 0;
    },
    () => {
      if (disposed || !initializeResources()) return;
      contextLost = false;
      notifyAvailableAfterDraw = true;
      lastTime = 0;
      scheduleFrame();
    }
  );
  scheduleFrame();

  return {
    setSlides(slides: CarouselInputSlide[], centerSourceIndex = 0) {
      rawSlides = slides;
      pendingCenterSourceIndex = centerSourceIndex;
      lastCenteredId = null;
      rebuildLayout(true);
      for (const slide of slides) ensureTexture(slide.src);
      scheduleFrame();
    },
    setViewportBounds(nextBounds: FilmstripViewportBounds) {
      const changed =
        Math.abs(nextBounds.left - stripBounds.left) > 0.1 ||
        Math.abs(nextBounds.top - stripBounds.top) > 0.1 ||
        Math.abs(nextBounds.width - stripBounds.width) > 0.1 ||
        Math.abs(nextBounds.height - stripBounds.height) > 0.1 ||
        nextBounds.vertical !== stripBounds.vertical ||
        nextBounds.compact !== stripBounds.compact;
      stripBounds = nextBounds;
      if (changed) rebuildLayout(false);
      if (changed) scheduleFrame();
    },
    setFade(nextFade: number) {
      fade = Math.max(0, Math.min(1, nextFade));
      scheduleFrame();
    },
    setFocus(nextFocus: number) {
      focusAmount = Math.max(0, Math.min(1, nextFocus));
      scheduleFrame();
    },
    setPaused(paused: boolean) {
      motion.paused = paused;
      if (!paused) motion.lastInputAt = performance.now() - 900;
      scheduleFrame();
    },
    setReducedMotion(reduce: boolean) {
      reducedMotion = reduce;
      scheduleFrame();
    },
    beginDrag() {
      beginCarouselDrag(motion, performance.now());
      scheduleFrame();
    },
    moveDrag(deltaAxisPx: number) {
      moveCarouselDrag(motion, deltaAxisPx, performance.now());
      scheduleFrame();
    },
    endDrag(cancelled = false) {
      const size = stripBounds.vertical ? stripBounds.width : stripBounds.height;
      endCarouselDrag(motion, performance.now(), carouselMaxSpeed(size), cancelled);
      scheduleFrame();
    },
    applyWheel(event: { deltaX?: number; deltaY?: number; deltaMode?: number }) {
      const delta = normalizeWheelDelta(event, stripBounds.height);
      moveCarouselWheel(motion, delta * 0.85, performance.now());
      scheduleFrame();
    },
    hitTest(clientX: number, clientY: number): LaidOutCarouselSlide | null {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (
        x < stripBounds.left ||
        x > stripBounds.left + stripBounds.width ||
        y < stripBounds.top ||
        y > stripBounds.top + stripBounds.height
      ) {
        return null;
      }
      for (const item of layout.items) {
        const box = getSlideRect(item);
        if (x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height) {
          return item;
        }
      }
      return null;
    },
    centerSlide(sourceIndex: number) {
      const currentWrapped = wrapOffset(motion.offset, layout.period);
      let bestDelta = Infinity;
      for (let idx = 0; idx < layout.items.length; idx += 1) {
        if (layout.items[idx].sourceIndex !== sourceIndex) continue;
        const desiredWrapped = offsetToCenterSlide(layout, idx);
        let delta = desiredWrapped - currentWrapped;
        if (delta > layout.period * 0.5) delta -= layout.period;
        if (delta < -layout.period * 0.5) delta += layout.period;
        if (Math.abs(delta) < Math.abs(bestDelta)) bestDelta = delta;
      }
      if (!Number.isFinite(bestDelta)) return;
      motion.target = motion.offset + bestDelta;
      motion.velocity = 0;
      motion.autoVelocity = 0;
      motion.lastInputAt = performance.now();
      scheduleFrame();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      unbindContextLifecycle();
      textureLoader.clear();
      requestedTextures.clear();
      gl.deleteBuffer(vbo);
      gl.deleteProgram(program);
    },
  };
}
