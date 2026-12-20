const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__visibilityStates = [];
      document.addEventListener('visibilitychange', () => window.__visibilityStates.push(document.visibilityState));
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.TEST_URL || 'http://localhost:3000/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await page.locator('.opening-image:visible').first().click();
    await page.locator('.filmstrip-overlay').waitFor();
    const other = await context.newPage();
    await other.goto('about:blank');
    await other.bringToFront();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
    await new Promise(resolve => setTimeout(resolve, 500));
    await cdp.send('Page.setWebLifecycleState', { state: 'active' });
    await page.bringToFront();
    await page.waitForTimeout(500);
    console.log('Visibility events:', await page.evaluate(() => window.__visibilityStates));
    assert.equal(await page.locator('.filmstrip-overlay').count(), 1);
    assert.equal(await page.locator('.filmstrip-canvas').evaluate(canvas => canvas.getContext('webgl').getError()), 0);
    await page.keyboard.press('Escape');
    await page.locator('.filmstrip-overlay').waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.body.style.overflow), '');
    assert.deepEqual(errors, []);
    console.log('PASS Chromium background freeze and return with Filmstrip open');
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
