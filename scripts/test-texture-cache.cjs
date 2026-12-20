const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const source = fs.readFileSync('src/core/webgl/shader-utils.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 } }).outputText;
const moduleExports = {};
new Function('exports', 'require', compiled)(moduleExports, () => ({ textureVariantNames: new Set(['photo.webp']) }));

const deleted = [];
let id = 0;
const gl = {
  MAX_TEXTURE_SIZE: 1, TEXTURE0: 2, TEXTURE_2D: 3, TEXTURE_WRAP_S: 4, TEXTURE_WRAP_T: 5,
  CLAMP_TO_EDGE: 6, TEXTURE_MIN_FILTER: 7, TEXTURE_MAG_FILTER: 8, LINEAR: 9,
  UNPACK_FLIP_Y_WEBGL: 10, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 11, RGBA: 12, UNSIGNED_BYTE: 13,
  getParameter: () => 1024, createTexture: () => ({ id: ++id }), deleteTexture: (texture) => deleted.push(texture.id),
  activeTexture() {}, bindTexture() {}, texParameteri() {}, pixelStorei() {}, texImage2D() {},
};
global.document = { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) };
global.window = { location: { href: 'http://localhost/', origin: 'http://localhost' } };
global.Image = class { constructor() { this.naturalWidth = 2; this.naturalHeight = 2; } set src(value) { queueMicrotask(() => this.onload()); } };

(async () => {
  let pinned;
  const cache = moduleExports.createImageTextureLoader(gl, { maxTextureDimension: 1024,
    maxTextureBytes: 32, flipY: false, isUnavailable: () => false,
    isPinned: (texture) => texture === pinned });
  const a = await cache.loadTexture('a');
  const b = await cache.loadTexture('b');
  cache.getCached('a'); // a is now more recent than b.
  await cache.loadTexture('c');
  assert.equal(cache.getCached('b'), undefined);
  assert.ok(deleted.includes(b.texture.id));
  pinned = a.texture;
  await cache.loadTexture('d');
  await cache.loadTexture('e');
  assert.equal(cache.getCached('a'), a, 'active texture must not be evicted');
  assert.ok(!deleted.includes(a.texture.id));
  cache.clear();
  assert.ok(deleted.includes(a.texture.id));

  const attempts = [];
  global.Image = class {
    constructor() { this.naturalWidth = 2; this.naturalHeight = 2; }
    set src(value) {
      attempts.push(value);
      queueMicrotask(() => value.includes('/textures/') ? this.onerror() : this.onload());
    }
  };
  const fallbackCache = moduleExports.createImageTextureLoader(gl, { maxTextureDimension: 768,
    maxTextureBytes: 32, flipY: false, isUnavailable: () => false });
  assert.ok(await fallbackCache.loadTexture('http://localhost/images/photo.webp'));
  assert.deepEqual(attempts, ['/images/textures/768/photo.webp', 'http://localhost/images/photo.webp']);
  fallbackCache.clear();
  const images = [];
  global.Image = class {
    constructor() { this.naturalWidth = 2; this.naturalHeight = 2; images.push(this); }
    set src(value) { this.url = value; }
  };
  const generationCache = moduleExports.createImageTextureLoader(gl, { maxTextureDimension: 1024,
    maxTextureBytes: 32, flipY: false, isUnavailable: () => false });
  const oldLoad = generationCache.loadTexture('old');
  generationCache.clear();
  const newLoad = generationCache.loadTexture('old');
  images[0].onload();
  assert.equal(await oldLoad, null, 'old context image must not be uploaded');
  assert.equal(generationCache.loadTexture('old'), newLoad, 'old completion must not delete the new pending load');
  images[1].onload();
  assert.ok(await newLoad);
  generationCache.clear();
  console.log('Texture LRU, active pinning, disposal and missing variant fallback passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
