const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '../src');
const layers = ['app', 'features', 'core', 'foundation'];
const errors = [];
const files = [];
const graph = new Map();
const configPath = ts.findConfigFile(root, ts.sys.fileExists, 'tsconfig.json');
const config = ts.readConfigFile(configPath, ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, path.dirname(configPath)).options;

function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) walk(file);
    else if (/\.[jt]sx?$/.test(file)) files.push(file);
  }
}
walk(root);
for (const file of files) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const from = path.relative(root, file).split(path.sep);
  const edges = [];
  function check(specifier) {
    if (!specifier.startsWith('@/') && !specifier.startsWith('.')) return;
    if (/\.css$/.test(specifier)) return;
    const result = ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule;
    if (!result) { errors.push(`${file}: cannot resolve ${specifier}`); return; }
    const resolved = path.resolve(result.resolvedFileName);
    const to = path.relative(root, resolved).split(path.sep);
    if (!layers.includes(to[0])) return;
    edges.push(resolved);
    if (layers.indexOf(to[0]) < layers.indexOf(from[0])) errors.push(`${file}: ${specifier} imports an upper layer`);
    if (from[0] !== to[0] && !specifier.startsWith('@/')) errors.push(`${file}: ${specifier} must use the @/ alias across layers`);
    if (from[0] === 'features' && to[0] === 'features' && from[1] !== to[1] &&
        !['navigation', 'detail'].includes(to[1])) errors.push(`${file}: ${specifier} crosses feature boundaries`);
  }
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
      check(node.moduleSpecifier.text);
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) {
      check(node.moduleReference.expression.text);
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require')) && node.arguments.length === 1 && ts.isStringLiteralLike(node.arguments[0])) {
      check(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  graph.set(file, edges);
}
const visiting = new Set(), visited = new Set(), stack = [];
function findCycles(file) {
  if (visiting.has(file)) {
    const cycle = [...stack.slice(stack.indexOf(file)), file].map(f => path.relative(root, f)).join(' -> ');
    errors.push(`Import cycle: ${cycle}`);
    return;
  }
  if (visited.has(file)) return;
  visiting.add(file); stack.push(file);
  for (const dependency of graph.get(file) || []) if (graph.has(dependency)) findCycles(dependency);
  stack.pop(); visiting.delete(file); visited.add(file);
}
for (const file of files) findCycles(file);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Architecture boundaries and cycles passed (${files.length} modules)`);
