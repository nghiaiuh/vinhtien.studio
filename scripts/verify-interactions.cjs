// Requires playwright-core and Chromium; set PLAYWRIGHT_CORE_PATH and CHROME_PATH if needed.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const base = new URL(process.env.TEST_URL || 'http://localhost:3000/').origin;

(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const [name, viewport, hasTouch] of [
      ['desktop', { width: 1440, height: 900 }, false],
      ['mobile', { width: 390, height: 844 }, true],
    ]) {
      const page = await browser.newPage({ viewport, hasTouch, isMobile: hasTouch, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/', { waitUntil: 'load' });
      await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
      assert.equal(await page.locator('.free-gallery').count(), 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const card = page.locator('.opening-image:visible').first();
      const id = await card.getAttribute('data-box-id');
      const image = await card.getAttribute('data-diffusion-src');
      await card.focus();
      await page.keyboard.press('Enter');
      await page.locator('.filmstrip-overlay').waitFor();
      assert.equal(await page.evaluate(() => history.state.vinhTienHomeFilmstrip.imageSrc), image);
      const detailUrl = page.url();
      const pause = page.locator('.filmstrip-wave-toggle');
      await pause.click();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.waitForTimeout(100);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await pause.getAttribute('aria-pressed'), 'true');
      if (hasTouch) {
        await page.waitForTimeout(600);
        const stage = page.locator('.filmstrip-stage');
        const rect = await stage.boundingBox();
        const before = await page.locator('.filmstrip-canvas').screenshot();
        const cdp = await page.context().newCDPSession(page);
        const x = Math.round(rect.x + rect.width / 2);
        const y = Math.round(rect.y + rect.height * 0.7);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 110 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(300);
        const after = await page.locator('.filmstrip-canvas').screenshot();
        assert.equal(before.equals(after), false, 'touch drag changes the filmstrip');
        await cdp.detach();
      }
      const zoom = page.locator('.filmstrip-sr-controls button').first();
      await zoom.focus();
      await page.keyboard.press('Enter');
      const lightbox = page.locator('.filmstrip-lightbox');
      await lightbox.waitFor();
      assert.equal(await page.evaluate(() => !!document.activeElement.closest('.filmstrip-lightbox')), true);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => !!document.activeElement.closest('.filmstrip-lightbox')), true);
      await page.keyboard.press('Escape');
      await lightbox.waitFor({ state: 'detached' });
      assert.equal(await page.locator('.filmstrip-overlay').count(), 1);
      await page.goBack();
      await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
      assert.equal(new URL(page.url()).pathname, '/');
      assert.equal(await page.evaluate(() => document.body.style.overflow), '');
      await page.goForward();
      await page.locator('.filmstrip-overlay').waitFor();
      assert.equal(page.url(), detailUrl);
      assert.equal(await page.evaluate(() => history.state.vinhTienHomeFilmstrip.imageSrc), image);
      await page.keyboard.press('Escape');
      await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.boxId), id);
      assert.equal(await page.evaluate(() => document.body.style.overflow), '');
      if (!hasTouch) {
        const otherCard = page.locator('[data-box-id="slot-01-combo-bao"]');
        const selectedImage = await otherCard.getAttribute('data-diffusion-src');
        // Some browsers do not focus a button on pointer click.
        await card.focus();
        await otherCard.evaluate(element => element.click());
        await page.locator('.filmstrip-overlay').waitFor();
        await page.waitForTimeout(400);
        const stage = page.locator('.filmstrip-stage');
        const rect = await stage.boundingBox();
        await stage.click({ position: { x: rect.width / 2, y: rect.height / 2 } });
        await page.locator('.filmstrip-lightbox').waitFor();
        assert.equal(await page.locator('.filmstrip-lightbox__img').getAttribute('src'), selectedImage,
          'the selected non-first gallery image is centered in the viewer');
        await page.keyboard.press('Escape');
        await page.locator('.filmstrip-lightbox').waitFor({ state: 'detached' });
        await page.keyboard.press('Escape');
        await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
        assert.equal(await page.evaluate(() => document.activeElement?.dataset.boxId), 'slot-01-combo-bao');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const scrollBefore = await page.evaluate(() => scrollY);
        await card.click();
        await page.locator('.filmstrip-overlay').waitFor();
        await page.goBack();
        await page.goForward();
        await page.locator('.filmstrip-overlay').waitFor();
        await page.waitForTimeout(900);
        assert.equal(await page.locator('.filmstrip-overlay').count(), 1, 'old close timer cannot close reopened viewer');
        await page.keyboard.press('Escape');
        await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
        assert.equal(await page.evaluate(() => document.body.style.overflow), '');
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - scrollBefore) < 2, 'gallery scroll position is preserved');
        await card.click();
        await page.locator('.filmstrip-overlay').waitFor();
        await page.evaluate(() => document.querySelector('a[href="/about"]').click());
        await page.waitForURL('**/about');
        assert.equal(await page.evaluate(() => document.body.style.overflow), '');
        assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-filmstrip-open')), false);
      }
      await page.goto(detailUrl, { waitUntil: 'load' });
      await page.locator('.filmstrip-overlay').waitFor();
      await page.keyboard.press('Escape');
      await page.waitForURL(/\/(projects|objects)$/);
      assert.deepEqual(errors, []);
      console.log(`${name}: keyboard, nested focus, history, direct detail and scroll lock passed`);
      await page.close();
    }
    const page = await browser.newPage();
    for (const path of ['/projects', '/objects', '/about', '/contact', '/careers', '/legal']) {
      const response = await page.goto(base + path, { waitUntil: 'load' });
      assert.equal(response.status(), 200, path);
      assert.ok(await page.locator('main').count(), `${path} has content`);
    }
    for (const path of ['/missing', '/about/extra', '/objects/ho-ca-koi-viet-sing']) {
      const response = await page.goto(base + path, { waitUntil: 'load' });
      assert.equal(response.status(), 404, path);
    }
    for (const path of ['/contact', '/careers']) {
      await page.goto(base + path, { waitUntil: 'load' });
      // Wait for the client form to hydrate before sending keyboard input.
      await page.waitForTimeout(700);
      const trigger = page.locator('button[aria-haspopup="listbox"]');
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await page.locator('[role="option"]').first().waitFor();
      await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'option');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'option');
      const first = await page.evaluate(() => document.activeElement.textContent);
      await page.keyboard.press('ArrowDown');
      assert.notEqual(await page.evaluate(() => document.activeElement.textContent), first);
      await page.keyboard.press('Enter');
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
      await page.keyboard.press('ArrowDown');
      await page.locator('[role="option"]').first().waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
      const sent = [];
      page.on('request', request => { if (request.method() === 'POST') sent.push(request.url()); });
      await page.locator('[name="name"]').fill('Test');
      await page.locator('[name="email"]').fill('test@example.com');
      await page.locator('[name="message"]').fill('Prototype check');
      await page.locator('button[type="submit"]').click();
      await page.getByRole('status').waitFor();
      assert.deepEqual(sent, [], 'prototype form must not send data');
    }
    await page.close();
    const fallback = await browser.newPage({ reducedMotion: 'reduce' });
    await fallback.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl' || type === 'experimental-webgl') return null;
        return getContext.call(this, type, ...args);
      };
    });
    await fallback.goto(base + '/', { waitUntil: 'load' });
    await fallback.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await fallback.locator('.opening-image:visible').first().click();
    await fallback.locator('.filmstrip-dom-fallback button').first().click();
    await fallback.locator('.filmstrip-lightbox').waitFor();
    await fallback.keyboard.press('Escape');
    await fallback.locator('.filmstrip-lightbox').waitFor({ state: 'detached' });
    await fallback.keyboard.press('Escape');
    await fallback.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
    await fallback.close();
    console.log('404 and WebGL-unavailable image fallback passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
