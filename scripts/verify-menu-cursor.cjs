const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');

(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const base = process.env.TEST_URL || 'http://localhost:3000';
  try {
    for (const route of ['/', '/projects']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}${route}`, { waitUntil: 'load' });
      if (route === '/') await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
      const links = page.locator('.main-nav a');
      const cursor = page.locator('.menu-link-cursor');
      for (const order of [[0, 1, 2, 3, 4, 5], [5, 4, 3, 2, 1, 0]]) {
        for (let i = 0; i < order.length; i++) {
          const box = await links.nth(order[i]).boundingBox();
          if (i) {
            const prev = await links.nth(order[i - 1]).boundingBox();
            const gapX = prev.x < box.x ? (prev.x + prev.width + box.x) / 2 : (box.x + box.width + prev.x) / 2;
            await page.mouse.move(gapX, box.y + box.height / 2, { steps: 5 });
            await page.waitForTimeout(40);
            assert.equal(await cursor.evaluate(el => el.classList.contains('is-visible')), true, `${route}: effect must remain active between links`);
            assert.equal(await page.locator('.global-cursor').evaluate(el => el.classList.contains('is-visible')), false, `${route}: global cursor must yield in the gap`);
          }
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
          assert.equal(await cursor.evaluate(el => el.classList.contains('is-visible')), true);
          await page.waitForTimeout(80);
        }
      }
      await page.waitForTimeout(700);
      const aligned = await page.evaluate(() => {
        const c = document.querySelector('.menu-link-cursor').getBoundingClientRect();
        const t = document.querySelector('.main-nav a span').getBoundingClientRect();
        return Math.abs(c.x - t.x) < 1 && Math.abs(c.width - t.width) < 1;
      });
      assert.equal(aligned, true, `${route}: cursor should settle on the active label`);
      await page.mouse.move(500, 400);
      await page.waitForTimeout(220);
      assert.equal(await cursor.evaluate(el => el.classList.contains('is-visible')), false);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(`PASS ${route}: menu gaps, both directions, cursor ownership and exit`);
    }
    const mobile = await browser.newPage({ viewport: { width: 700, height: 800 } });
    await mobile.goto(base, { waitUntil: 'load' });
    await mobile.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await mobile.locator('.mobile-menu-toggle').click();
    await mobile.locator('.mobile-site-nav a').first().hover();
    await mobile.locator('.mobile-site-nav a').nth(1).hover();
    assert.equal(await mobile.locator('.menu-link-cursor').evaluate(el => el.classList.contains('is-visible')), true);
    await mobile.keyboard.press('Escape');
    assert.equal(await mobile.locator('.mobile-menu-toggle').getAttribute('aria-expanded'), 'false');
    assert.equal(await mobile.locator('.menu-link-cursor').evaluate(el => el.classList.contains('is-visible')), false);
    await mobile.close();
    console.log('PASS narrow menu and Escape');

    const reduced = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await reduced.goto(base, { waitUntil: 'load' });
    await reduced.locator('.main-nav a').first().hover();
    assert.equal(await reduced.locator('.menu-link-cursor').evaluate(el => getComputedStyle(el).display), 'none');
    await reduced.keyboard.press('Tab');
    assert.ok(await reduced.evaluate(() => document.activeElement instanceof HTMLElement));
    await reduced.close();
    console.log('PASS reduced motion and keyboard');

    const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await touch.goto(base, { waitUntil: 'load' });
    await touch.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await touch.locator('.mobile-menu-toggle').tap();
    assert.equal(await touch.locator('.mobile-menu-toggle').getAttribute('aria-expanded'), 'true');
    assert.equal(await touch.locator('.menu-link-cursor').evaluate(el => getComputedStyle(el).display), 'none');
    await touch.close();
    console.log('PASS touch menu');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
