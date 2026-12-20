const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const sharp = require('sharp');
function load(file) {
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {}; new Function('exports', 'require', compiled)(exports, require); return exports;
}
(async () => {
  const { exhibits, dimensionsForImage } = load('src/foundation/works-data.ts');
  const { textureVariantNames } = load('src/core/webgl/texture-variants.ts');
  const paths = [...new Set(exhibits.flatMap(item => [item.image, ...item.images, ...(item.referenceImages || [])]))];
  for (const src of paths) {
    assert.ok(src.startsWith('/images/'), src);
    const relative = src.slice('/images/'.length);
    const original = path.join('public/images', relative);
    assert.ok(fs.existsSync(original), `Missing ${original}`);
    const meta = await sharp(original).metadata();
    assert.deepEqual([meta.width, meta.height], dimensionsForImage(src), `Dimensions for ${src}`);
    assert.equal(meta.format, 'webp', `Expected WebP: ${src}`);
    assert.ok(textureVariantNames.has(relative), `Missing manifest entry: ${relative}`);
    for (const size of [768, 1024]) {
      const variant = path.join('public/images/textures', String(size), relative);
      assert.ok(fs.existsSync(variant), `Missing ${variant}`);
      const variantMeta = await sharp(variant).metadata();
      assert.equal(variantMeta.format, 'webp', variant);
      assert.ok(Math.max(variantMeta.width, variantMeta.height) <= size, variant);
    }
  }
  console.log(`Catalogue assets passed: ${paths.length} originals and ${paths.length * 2} texture variants`);
})().catch(error => { console.error(error); process.exitCode = 1; });
