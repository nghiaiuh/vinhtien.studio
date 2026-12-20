// Production-server lab measurement. PLAYWRIGHT_CORE_PATH and CHROME_PATH may
// point to an existing Playwright installation and Chromium executable.
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const output = process.env.MEASURE_OUTPUT || 'docs/refactoring/measure-motion.json';
  const browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  const runs = [];
  try {
    for (let run = 0; run < 3; run++) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      await page.addInitScript(() => {
        const originalBind = WebGLRenderingContext.prototype.bindTexture;
        const originalUpload = WebGLRenderingContext.prototype.texImage2D;
        const originalDelete = WebGLRenderingContext.prototype.deleteTexture;
        const bindings = new WeakMap();
        const sizes = new WeakMap();
        const stats = { bytes: 0, peakBytes: 0, uploads: 0, deleted: 0 };
        window.__textureStats = stats;
        WebGLRenderingContext.prototype.bindTexture = function (target, texture) {
          if (target === this.TEXTURE_2D) bindings.set(this, texture);
          return originalBind.call(this, target, texture);
        };
        WebGLRenderingContext.prototype.texImage2D = function (...args) {
          const source = args[5];
          const width = args.length === 6 ? (source?.width || source?.videoWidth || 0) : args[3];
          const height = args.length === 6 ? (source?.height || source?.videoHeight || 0) : args[4];
          const result = originalUpload.apply(this, args);
          const texture = bindings.get(this);
          if (texture) {
            stats.bytes -= sizes.get(texture) || 0;
            const size = width * height * 4;
            sizes.set(texture, size);
            stats.bytes += size;
            stats.peakBytes = Math.max(stats.peakBytes, stats.bytes);
            stats.uploads++;
          }
          return result;
        };
        WebGLRenderingContext.prototype.deleteTexture = function (texture) {
          if (texture) { stats.bytes -= sizes.get(texture) || 0; sizes.delete(texture); stats.deleted++; }
          return originalDelete.call(this, texture);
        };
      });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
      await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 10000 });
      await page.waitForTimeout(6000);
      const gpu = await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable';
      });
      const before = await page.evaluate(() => ({ ...window.__textureStats }));
      await page.evaluate(() => {
        window.__samples = [];
        window.__sampling = true;
        let previous;
        function frame(t) { if (!window.__sampling) return; if (previous) window.__samples.push(t - previous); previous = t; requestAnimationFrame(frame); }
        requestAnimationFrame(frame);
      });
      const card = page.locator('.free-image:visible').first();
      await card.hover();
      await page.waitForTimeout(1200);
      await page.mouse.move(700, 700);
      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(900);
      for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(200); }
      await page.waitForTimeout(500);
      const data = await page.evaluate(() => {
        window.__sampling = false;
        const sorted = window.__samples.slice().sort((a, b) => a - b);
        return { count: sorted.length, meanMs: sorted.reduce((a,b) => a+b, 0) / sorted.length,
          p95Ms: sorted[Math.floor(sorted.length * .95)], maxMs: sorted.at(-1),
          over33ms: sorted.filter(x => x > 33.4).length, textures: { ...window.__textureStats } };
      });
      runs.push({ gpu, before, ...data, errors });
      if (run === 0 && process.env.SCREENSHOT_DIR) {
        fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, 'home-gallery.png') });
        for (const route of ['about', 'projects', 'contact']) {
          await page.goto(`${process.env.TEST_URL || 'http://localhost:3002'}/${route}`, { waitUntil: 'load' });
          await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `${route}.png`), fullPage: true });
        }
      }
      await page.close();
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify({ environment: { browser: browser.version(), viewport: '1440x900', dpr: 1, cache: 'new context per run', frames: 'hover then scroll; RAF intervals, not GPU timings', textureBytes: 'RGBA8 uploaded texture estimate, excludes other GPU allocations' }, runs }, null, 2));
    console.log(JSON.stringify(runs));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
