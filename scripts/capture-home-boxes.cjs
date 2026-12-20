const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const output = process.env.CAPTURE_DIR || 'docs/reviews/home-boxes';
  fs.mkdirSync(output, { recursive: true });
  try {
    const results = {};
    for (const [width, height] of [[1440,900],[901,800],[900,800],[621,844],[620,844],[390,844],[320,640]]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      await page.goto(process.env.TEST_URL || 'http://localhost:3000/', { waitUntil: 'load' });
      await page.locator('.site-preloader').waitFor({ state: 'hidden', timeout: 15000 });
      await page.waitForTimeout(200);
      results[width] = await page.evaluate(() => {
        const get = selector => [...document.querySelectorAll(selector)].map(el => {
          const r = el.getBoundingClientRect();
          return { label: el.getAttribute('aria-label'), image: el.dataset.diffusionSrc,
            x: r.x, y: r.y, width: r.width, height: r.height, display: getComputedStyle(el).display };
        });
        return { gallery: get('.free-image') };
      });
      if ([1440,900,390,320].includes(width)) await page.screenshot({ path: path.join(output, `${width}.png`) });
      await page.close();
    }
    fs.writeFileSync(path.join(output, 'geometry.json'), JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
