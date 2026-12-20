import { textureVariantNames } from './texture-variants';

export type CachedTexture = {
  texture: WebGLTexture;
  width: number;
  height: number;
};

type CacheEntry = CachedTexture & { bytes: number };

/**
 * Compiles a WebGL 1 vertex or fragment shader and logs a contextual warning on failure.
 */
export function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
  label = 'WebGL'
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(`${label} shader compile failed:`, gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Links a WebGL 1 program from vertex and fragment shader sources and cleans up intermediate shader objects.
 */
export function linkProgram(
  gl: WebGLRenderingContext,
  vertexSource: string,
  fragmentSource: string,
  label = 'WebGL'
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSource, label);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource, label);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(`${label} program link failed:`, gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export type ImageTextureLoaderOptions = {
  maxTextureDimension: number;
  maxPotDimension?: number;
  maxTextureBytes: number;
  flipY: boolean;
  mipmaps?: boolean;
  isUnavailable: () => boolean;
  isPinned?: (texture: WebGLTexture) => boolean;
};

/**
 * Creates a bounded, deduplicated image texture cache + idle warmer for a WebGL 1 context.
 */
export function createImageTextureLoader(
  gl: WebGLRenderingContext,
  options: ImageTextureLoaderOptions
) {
  const maxGlSize = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 1024;
  const maxTextureSize = Math.min(options.maxTextureDimension, maxGlSize);
  const textureCache = new Map<string, CacheEntry>();
  let cachedBytes = 0;
  const pendingLoads = new Map<string, Promise<CachedTexture | null>>();
  let generation = 0;
  const resizeCanvas = document.createElement('canvas');
  const resizeCtx = resizeCanvas.getContext('2d');
  const potLimit = Math.min(maxGlSize, options.maxPotDimension ?? 1024);
  const toPowerOfTwo = (size: number) =>
    Math.min(potLimit, Math.max(64, 1 << Math.round(Math.log2(Math.max(size, 64)))));

  const normalizeKey = (url: string) => {
    try {
      return new URL(url, window.location.href).href;
    } catch {
      return url;
    }
  };

  const uploadTexture = (key: string, image: HTMLImageElement): CachedTexture | null => {
    const existing = textureCache.get(key);
    if (existing) return existing;
    if (!image.naturalWidth || !image.naturalHeight) return null;

    const aspectWidth = image.naturalWidth;
    const aspectHeight = image.naturalHeight;
    let uploadSource: TexImageSource = image;
    let uploadWidth = aspectWidth;
    let uploadHeight = aspectHeight;

    const longest = Math.max(uploadWidth, uploadHeight);
    if (longest > maxTextureSize) {
      const ratio = maxTextureSize / longest;
      uploadWidth = Math.max(1, Math.round(uploadWidth * ratio));
      uploadHeight = Math.max(1, Math.round(uploadHeight * ratio));
    }

    const canMipmap =
      Boolean(options.mipmaps) &&
      Boolean(resizeCtx) &&
      typeof gl.generateMipmap === 'function' &&
      typeof gl.LINEAR_MIPMAP_LINEAR === 'number';
    if (canMipmap) {
      uploadWidth = toPowerOfTwo(uploadWidth);
      uploadHeight = toPowerOfTwo(uploadHeight);
    }

    if ((uploadWidth !== aspectWidth || uploadHeight !== aspectHeight) && resizeCtx) {
      resizeCanvas.width = uploadWidth;
      resizeCanvas.height = uploadHeight;
      if ('imageSmoothingEnabled' in resizeCtx) {
        resizeCtx.imageSmoothingEnabled = true;
        resizeCtx.imageSmoothingQuality = 'high';
      }
      resizeCtx.drawImage(image, 0, 0, uploadWidth, uploadHeight);
      uploadSource = resizeCanvas;
    }

    const texture = gl.createTexture();
    if (!texture) return null;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      canMipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, options.flipY);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, uploadSource);
    if (canMipmap) gl.generateMipmap(gl.TEXTURE_2D);

    const bytes = uploadWidth * uploadHeight * 4;
    const entry: CacheEntry = { texture, width: aspectWidth, height: aspectHeight, bytes };
    textureCache.set(key, entry);
    cachedBytes += bytes;
    // Keep the newly uploaded entry available to its caller; an active hover
    // texture can also be pinned until its renderer releases it.
    for (const [candidateKey, candidate] of textureCache) {
      if (cachedBytes <= options.maxTextureBytes) break;
      if (candidateKey === key || options.isPinned?.(candidate.texture)) continue;
      gl.deleteTexture(candidate.texture);
      cachedBytes -= candidate.bytes;
      textureCache.delete(candidateKey);
    }
    return entry;
  };

  const getCached = (url: string) => {
    const key = normalizeKey(url);
    const entry = textureCache.get(key);
    if (entry) {
      textureCache.delete(key);
      textureCache.set(key, entry);
    }
    return entry;
  };

  const loadTexture = (url: string): Promise<CachedTexture | null> => {
    const key = normalizeKey(url);
    const cached = getCached(key);
    if (cached) return Promise.resolve(cached);
    const pending = pendingLoads.get(key);
    if (pending) return pending;

    const loadGeneration = generation;
    const promise = new Promise<CachedTexture | null>((resolve) => {
      const image = new Image();
      image.decoding = 'async';
      const originalUrl = new URL(url, window.location.href);
      const name = originalUrl.pathname.startsWith('/images/')
        ? originalUrl.pathname.slice('/images/'.length) : '';
      const useVariant = originalUrl.origin === window.location.origin &&
        !originalUrl.search && textureVariantNames.has(name) &&
        (maxTextureSize === 768 || maxTextureSize === 1024);
      let loadingVariant = useVariant;
      image.onload = () => {
        void (async () => {
          try {
            resolve(loadGeneration !== generation || options.isUnavailable() ? null : uploadTexture(key, image));
          } catch {
            resolve(null);
          } finally {
            if (loadGeneration === generation) pendingLoads.delete(key);
          }
        })();
      };
      image.onerror = () => {
        if (loadGeneration !== generation) {
          resolve(null);
          return;
        }
        if (loadingVariant) {
          loadingVariant = false;
          image.src = url;
          return;
        }
        pendingLoads.delete(key);
        resolve(null);
      };
      image.src = useVariant ? `/images/textures/${maxTextureSize}/${name}` : url;
    });
    pendingLoads.set(key, promise);
    return promise;
  };

  const warm = (urls: string[], initialTimeout = 600, fallbackDelayMs = 32) => {
    if (options.isUnavailable()) return;
    const warmGeneration = generation;
    const unique = [...new Set(urls.map(normalizeKey))];
    let index = 0;
    const scheduleIdle = (cb: () => void, timeout: number) => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') ric(cb, { timeout });
      else globalThis.setTimeout(cb, timeout > 400 ? Math.max(fallbackDelayMs, 120) : fallbackDelayMs);
    };
    const step = () => {
      if (warmGeneration !== generation || options.isUnavailable() || index >= unique.length) return;
      const url = unique[index++];
      void loadTexture(url).then(() => {
        if (warmGeneration === generation && !options.isUnavailable()) scheduleIdle(step, 400);
      });
    };
    scheduleIdle(step, initialTimeout);
  };

  const clear = () => {
    generation += 1;
    textureCache.forEach((entry) => gl.deleteTexture(entry.texture));
    textureCache.clear();
    cachedBytes = 0;
    pendingLoads.clear();
  };

  return { getCached, loadTexture, warm, clear };
}
