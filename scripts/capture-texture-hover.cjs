const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await page.goto(process.env.TEST_URL || 'http://localhost:3002/', { waitUntil: 'load' });
    await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
    await page.waitForTimeout(3500);
    const card = page.locator('.free-image:visible').first();
    await card.hover();
    await page.locator('.free-image.cursor-diffusion-active').waitFor();
    await page.waitForTimeout(1000);
    await card.screenshot({ path: process.env.CAPTURE_OUTPUT || 'docs/reviews/texture-hover.png' });
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
