// Lab profiling: cold context, 4x CPU slowdown, desktop and touch emulation.
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const url = process.env.TEST_URL || 'http://localhost:3002';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const results = [];
  try {
    for (const profile of [
      { name: 'desktop-4x', viewport: { width: 1280, height: 720 }, touch: false },
      { name: 'mobile-4x', viewport: { width: 390, height: 844 }, touch: true },
    ]) {
      for (let run = 0; run < Number(process.env.MEASURE_RUNS || 3); run++) {
        const page = await browser.newPage({ viewport: profile.viewport, deviceScaleFactor: 1, hasTouch: profile.touch, isMobile: profile.touch });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await page.addInitScript(() => {
          window.__lab = { uploads: [], resizes: [], longTasks: [], frames: [], sampling: false };
          try { new PerformanceObserver(list => window.__lab.longTasks.push(...list.getEntries().map(e => ({ start: e.startTime, duration: e.duration })))).observe({ type: 'longtask', buffered: true }); } catch {}
          const tex = WebGLRenderingContext.prototype.texImage2D;
          WebGLRenderingContext.prototype.texImage2D = function (...args) {
            const start = performance.now(); const result = tex.apply(this, args);
            window.__lab.uploads.push({ start, duration: performance.now() - start }); return result;
          };
          const draw = CanvasRenderingContext2D.prototype.drawImage;
          CanvasRenderingContext2D.prototype.drawImage = function (...args) {
            const start = performance.now(); const result = draw.apply(this, args);
            window.__lab.resizes.push({ start, duration: performance.now() - start }); return result;
          };
        });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(url, { waitUntil: 'load' });
        try { await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 20000 }); }
        catch (error) { console.error('Page errors:', errors); throw error; }
        await page.waitForTimeout(5000);
        const renderer = await page.evaluate(() => {
          const gl = document.createElement('canvas').getContext('webgl'); const ext = gl?.getExtension('WEBGL_debug_renderer_info');
          return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable';
        });
        await page.evaluate(() => {
          const lab = window.__lab; lab.sampling = true; lab.sampleStart = performance.now(); let previous;
          function frame(t) { if (!lab.sampling) return; if (previous) lab.frames.push({ start: previous, duration: t - previous }); previous = t; requestAnimationFrame(frame); }
          requestAnimationFrame(frame);
        });
        if (!profile.touch) {
          await page.locator('.free-image:visible').first().hover();
          await page.waitForTimeout(700);
          await page.mouse.move(640, 600);
          await page.mouse.wheel(0, 1000);
        } else {
          await page.evaluate(() => window.scrollTo(0, document.querySelector('.free-gallery').offsetTop));
        }
        await page.waitForTimeout(900);
        for (let i = 0; i < 6; i++) {
          if (profile.touch) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700 }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 350 }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          } else await page.mouse.wheel(0, 500);
          await page.waitForTimeout(220);
        }
        await page.waitForTimeout(500);
        const lab = await page.evaluate(() => {
          const x = window.__lab; x.sampling = false; const start = x.sampleStart;
          const frames = x.frames.slice().sort((a, b) => a.duration - b.duration);
          const after = list => list.filter(e => e.start >= start);
          const summarize = list => ({ count: list.length, maxMs: Math.max(0, ...list.map(e => e.duration)), totalMs: list.reduce((sum, e) => sum + e.duration, 0) });
          const slow = x.frames.filter(f => f.duration > 33.4);
          return { frames: { count: frames.length, meanMs: frames.reduce((s, f) => s + f.duration, 0) / (frames.length || 1), p95Ms: frames[Math.floor(frames.length * .95)]?.duration, maxMs: frames.at(-1)?.duration, over33ms: slow.length },
            uploads: summarize(after(x.uploads)), resizes: summarize(after(x.resizes)), longTasks: summarize(after(x.longTasks)),
            slowWithUploadOrResize: slow.filter(f => [...after(x.uploads), ...after(x.resizes)].some(e => e.start >= f.start && e.start < f.start + f.duration)).length,
            galleryActive: document.querySelector('.free-gallery')?.classList.contains('is-loop-active') };
        });
        results.push({ profile: profile.name, run: run + 1, renderer, ...lab, errors });
        console.log(JSON.stringify(results.at(-1)));
        await page.close();
      }
    }
    fs.writeFileSync(process.env.MEASURE_OUTPUT || 'docs/refactoring/texture-load-measure.json', JSON.stringify({ environment: { browser: browser.version(), cpuThrottle: 4, cache: 'new context per run', dpr: 1, note: 'CPU throttle is not a physical device or GPU throttle; instrumented timings add overhead; resize/texImage2D are JS call durations, not total GPU time.' }, results }, null, 2));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
