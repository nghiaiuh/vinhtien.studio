import { linkProgram } from './shader-utils';

export const UNIT_QUAD_VERTS = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
export const CLIP_QUAD_VERTS = new Float32Array([
  -1, -1, 1, -1, -1, 1,
  -1, 1, 1, -1, 1, 1,
]);

/**
 * Shared GLSL snippet computing cover-crop UV bounds `(uvMin.x, uvMin.y, uvMax.x, uvMax.y)`
 * for an image with `texAspect` inside a container with `boxAspect` and vertical focal `yBias`.
 */
export const GLSL_COMPUTE_COVER_BOUNDS = `
vec4 computeCoverBounds(float boxAspect, float texAspect, float yBias) {
  vec2 visibleUv = vec2(1.0);
  if (texAspect > boxAspect) {
    visibleUv.x = boxAspect / texAspect;
  } else {
    visibleUv.y = texAspect / boxAspect;
  }
  vec2 uvMin = vec2(0.5 - visibleUv.x * 0.5, (1.0 - visibleUv.y) * yBias);
  return vec4(uvMin, uvMin + visibleUv);
}`;

export type QuadProgramOptions = {
  vertexSource: string;
  fragmentSource: string;
  label: string;
  vertices: Float32Array;
  blendPremultiplied: boolean;
};

/**
 * Links a WebGL 1 program, binds a static 2D quad attribute `a_position`, and sets blend state.
 */
export function initQuadProgram(
  gl: WebGLRenderingContext,
  options: QuadProgramOptions
): { program: WebGLProgram; buffer: WebGLBuffer } | null {
  const program = linkProgram(gl, options.vertexSource, options.fragmentSource, options.label);
  if (!program) return null;

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, options.vertices, gl.STATIC_DRAW);

  gl.useProgram(program);
  const posAttr = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(posAttr);
  gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);

  if (options.blendPremultiplied) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  } else {
    gl.disable(gl.BLEND);
  }

  return { program, buffer };
}

/**
 * Resizes a WebGL canvas backing store for DPR & viewport limits and updates `gl.viewport`.
 */
export function syncCanvasDpr(
  gl: WebGLRenderingContext,
  canvas: HTMLCanvasElement,
  widthCss: number,
  heightCss: number,
  scale: number,
  maxDims?: { maxW: number; maxH: number }
): { width: number; height: number } {
  const rawW = Math.round(widthCss * scale);
  const rawH = Math.round(heightCss * scale);
  const targetW = Math.max(1, maxDims ? Math.min(maxDims.maxW, rawW) : rawW);
  const targetH = Math.max(1, maxDims ? Math.min(maxDims.maxH, rawH) : rawH);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  gl.viewport(0, 0, targetW, targetH);
  return { width: targetW, height: targetH };
}

/**
 * Binds `webglcontextlost` and `webglcontextrestored` listeners and returns a single cleanup hook.
 */
export function bindContextLifecycle(
  canvas: HTMLCanvasElement,
  onLost: () => void,
  onRestored: () => void
): () => void {
  const handleLost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', handleLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
  };
}
