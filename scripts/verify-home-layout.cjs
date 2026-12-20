const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(process.env.TEST_URL || 'http://localhost:3000/', { waitUntil: 'load' });
      await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
      const tile = page.locator('.free-image').last();
      const before = await tile.evaluate(el => ({
        width: el.offsetWidth,
        height: el.offsetHeight,
        top: el.getBoundingClientRect().top,
        galleryHeight: el.parentElement.clientHeight,
        y: parseFloat(getComputedStyle(el).getPropertyValue('--gallery-y')) || 0,
      }));
      await tile.evaluate((el, isMobile) => {
        el.style.setProperty(isMobile ? '--gallery-mobile-scale' : '--gallery-desktop-scale', '1.2');
        el.style.setProperty(isMobile ? '--gallery-mobile-y' : '--gallery-desktop-y', String(0.35));
        window.dispatchEvent(new Event('resize'));
      }, name === 'mobile');
      await page.waitForTimeout(250);
      const after = await tile.evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight, top: el.getBoundingClientRect().top }));
      assert.ok(Math.abs(after.width / before.width - 1.2) < 0.02, `${name}: width should scale`);
      assert.ok(Math.abs(after.height / before.height - 1.2) < 0.02, `${name}: height should scale`);
      assert.ok(Math.abs((after.top - before.top) - before.galleryHeight * (0.35 - before.y)) < 2, `${name}: y should use scene height`);
      const firstBox = page.locator('.free-image:visible').first();
      const firstBefore = await firstBox.evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight }));
      await firstBox.evaluate((el, isMobile) => el.style.setProperty(isMobile ? '--gallery-mobile-scale' : '--gallery-desktop-scale', '1.1'), name === 'mobile');
      await page.waitForTimeout(100);
      const firstAfter = await firstBox.evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight }));
      assert.ok(Math.abs(firstAfter.width / firstBefore.width - 1.1) < 0.02, `${name}: scene 0 width should scale`);
      assert.ok(Math.abs(firstAfter.height / firstBefore.height - 1.1) < 0.02, `${name}: scene 0 height should scale`);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(`PASS ${name}: gallery position and scale`);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
