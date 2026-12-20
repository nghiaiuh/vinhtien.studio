const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    let aborted = 0;
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/images/textures/**', route => { aborted++; return route.abort(); });
    await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await page.locator('.free-image:visible').first().hover();
    await page.locator('.free-image.cursor-diffusion-active').waitFor({ timeout: 15000 });
    assert.ok(aborted > 0, 'variant requests were actually blocked');
    assert.deepEqual(errors, []);
    console.log('Blocked texture variants: original image fallback and hover effect passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
