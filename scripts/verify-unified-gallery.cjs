const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const [name, viewport] of [['desktop', {width:1440,height:900}], ['mobile',{width:390,height:844}]]) {
      const p = await b.newPage({ viewport, reducedMotion: 'reduce' });
      const errors = []; p.on('pageerror', e => errors.push(e.message));
      await p.goto(process.env.TEST_URL || 'http://localhost:3000/', {waitUntil:'load'});
      await p.locator('.site-preloader').waitFor({state:'hidden'});
      assert.equal(await p.locator('.free-gallery').count(), 1);
      const opening = p.locator('.free-gallery .opening-image').first();
      assert.equal(await opening.isVisible(), true);
      const before = await opening.evaluate(el => el.style.translate);
      await p.mouse.wheel(0, 800);
      await p.waitForTimeout(300);
      assert.notEqual(await opening.evaluate(el => el.style.translate), before, 'opening image must move in the gallery loop');
      await p.keyboard.press('Home');
      await p.waitForTimeout(300);
      const initial = await opening.evaluate(el => parseFloat(el.style.translate.split(' ')[1]));
      const cycle = await p.locator('.free-gallery').evaluate(el => ({
        height: el.clientHeight,
        scenes: new Set([...el.querySelectorAll('[data-loop-scene]')].map(tile => tile.dataset.loopScene)).size,
      }));
      await p.mouse.wheel(0, cycle.height * cycle.scenes / 0.9);
      await p.waitForTimeout(400);
      const wrapped = await opening.evaluate(el => parseFloat(el.style.translate.split(' ')[1]));
      assert.ok(Math.abs(initial - wrapped) < 2, 'opening image returns after one complete gallery cycle');
      await opening.click();
      await p.locator('.filmstrip-overlay').waitFor();
      await p.keyboard.press('Escape');
      await p.locator('.filmstrip-overlay').waitFor({state:'detached'});
      assert.deepEqual(errors, []);
      console.log('PASS',name,'single gallery, opening scroll and detail');
      await p.close();
    }
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

