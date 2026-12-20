const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(source) {
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 } }).outputText;
  const result = {};
  new Function('exports', output)(result);
  return result;
}

const source = fs.readFileSync('src/features/home/config/gallery-layouts.ts', 'utf8');
const config = load(source);
const { exhibits } = load(fs.readFileSync('src/foundation/works-data.ts', 'utf8'));
const boxes = config.homeBoxes;
assert.equal(new Set(boxes.map(box => box.id)).size, boxes.length, 'box IDs must be unique');
for (const box of boxes) {
  const exhibit = exhibits.find(item => item.id === box.exhibitId);
  assert.ok(exhibit, `${box.id}: unknown exhibit ${box.exhibitId}`);
  if (box.imageIndex !== undefined) assert.ok(exhibit.images[box.imageIndex], `${box.id}: unknown image index`);
  if (box.area === 'gallery') assert.ok(Number.isInteger(box.scene) && box.scene >= 0, `${box.id}: scene must be a non-negative integer`);
  for (const frame of [box.desktop, box.tablet, box.mobile, box.compact].filter(Boolean)) {
    if (frame.scale !== undefined) assert.ok(frame.scale > 0, `${box.id}: scale must be positive`);
    if (typeof frame.y === 'number') assert.ok(frame.y >= 0 && frame.y <= 100, `${box.id}: gallery y must be 0–100`);
  }
}
const marker = '// Derived data for the renderers;';
const added = load(source.replace(marker, "homeBoxes.push({ ...homeBoxes.find(box => box.scene > 0)!, scene: 999 });\n" + marker));
assert.equal(added.gallerySceneCount, config.gallerySceneCount + 1, 'adding a scene updates the loop');
const emptied = load(source.replace(marker, "homeBoxes.splice(0, homeBoxes.length, ...homeBoxes.filter(box => box.scene === 0));\n" + marker));
assert.equal(emptied.activeGalleryScenes.length, 0, 'removing every scene leaves no gallery boxes');
assert.equal(emptied.gallerySceneCount, 1, 'empty loop math stays safe');
console.log(`PASS ${boxes.length} valid boxes; scene additions and empty gallery`);
