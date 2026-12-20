const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => {
      window.__glErrors = [];
      window.__filmstripDraws = 0;
      for (const name of ['drawArrays', 'drawElements']) {
        const original = WebGLRenderingContext.prototype[name];
        WebGLRenderingContext.prototype[name] = function (...args) {
          const value = original.apply(this, args);
          if (this.canvas.classList.contains('filmstrip-canvas')) window.__filmstripDraws++;
          const error = this.getError();
          // A draw can race the browser's context-lost event; the sentinel is
          // expected during the simulated loss, unlike invalid restored handles.
          if (error !== this.NO_ERROR && error !== this.CONTEXT_LOST_WEBGL) window.__glErrors.push({ name, error });
          return value;
        };
      }
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 10000 });
    const firstCard = page.locator('.opening-image:visible').first();
    await firstCard.hover();
    await page.locator('.cursor-diffusion-canvas').waitFor({ state: 'attached', timeout: 10000 });
    await page.evaluate(() => {
      const gl = document.querySelector('.cursor-diffusion-canvas').getContext('webgl');
      window.__cursorGl = gl;
      window.__cursorLoss = gl.getExtension('WEBGL_lose_context');
      window.__cursorLoss.loseContext();
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__cursorLoss.restoreContext());
    await page.waitForTimeout(500);
    await page.mouse.move(700, 700);
    await firstCard.hover();
    await page.locator('.cursor-diffusion-canvas').waitFor({ state: 'attached', timeout: 10000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__cursorGl.getError()), 0, 'cursor context restores without GPU errors');
    await page.evaluate(() => {
      const gl = document.querySelector('.scroll-image-distortion').getContext('webgl');
      window.__scrollGl = gl;
      window.__scrollLoss = gl.getExtension('WEBGL_lose_context');
      window.__scrollLoss.loseContext();
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__scrollLoss.restoreContext());
    await page.waitForTimeout(500);
    for (let pass = 0; pass < 2; pass++) {
      for (const card of await page.locator('.opening-image:visible').all()) {
        await card.hover();
        await page.waitForTimeout(180);
      }
    }
    await page.mouse.move(700, 700);
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(1100);
    for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(160); }
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => window.__scrollGl.getError()), 0, 'scroll context restores without GPU errors');
    const result = await page.evaluate(() => ({
      glErrors: window.__glErrors,
      active: document.querySelector('.free-gallery')?.classList.contains('is-loop-active'),
      visible: [...document.querySelectorAll('.free-image')].filter((el) => {
        const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
      }).length,
    }));
    assert.equal(result.active, true);
    assert.ok(result.visible > 0);
    assert.deepEqual(result.glErrors, []);
    assert.deepEqual(errors, []);
    await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 10000 });
    await page.locator('.opening-image:visible').first().click();
    await page.locator('.filmstrip-overlay').waitFor();
    await page.getByRole('button', { name: 'Tạm dừng trôi tự động' }).click();
    // Cruise velocity eases to zero after pausing; allow that existing motion
    // to settle before asserting that the renderer sleeps.
    await page.waitForTimeout(6000);
    const drawsBeforeIdle = await page.evaluate(() => window.__filmstripDraws);
    assert.ok(drawsBeforeIdle > 0, 'filmstrip drew images before the idle check');
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.__filmstripDraws), drawsBeforeIdle, 'paused filmstrip stops drawing when settled');
    await page.locator('.filmstrip-stage').dispatchEvent('wheel', { deltaY: 200 });
    await page.waitForFunction((before) => window.__filmstripDraws > before, drawsBeforeIdle);
    await page.evaluate(() => {
      const gl = document.querySelector('.filmstrip-canvas').getContext('webgl');
      window.__filmstripGl = gl;
      window.__filmstripLoss = gl.getExtension('WEBGL_lose_context');
      window.__filmstripLoss.loseContext();
    });
    await page.locator('.filmstrip-dom-fallback button').first().waitFor();
    await page.locator('.filmstrip-dom-fallback button').first().click();
    await page.locator('.filmstrip-lightbox').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.filmstrip-lightbox').waitFor({ state: 'detached' });
    await page.evaluate(() => window.__filmstripLoss.restoreContext());
    await page.waitForTimeout(600);
    assert.equal(await page.locator('.filmstrip-dom-fallback').count(), 1, 'fallback retains its focused control while restoring');
    await page.locator('.filmstrip-close').focus();
    await page.locator('.filmstrip-dom-fallback').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__filmstripGl.getError()), 0, 'filmstrip context restores without GPU errors');
    assert.deepEqual(await page.evaluate(() => window.__glErrors), []);
    assert.deepEqual(errors, []);
    await page.evaluate(() => window.__filmstripLoss.loseContext());
    await page.locator('.filmstrip-dom-fallback').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
    await page.evaluate(() => window.__filmstripLoss.restoreContext());
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.body.style.overflow), '');
    assert.deepEqual(errors, [], 'unmount during context loss must clean up safely');
    console.log('Repeated hover and gallery scrolling: visible media, no WebGL or page errors');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

