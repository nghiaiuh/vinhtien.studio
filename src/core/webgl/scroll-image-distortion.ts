import { createImageTextureLoader } from './shader-utils';
import {
  GLSL_COMPUTE_COVER_BOUNDS,
  UNIT_QUAD_VERTS,
  bindContextLifecycle,
  initQuadProgram,
  syncCanvasDpr,
} from './gl-runtime';

export type DistortionItem = {
  element: HTMLElement;
  src: string;
  getRect: (scrollY: number) => { left: number; top: number; width: number; height: number };
};

// Exact constants matched to bybang.co's ScrollImageDistortion shader & scroll response:
// - 800 px/s (13.33 px/frame @60Hz -> velocityScale = 0.075) saturates curl intensity to 1.0
// - 48ms scroll hold window; 25ms attack, 175ms exponential release
// - maxCurl = 0.0486 horizontal screen-space edge expansion along circular profile 1 - sqrt(1 - y^2)
export const scrollDistortionConfig = {
  maxCurl: 0.0486,
  velocityScale: 60 / 800,
  holdWindowMs: 48,
  attackTauMs: 25,
  releaseTauMs: 175,
  threshold: 0.002,
  handoffDurationSec: 0.14,
  maxTextureDimension: 1024,
  maxTextureBytes: 96 * 1024 * 1024,
  maxDpr: 1.5,
} as const;

const vertexSource = `
attribute vec2 a_position;
varying vec2 vScreenUv;

void main() {
  vScreenUv = a_position;
  gl_Position = vec4(a_position.x * 2.0 - 1.0, 1.0 - a_position.y * 2.0, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D u_image;
uniform vec2 u_viewport;
uniform vec4 u_rect;
uniform vec2 u_textureSize;
uniform float u_curlStrength;
varying vec2 vScreenUv;

${GLSL_COMPUTE_COVER_BOUNDS}

void main() {
  // Bend screen space BEFORE mapping into a card so visible edges curl outward
  // near top/bottom borders while staying flat at the vertical middle (centeredY = 0).
  vec2 screenUv = vScreenUv;
  float centeredY = screenUv.y * 2.0 - 1.0;
  float edgeProfile = 1.0 - sqrt(max(0.0, 1.0 - centeredY * centeredY));
  screenUv.x = 0.5 + (screenUv.x - 0.5) * (1.0 - edgeProfile * u_curlStrength);

  vec2 localUv = (screenUv * u_viewport - u_rect.xy) / max(u_rect.zw, vec2(1.0));
  vec2 edgePx = min(localUv, 1.0 - localUv) * u_rect.zw;
  float mask = smoothstep(0.0, 0.75, min(edgePx.x, edgePx.y));
  if (mask <= 0.0) discard;

  float texAspect = u_textureSize.x / max(u_textureSize.y, 1.0);
  float boxAspect = u_rect.z / max(u_rect.w, 1.0);
  vec4 bounds = computeCoverBounds(boxAspect, texAspect, 0.22);
  vec2 imageUv = mix(bounds.xy, bounds.zw, localUv);

  vec4 color = texture2D(u_image, clamp(imageUv, 0.0, 1.0));
  float a = color.a * mask;
  gl_FragColor = vec4(color.rgb * a, a);
}`;

export function createScrollDistortionRenderer(
  canvas: HTMLCanvasElement,
  onSettled?: () => void
) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
  });
  if (!gl) return null;

  let program: WebGLProgram;
  let vbo: WebGLBuffer;
  let uViewport: WebGLUniformLocation | null;
  let uRect: WebGLUniformLocation | null;
  let uCurlStrength: WebGLUniformLocation | null;
  let uImage: WebGLUniformLocation | null;
  let uTextureSize: WebGLUniformLocation | null;
  const initializeResources = () => {
    const setup = initQuadProgram(gl, {
      vertexSource,
      fragmentSource,
      label: 'Scroll distortion',
      vertices: UNIT_QUAD_VERTS,
      blendPremultiplied: true,
    });
    if (!setup) return false;
    program = setup.program;
    vbo = setup.buffer;

    uViewport = gl.getUniformLocation(program, 'u_viewport');
    uRect = gl.getUniformLocation(program, 'u_rect');
    uCurlStrength = gl.getUniformLocation(program, 'u_curlStrength');
    uImage = gl.getUniformLocation(program, 'u_image');
    uTextureSize = gl.getUniformLocation(program, 'u_textureSize');

    gl.uniform1i(uImage, 0);
    return true;
  };
  if (!initializeResources()) return null;

  let items: Array<DistortionItem & { hidden: boolean }> = [];
  let disposed = false;
  let contextLost = false;
  let active = false;
  let currentIntensity = 0;
  let targetIntensity = 0;
  let lastPulseAt = 0;
  let handoffOpacity = 0;
  let rafId = 0;
  let lastTime = 0;
  let viewportW = window.innerWidth;
  let viewportH = window.innerHeight;
  let needsCanvasSync = true;
  let drawnAtCurrentScroll = false;

  const pinnedTextures = new Set<WebGLTexture>();
  const textureLoader = createImageTextureLoader(gl, {
    maxTextureDimension: scrollDistortionConfig.maxTextureDimension,
    maxTextureBytes: scrollDistortionConfig.maxTextureBytes,
    flipY: false,
    mipmaps: false,
    isUnavailable: () => disposed || contextLost,
    isPinned: (texture) => pinnedTextures.has(texture),
  });
  let windowWarmTimer = 0;

  const refreshPinnedTextures = (scrollY: number) => {
    pinnedTextures.clear();
    for (const item of items) {
      const rect = item.getRect(scrollY);
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.top + rect.height >= -viewportH * 0.5 && rect.top <= viewportH * 1.5) {
        const cached = textureLoader.getCached(item.src);
        if (cached) pinnedTextures.add(cached.texture);
      }
    }
  };

  const warmViewportWindow = () => {
    if (disposed || contextLost || !items.length) return;
    const scrollY = window.scrollY;
    refreshPinnedTextures(scrollY);
    const urls: string[] = [];
    for (const item of items) {
      const rect = item.getRect(scrollY);
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.top + rect.height >= -viewportH * 1.5 && rect.top <= viewportH * 2.5) {
        if (!textureLoader.getCached(item.src)) urls.push(item.src);
      }
    }
    if (urls.length) textureLoader.warm(urls, 40, 8);
  };

  const scheduleWindowWarm = () => {
    if (windowWarmTimer || disposed || contextLost) return;
    windowWarmTimer = window.setTimeout(() => {
      windowWarmTimer = 0;
      if (!active) warmViewportWindow();
    }, 40);
  };

  const syncCanvasSize = () => {
    if (!needsCanvasSync) return;
    needsCanvasSync = false;
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    syncCanvasDpr(gl, canvas, viewportW, viewportH, Math.min(window.devicePixelRatio || 1, scrollDistortionConfig.maxDpr));
  };

  const onResize = () => {
    needsCanvasSync = true;
  };
  window.addEventListener('resize', onResize, { passive: true });

  const setItemHidden = (item: DistortionItem & { hidden: boolean }, hidden: boolean) => {
    if (item.hidden === hidden) return;
    item.hidden = hidden;
    item.element.classList.toggle('is-scroll-distorting', hidden);
  };

  const setDomVisibility = (distorting: boolean) => {
    if (distorting === active) return;
    active = distorting;
    canvas.classList.toggle('is-active', distorting);
    if (!distorting) {
      for (const item of items) {
        setItemHidden(item, false);
      }
      if (!contextLost) {
        gl.disable(gl.SCISSOR_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      scheduleWindowWarm();
      onSettled?.();
    }
  };

  const drawFrame = (hideDom = true) => {
    if (disposed || contextLost) return;
    syncCanvasSize();
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.uniform2f(uViewport, viewportW, viewportH);

    const curlStrength = scrollDistortionConfig.maxCurl * currentIntensity;
    gl.uniform1f(uCurlStrength, curlStrength);
    const dpr = canvas.width / Math.max(viewportW, 1);
    const padX = viewportW * 0.5 * curlStrength / Math.max(1 - curlStrength, 0.01) + 2;
    const scrollY = window.scrollY;
    pinnedTextures.clear();

    for (const item of items) {
      const rect = item.getRect(scrollY);
      if (rect.width <= 0 || rect.height <= 0) {
        setItemHidden(item, false);
        continue;
      }
      const inPinWindow = rect.top + rect.height >= -viewportH * 0.5 && rect.top <= viewportH * 1.5;
      const entry = textureLoader.getCached(item.src);
      if (inPinWindow && entry) {
        pinnedTextures.add(entry.texture);
      }
      if (rect.top + rect.height < -2 || rect.top > viewportH + 2) {
        setItemHidden(item, false);
        continue;
      }
      if (item.element.classList.contains('cursor-diffusion-active')) {
        setItemHidden(item, false);
        continue;
      }
      if (!entry) {
        void textureLoader.loadTexture(item.src);
        setItemHidden(item, false);
        continue;
      }

      const sLeft = Math.max(0, Math.floor((rect.left - padX) * dpr));
      const sRight = Math.min(canvas.width, Math.ceil((rect.left + rect.width + padX) * dpr));
      const sBottom = Math.max(0, Math.floor((viewportH - (rect.top + rect.height)) * dpr));
      const sTop = Math.min(canvas.height, Math.ceil((viewportH - rect.top) * dpr));
      if (sRight <= sLeft || sTop <= sBottom) {
        setItemHidden(item, false);
        continue;
      }

      setItemHidden(item, hideDom);
      gl.scissor(sLeft, sBottom, sRight - sLeft, sTop - sBottom);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.uniform4f(uRect, rect.left, rect.top, rect.width, rect.height);
      gl.uniform2f(uTextureSize, entry.width, entry.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.disable(gl.SCISSOR_TEST);
    drawnAtCurrentScroll = true;
  };

  const revealDomCards = () => {
    for (const item of items) {
      setItemHidden(item, false);
    }
  };

  const tick = (now: number) => {
    rafId = 0;
    if (disposed || contextLost) return;
    const dtMs = lastTime ? Math.min(100, Math.max(0, now - lastTime)) : 1000 / 60;
    lastTime = now;

    const effectiveTarget = now - lastPulseAt < scrollDistortionConfig.holdWindowMs ? targetIntensity : 0;
    const tauMs =
      effectiveTarget > currentIntensity
        ? scrollDistortionConfig.attackTauMs
        : scrollDistortionConfig.releaseTauMs;
    currentIntensity += (effectiveTarget - currentIntensity) * (1 - Math.exp(-dtMs / tauMs));
    if (now - lastPulseAt >= scrollDistortionConfig.holdWindowMs) {
      targetIntensity = 0;
    }

    if (
      currentIntensity > scrollDistortionConfig.threshold ||
      effectiveTarget > scrollDistortionConfig.threshold
    ) {
      if (handoffOpacity > 0) {
        handoffOpacity = 0;
        canvas.style.removeProperty('opacity');
      }
      setDomVisibility(true);
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
      return;
    }

    currentIntensity = 0;
    targetIntensity = 0;

    if (active) {
      if (handoffOpacity === 0) {
        handoffOpacity = 1;
        revealDomCards();
        canvas.style.opacity = '1';
        drawFrame(false);
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      handoffOpacity = Math.max(
        0,
        handoffOpacity - dtMs / 1000 / scrollDistortionConfig.handoffDurationSec
      );
      if (handoffOpacity > 0) {
        const eased = handoffOpacity * handoffOpacity * (3 - 2 * handoffOpacity);
        canvas.style.opacity = eased.toFixed(3);
        if (!drawnAtCurrentScroll) drawFrame(false);
        rafId = window.requestAnimationFrame(tick);
        return;
      }
    }

    handoffOpacity = 0;
    lastTime = 0;
    canvas.style.removeProperty('opacity');
    setDomVisibility(false);
  };

  const pulse = (speedPerFrame: number) => {
    if (disposed || contextLost) return;
    const desired = Math.min(1, Math.abs(speedPerFrame) * scrollDistortionConfig.velocityScale);
    targetIntensity = desired;
    lastPulseAt = performance.now();
    if (
      handoffOpacity > 0 &&
      (targetIntensity > scrollDistortionConfig.threshold || currentIntensity > scrollDistortionConfig.threshold)
    ) {
      handoffOpacity = 0;
      canvas.style.removeProperty('opacity');
    }
    if (
      !rafId &&
      (targetIntensity > scrollDistortionConfig.threshold || currentIntensity > scrollDistortionConfig.threshold)
    ) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const redraw = () => {
    if (disposed || contextLost || !active) return;
    drawnAtCurrentScroll = false;
    // Defer actual WebGL draw into tick() when already scheduled so we never draw/clear twice per frame
    if (!rafId) {
      drawFrame(handoffOpacity === 0);
    }
  };

  const setItems = (nextItems: DistortionItem[]) => {
    const previouslyHidden = new Set(items.filter((i) => i.hidden).map((i) => i.element));
    const nextSet = new Set(nextItems.map((i) => i.element));
    for (const el of previouslyHidden) {
      if (!nextSet.has(el)) el.classList.remove('is-scroll-distorting');
    }
    items = nextItems.map((item) => ({
      ...item,
      hidden: previouslyHidden.has(item.element),
    }));
    scheduleWindowWarm();
  };

  const unbindContextLifecycle = bindContextLifecycle(
    canvas,
    () => {
      contextLost = true;
      pinnedTextures.clear();
      textureLoader.clear();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
      setDomVisibility(false);
    },
    () => {
      if (disposed || !initializeResources()) return;
      contextLost = false;
      needsCanvasSync = true;
    }
  );

  const warm = (urls: string[]) => {
    textureLoader.warm(urls);
  };

  const reset = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    currentIntensity = 0;
    targetIntensity = 0;
    handoffOpacity = 0;
    lastTime = 0;
    canvas.style.removeProperty('opacity');
    setDomVisibility(false);
  };

  const destroy = () => {
    disposed = true;
    if (windowWarmTimer) {
      window.clearTimeout(windowWarmTimer);
      windowWarmTimer = 0;
    }
    reset();
    pinnedTextures.clear();
    window.removeEventListener('resize', onResize);
    unbindContextLifecycle();
    textureLoader.clear();
    gl.deleteBuffer(vbo);
    gl.deleteProgram(program);
  };

  return { pulse, redraw, warm, reset, setItems, destroy };
}
