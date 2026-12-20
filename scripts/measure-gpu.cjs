const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await page.addInitScript(() => {
      const results = [];
      const states = new WeakMap();
      window.__gpuResults = results;
      for (const name of ['drawArrays', 'drawElements']) {
        const original = WebGLRenderingContext.prototype[name];
        WebGLRenderingContext.prototype[name] = function (...args) {
          let state = states.get(this);
          if (!state) { state = { ext: this.getExtension('EXT_disjoint_timer_query'), pending: [] }; states.set(this, state); }
          const ext = state.ext;
          if (!ext) return original.apply(this, args);
          for (let i = state.pending.length - 1; i >= 0; i--) {
            const query = state.pending[i];
            if (ext.getQueryObjectEXT(query, ext.QUERY_RESULT_AVAILABLE_EXT)) {
              if (!this.getParameter(ext.GPU_DISJOINT_EXT)) results.push({ kind: name, ms: ext.getQueryObjectEXT(query, ext.QUERY_RESULT_EXT) / 1e6 });
              ext.deleteQueryEXT(query); state.pending.splice(i, 1);
            }
          }
          if (state.pending.length >= 20) return original.apply(this, args);
          const query = ext.createQueryEXT();
          ext.beginQueryEXT(ext.TIME_ELAPSED_EXT, query);
          const result = original.apply(this, args);
          ext.endQueryEXT(ext.TIME_ELAPSED_EXT);
          state.pending.push(query);
          return result;
        };
      }
    });
    await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 10000 });
    await page.waitForTimeout(6000);
    await page.locator('.free-image:visible').first().hover();
    await page.waitForTimeout(1200);
    await page.mouse.move(700, 700);
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(900);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(200); }
    await page.waitForTimeout(500);
    const results = await page.evaluate(() => window.__gpuResults);
    const summary = {};
    for (const kind of ['drawArrays', 'drawElements']) {
      const samples = results.filter(x => x.kind === kind).map(x => x.ms).sort((a, b) => a-b);
      summary[kind] = { count: samples.length, meanMs: samples.reduce((a,b) => a+b, 0) / (samples.length || 1), p95Ms: samples[Math.floor(samples.length*.95)] || null, maxMs: samples.at(-1) || null };
    }
    const output = process.env.GPU_OUTPUT || 'docs/refactoring/gpu-timing.json';
    fs.writeFileSync(output, JSON.stringify({ note: 'EXT_disjoint_timer_query elapsed time per WebGL draw; excludes CPU and compositor; invalid/disjoint samples discarded; instrumentation affects timings', viewport: '1440x900, DPR 1', summary }, null, 2));
    console.log(JSON.stringify(summary));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
