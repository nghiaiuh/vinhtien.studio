import gsap from 'gsap';
import { createImageTextureLoader, type CachedTexture } from './shader-utils';
import {
  CLIP_QUAD_VERTS,
  GLSL_COMPUTE_COVER_BOUNDS,
  bindContextLifecycle,
  initQuadProgram,
  syncCanvasDpr,
} from './gl-runtime';

// Clear/falloff radii are in CSS pixels; follows Bybang's signed-circle snoise dispersion.
export const cursorDiffusionConfig = {
  circleScale: 15.0,
  displacementScale: 0.0028,
  hoverIntensity: 1,
  hoverInDuration: 0.58,
  hoverOutDuration: 0.58,
  fadeInDuration: 0.24,
  handoffDuration: 0.14,
  hoverInEase: 'power2.inOut',
  hoverOutEase: 'power2.inOut',
  renderScale: 1.5,
  cursorClearRadius: 14,
  cursorFalloffRadius: 48,
  maxTextureDimension: 1024,
} as const;

const vertexSource = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D u_image;
uniform vec2 u_resolution;
uniform vec2 u_textureSize;
uniform float u_progress;
uniform float u_circleScale;
uniform float u_displacementScale;
uniform float u_hoverIntensity;
uniform vec2 u_pixelRatio;
uniform vec2 u_pointerUv;
uniform float u_cursorClearRadius;
uniform float u_cursorFalloffRadius;
varying vec2 v_uv;

// 2D simplex noise by Ian McEwan, Ashima Arts; maintained by Stefan Gustavson.
// https://github.com/stegu/webgl-noise/blob/master/src/noise2D.glsl (MIT)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 10.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

${GLSL_COMPUTE_COVER_BOUNDS}

void main() {
  float textureAspect = u_textureSize.x / max(u_textureSize.y, 1.0);
  float boxAspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec4 bounds = computeCoverBounds(boxAspect, textureAspect, 0.78);
  vec2 uvMin = bounds.xy;
  vec2 uvMax = bounds.zw;
  vec2 imageUv = mix(uvMin, uvMax, v_uv);

  // Signed distance circle (intentionally unclamped): detail stays crisp around
  // the pointer while dispersion grows linearly with distance toward the edges.
  float circle = 1.0 - length((v_uv - u_pointerUv) * vec2(1.0, 1.0 / max(boxAspect, 0.001))) * u_circleScale;
  vec2 pointerDeltaCss = ((v_uv - u_pointerUv) * u_resolution) / u_pixelRatio;
  float pointerDistancePx = length(pointerDeltaCss);
  float focusMask = smoothstep(u_cursorClearRadius, max(u_cursorFalloffRadius, u_cursorClearRadius + 1.0), pointerDistancePx);

  float displacement = circle * snoise(gl_FragCoord.xy) * u_displacementScale * u_progress * u_hoverIntensity * focusMask;
  vec2 sampleUv = clamp(imageUv + vec2(displacement, displacement), uvMin, uvMax);
  vec3 sampledColor = texture2D(u_image, sampleUv).rgb;
  gl_FragColor = vec4(sampledColor, 1.0);
}`;

type DiffusionState = {
  target: HTMLElement | null;
  textureEntry: CachedTexture | null;
  progress: { value: number };
  tween: gsap.core.Tween | null;
  handoffTween: gsap.core.Tween | null;
  requestId: number;
  observer: ResizeObserver | null;
  pointerUv: { x: number; y: number };
  drawFrame: number | null;
};

const sourceUrlFrom = (target: HTMLElement) => {
  const dataUrl = target.dataset.diffusionSrc;
  if (dataUrl) return new URL(dataUrl, window.location.href).href;
  const imageLayer = target.querySelector<HTMLElement>(':scope > span');
  const bg = imageLayer?.style.backgroundImage || (imageLayer ? getComputedStyle(imageLayer).backgroundImage : '');
  const match = bg.match(/^url\(["']?(.*?)["']?\)$/);
  return match?.[1] ? new URL(match[1], window.location.href).href : null;
};

export function createCursorDiffusionRenderer() {
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-diffusion-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, premultipliedAlpha: false });
  if (!gl) {
    console.warn('Cursor diffusion unavailable: WebGL 1 context could not be created.');
    return null;
  }
  const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
  let program: WebGLProgram;
  let buffer: WebGLBuffer;
  let uniforms: Record<
    'image' | 'resolution' | 'textureSize' | 'progress' | 'circleScale' |
    'displacementScale' | 'intensity' | 'pixelRatio' | 'pointerUv' |
    'cursorClearRadius' | 'cursorFalloffRadius',
    WebGLUniformLocation | null
  >;
  const initializeResources = () => {
    const setup = initQuadProgram(gl, {
      vertexSource,
      fragmentSource,
      label: 'Cursor diffusion',
      vertices: CLIP_QUAD_VERTS,
      blendPremultiplied: false,
    });
    if (!setup) return false;
    program = setup.program;
    buffer = setup.buffer;

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    uniforms = {
      image: uniform('u_image'),
      resolution: uniform('u_resolution'),
      textureSize: uniform('u_textureSize'),
      progress: uniform('u_progress'),
      circleScale: uniform('u_circleScale'),
      displacementScale: uniform('u_displacementScale'),
      intensity: uniform('u_hoverIntensity'),
      pixelRatio: uniform('u_pixelRatio'),
      pointerUv: uniform('u_pointerUv'),
      cursorClearRadius: uniform('u_cursorClearRadius'),
      cursorFalloffRadius: uniform('u_cursorFalloffRadius'),
    };
    gl.uniform1i(uniforms.image, 0);
    return true;
  };
  if (!initializeResources()) return null;

  const state: DiffusionState = {
    target: null,
    textureEntry: null,
    progress: { value: 0 },
    tween: null,
    handoffTween: null,
    requestId: 0,
    observer: null,
    pointerUv: { x: 0.5, y: 0.5 },
    drawFrame: null,
  };

  let disposed = false;
  let contextAvailable = true;
  let targetWidth = 0;
  let targetHeight = 0;

  const textureLoader = createImageTextureLoader(gl, {
    maxTextureDimension: cursorDiffusionConfig.maxTextureDimension,
    maxTextureBytes: 16 * 1024 * 1024,
    flipY: true,
    isUnavailable: () => disposed || !contextAvailable,
    isPinned: (texture) => state.textureEntry?.texture === texture,
  });

  const unbindContextLifecycle = bindContextLifecycle(
    canvas,
    () => {
      contextAvailable = false;
      textureLoader.clear();
      state.requestId += 1;
      deactivate();
    },
    () => {
      if (disposed || !initializeResources()) return;
      contextAvailable = true;
    }
  );

  const draw = () => {
    const target = state.target;
    const entry = state.textureEntry;
    if (!target || !entry || disposed || !contextAvailable) return;
    const devicePixelRatio = window.devicePixelRatio || 1;
    const renderRatio = Math.min(devicePixelRatio * cursorDiffusionConfig.renderScale, 2);
    const { width, height } = syncCanvasDpr(gl, canvas, targetWidth, targetHeight, renderRatio, {
      maxW: maxViewport[0],
      maxH: maxViewport[1],
    });
    const pixelRatioX = width / Math.max(targetWidth, 1);
    const pixelRatioY = height / Math.max(targetHeight, 1);
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, entry.texture);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform2f(uniforms.textureSize, entry.width, entry.height);
    gl.uniform1f(uniforms.progress, state.progress.value);
    gl.uniform1f(uniforms.circleScale, cursorDiffusionConfig.circleScale);
    gl.uniform1f(uniforms.displacementScale, cursorDiffusionConfig.displacementScale);
    gl.uniform1f(uniforms.intensity, cursorDiffusionConfig.hoverIntensity);
    gl.uniform2f(uniforms.pixelRatio, pixelRatioX, pixelRatioY);
    gl.uniform2f(uniforms.pointerUv, state.pointerUv.x, state.pointerUv.y);
    gl.uniform1f(uniforms.cursorClearRadius, cursorDiffusionConfig.cursorClearRadius);
    gl.uniform1f(uniforms.cursorFalloffRadius, cursorDiffusionConfig.cursorFalloffRadius);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const scheduleDraw = () => {
    if (state.drawFrame !== null) return;
    state.drawFrame = window.requestAnimationFrame(() => {
      state.drawFrame = null;
      draw();
    });
  };

  const deactivate = () => {
    if (state.drawFrame !== null) {
      window.cancelAnimationFrame(state.drawFrame);
      state.drawFrame = null;
    }
    state.handoffTween?.kill();
    state.handoffTween = null;
    state.tween?.kill();
    state.tween = null;
    window.removeEventListener('resize', scheduleDraw);
    state.observer?.disconnect();
    state.observer = null;
    state.target?.classList.remove('cursor-diffusion-active');
    canvas.remove();
    state.target = null;
    state.textureEntry = null;
    state.progress.value = 0;
  };

  const animateTo = (value: number, entering: boolean) => {
    state.tween?.kill();
    state.tween = gsap.to(state.progress, {
      value,
      duration: entering ? cursorDiffusionConfig.hoverInDuration : cursorDiffusionConfig.hoverOutDuration,
      ease: entering ? cursorDiffusionConfig.hoverInEase : cursorDiffusionConfig.hoverOutEase,
      onUpdate: scheduleDraw,
      onComplete: entering
        ? undefined
        : () => {
            const target = state.target;
            if (!target) {
              deactivate();
              return;
            }
            target.classList.remove('cursor-diffusion-active');
            state.handoffTween?.kill();
            state.handoffTween = gsap.to(canvas, {
              opacity: 0,
              duration: cursorDiffusionConfig.handoffDuration,
              ease: 'power1.out',
              onComplete: deactivate,
            });
          },
    });
  };

  const attachTarget = (target: HTMLElement, entry: CachedTexture, cachedWidth?: number, cachedHeight?: number) => {
    state.textureEntry = entry;
    targetWidth = cachedWidth || target.clientWidth;
    targetHeight = cachedHeight || target.clientHeight;
    state.handoffTween?.kill();
    gsap.set(canvas, { opacity: 0 });
    target.classList.add('cursor-diffusion-active');
    target.appendChild(canvas);
    draw();
    state.handoffTween = gsap.to(canvas, {
      opacity: 1,
      duration: cursorDiffusionConfig.fadeInDuration,
      ease: 'power2.out',
    });
    animateTo(1, true);
  };

  const enter = (
    target: HTMLElement,
    cachedWidth?: number,
    cachedHeight?: number,
    initialPointerUv?: { x: number; y: number }
  ) => {
    if (disposed || !contextAvailable) return;
    if (initialPointerUv) {
      state.pointerUv.x = Math.min(1, Math.max(0, initialPointerUv.x));
      state.pointerUv.y = Math.min(1, Math.max(0, initialPointerUv.y));
    }
    if (state.target === target) {
      if (state.textureEntry) {
        state.handoffTween?.kill();
        state.handoffTween = gsap.to(canvas, {
          opacity: 1,
          duration: cursorDiffusionConfig.fadeInDuration,
          ease: 'power2.out',
        });
        target.classList.add('cursor-diffusion-active');
        animateTo(1, true);
      }
      return;
    }

    deactivate();
    const requestId = ++state.requestId;
    const imageUrl = sourceUrlFrom(target);
    if (!imageUrl) return;
    state.target = target;

    const cached = textureLoader.getCached(imageUrl);
    if (cached) {
      attachTarget(target, cached, cachedWidth, cachedHeight);
      return;
    }

    void textureLoader.loadTexture(imageUrl).then((entry) => {
      if (disposed || requestId !== state.requestId || state.target !== target) return;
      if (!entry) {
        deactivate();
        return;
      }
      attachTarget(target, entry, cachedWidth, cachedHeight);
    });
  };

  const leave = (immediate = false) => {
    if (immediate || !state.target || !state.textureEntry || disposed) {
      state.requestId += 1;
      deactivate();
      return;
    }
    animateTo(0, false);
  };

  const move = (
    target: HTMLElement,
    clientX: number,
    clientY: number,
    bounds: { left: number; top: number; width: number; height: number }
  ) => {
    if (disposed || state.target !== target) return;
    if (!bounds.width || !bounds.height) return;
    const nextX = Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width));
    const nextY = 1 - Math.min(1, Math.max(0, (clientY - bounds.top) / bounds.height));
    if (Math.abs(nextX - state.pointerUv.x) < 0.002 && Math.abs(nextY - state.pointerUv.y) < 0.002) return;
    state.pointerUv.x = nextX;
    state.pointerUv.y = nextY;
    if (state.textureEntry) scheduleDraw();
  };

  const warm = (urls: string[]) => {
    textureLoader.warm(urls, 600, 32);
  };

  const destroy = () => {
    disposed = true;
    state.requestId += 1;
    window.removeEventListener('resize', scheduleDraw);
    unbindContextLifecycle();
    deactivate();
    textureLoader.clear();
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    // Explicitly free the GPU context slot since this offscreen canvas is recreated per mount
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };

  return { enter, leave, move, warm, destroy };
}
