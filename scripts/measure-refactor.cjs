// Production lab comparison: three fresh contexts for each profile.
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const fs = require('node:fs');
const profiles = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile-emulated', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'cpu-4x', viewport: { width: 1440, height: 900 }, cpu: 4 },
  { name: 'network-limited', viewport: { width: 1440, height: 900 }, network: true },
];
(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
  const runs = [];
  const selectedProfiles = process.env.MEASURE_PROFILES?.split(',') ?? profiles.map(profile => profile.name);
  const targets = (process.env.TEST_URLS || process.env.TEST_URL || 'http://localhost:3018/').split(',');
  const repetitions = Number(process.env.MEASURE_RUNS || 3);
  try {
    for (const profile of profiles.filter(item => selectedProfiles.includes(item.name))) for (let run = 1; run <= repetitions; run++) for (const target of targets) {
      const context = await browser.newContext({ viewport: profile.viewport, isMobile: !!profile.isMobile, hasTouch: !!profile.hasTouch });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      if (profile.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
      if (profile.network) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 750000, uploadThroughput: 250000 });
      await page.addInitScript(() => {
        const original = WebGLRenderingContext.prototype.texImage2D;
        const originalBind = WebGLRenderingContext.prototype.bindTexture;
        const originalDelete = WebGLRenderingContext.prototype.deleteTexture;
        const bindings = new WeakMap();
        const sizes = new WeakMap();
        window.__textureBytes = { current: 0, peak: 0 };
        WebGLRenderingContext.prototype.bindTexture = function (target, texture) {
          if (target === this.TEXTURE_2D) bindings.set(this, texture);
          return originalBind.call(this, target, texture);
        };
        WebGLRenderingContext.prototype.deleteTexture = function (texture) {
          if (texture) { window.__textureBytes.current -= sizes.get(texture) || 0; sizes.delete(texture); }
          return originalDelete.call(this, texture);
        };
        window.__uploads = [];
        WebGLRenderingContext.prototype.texImage2D = function (...args) {
          const start = performance.now();
          try {
            const result = original.apply(this, args);
            const texture = bindings.get(this);
            if (texture) {
              const source = args[5];
              const width = args.length === 6 ? (source?.width || source?.videoWidth || 0) : args[3];
              const height = args.length === 6 ? (source?.height || source?.videoHeight || 0) : args[4];
              window.__textureBytes.current -= sizes.get(texture) || 0;
              const bytes = width * height * 4;
              sizes.set(texture, bytes);
              window.__textureBytes.current += bytes;
              window.__textureBytes.peak = Math.max(window.__textureBytes.peak, window.__textureBytes.current);
            }
            return result;
          }
          finally { window.__uploads.push(performance.now() - start); }
        };
      });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(target, { waitUntil: 'load', timeout: 60000 });
      await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 60000 });
      await page.waitForTimeout(2000);
      const initial = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource').filter(r => new URL(r.name).pathname.startsWith('/images/'));
        const scripts = performance.getEntriesByType('resource').filter(r => new URL(r.name).pathname.endsWith('.js'));
        const gl = document.createElement('canvas').getContext('webgl');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return { imageRequests: resources.length, textureRequests: resources.filter(r => new URL(r.name).pathname.includes('/textures/')).length,
          imageBytes: resources.reduce((sum, r) => sum + r.transferSize, 0), scriptBytes: scripts.reduce((sum, r) => sum + r.transferSize, 0), uploads: [...window.__uploads], textureBytes: { ...window.__textureBytes },
          gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable' };
      });
      await page.evaluate(() => { window.__frames = []; window.__sample = true; let last; function tick(t) { if (!window.__sample) return; if (last) window.__frames.push(t-last); last=t; requestAnimationFrame(tick); } requestAnimationFrame(tick); });
      for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 450); await page.waitForTimeout(180); }
      const scrollP95 = await page.evaluate(() => { window.__sample = false; const a=window.__frames.sort((x,y)=>x-y); return a[Math.floor(a.length*.95)] || null; });
      await page.keyboard.press('Home'); await page.waitForTimeout(350);
      const card = page.locator('.opening-image:visible').first();
      const openStart = Date.now(); await card.click(); await page.locator('.filmstrip-overlay').waitFor();
      const openMs = Date.now() - openStart;
      const box = await page.locator('.filmstrip-stage').boundingBox();
      await page.evaluate(() => { window.__frames = []; window.__sample = true; let last; function tick(t) { if (!window.__sample) return; if (last) window.__frames.push(t-last); last=t; requestAnimationFrame(tick); } requestAnimationFrame(tick); });
      await page.mouse.move(box.x + box.width*.7, box.y + box.height*.5); await page.mouse.down();
      await page.mouse.move(box.x + box.width*.3, box.y + box.height*.5, {steps: 15}); await page.mouse.up(); await page.waitForTimeout(500);
      const dragP95 = await page.evaluate(() => { window.__sample = false; const a=window.__frames.sort((x,y)=>x-y); return a[Math.floor(a.length*.95)] || null; });
      runs.push({ target, profile: profile.name, run, initial, scrollP95, openMs, dragP95, errors });
      console.log(JSON.stringify(runs.at(-1)));
      await context.close();
    }
    fs.writeFileSync(process.env.MEASURE_OUTPUT || 'docs/refactoring/performance-lab.json', JSON.stringify({ browser: browser.version(), targets, methodology: 'Fresh context per run; targets alternate per repetition; RAF intervals are not GPU time; transferSize includes response overhead; texImage2D call duration is CPU submission time; texture bytes exclude mipmaps and driver allocations.', runs }, null, 2));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
