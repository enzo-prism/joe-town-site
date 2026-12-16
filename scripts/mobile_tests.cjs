// Touch and rotation regressions for phones. Run against a byte-range HTTP server.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8317/';

async function test(engine) {
  const browser = await engine.launch();
  try {
    const portrait = { width: 390, height: 740 };
    const page = await browser.newPage({
      viewport: portrait,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/google-analytics|googletagmanager/, (route) => route.fulfill({ body: '' }));
    const visit = async (path) => {
      await page.goto(base + path, { timeout: 25000 });
      await page.evaluate(() => document.fonts.ready);
    };
    const tap = (selector) => page.locator(selector).tap();
    const fit = async (selector) => {
      const failures = await page.locator(selector).evaluateAll((nodes) =>
        nodes
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width > 0 &&
              (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
            );
          })
          .map((el) => el.id || el.className),
      );
      assert.deepEqual(failures, [], selector + ' must stay on screen');
    };
    const selected = async (group, n) => {
      await page.waitForFunction(
        ([group, n]) => {
          const row = document.getElementById('films-' + group);
          const link = row.children[n];
          const pick = row.previousElementSibling.querySelector('.filmstrip').children[n];
          const left = pick.getBoundingClientRect().left - pick.parentElement.getBoundingClientRect().left;
          return (
            !row.hidden &&
            Math.abs(row.getBoundingClientRect().left - link.getBoundingClientRect().left) < 2 &&
            pick.getAttribute('aria-pressed') === 'true' &&
            left >= -1 &&
            left + pick.offsetWidth <= pick.parentElement.clientWidth + 1 &&
            document.querySelector('.clip-count').textContent ===
              'Clip ' + (n + 1) + ' / ' + row.children.length
          );
        },
        [group, n],
      );
    };
    await visit('#game');
    await page.waitForFunction(
      () =>
        Math.abs(
          document.querySelector('#game').getBoundingClientRect().top -
            document.querySelector('.mast').offsetHeight,
        ) < 3,
    );
    await selected(0, 0);
    await fit('.genres button,.pager:visible .filmstrip button,.shelf:visible .current .still');
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      const box = await page.locator('.shelf:visible .current .still').boundingBox();
      for (let i = 0; i <= 12; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: box.x + box.width * (0.88 - 0.06 * i), y: box.y + box.height / 2 }],
        });
        await page.waitForTimeout(24);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await selected(0, 1);
    }
    await tap('.genres button:nth-child(3)');
    const strip = '.pager:visible .filmstrip';
    await tap(strip + ' button:last-child');
    await selected(2, 7);
    await tap('.genres button:first-child');
    await tap('.genres button:nth-child(3)');
    await selected(2, 7);
    await tap('#films-2 .current');
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await page.locator('#player').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    for (const [width, height] of [
      [844, 390],
      [568, 320],
      [320, 568],
      [390, 740],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction((w) => innerWidth === w, width);
      await fit('#player .close,#clip-list,#player video,#previous-film,#next-film');
      assert(
        await page.locator('#player').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        'Player width',
      );
    }
    await tap('#next-film');
    await tap('#player .close');
    await selected(3, 0);
    await fit('.shelf:visible .current .still');
    await page.locator('#guide select').selectOption('6');
    await page.waitForFunction(() => document.querySelector('.pages').scrollLeft > 2000);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.locator('#topic-6').waitFor({ state: 'visible' });
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => document.querySelector('.pages').scrollLeft > 2000);
    await page.setViewportSize({ width: 320, height: 568 });
    for (const [path, target] of [
      ['', '#game'],
      ['village', '#land'],
      ['friends', '#post-office'],
      ['fleet', '#directory'],
      ['atlas', '#stages'],
    ]) {
      if (path) await visit(path + '.html');
      await tap('.menu');
      assert.equal(await page.locator('#menu .destination').count(), 4);
      await page.locator('#menu').evaluate((el) => (el.scrollTop = el.scrollHeight));
      await fit('#menu .close');
      await tap('#menu [href="' + target + '"]');
      await page.waitForFunction(
        (hash) => location.hash === hash && !document.querySelector('#menu').open,
        target,
      );
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (path === 'village')
        assert(await page.locator('.scroll-table').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      const undersized = await page
        .locator('select, input[type="search"], .genres button, .mast a,.mast button,.visit-steps button')
        .evaluateAll((nodes) =>
          nodes
            .filter((el) => {
              const rect = el.getBoundingClientRect();
              return (
                rect.width &&
                (rect.height < 44 ||
                  rect.width < 44 ||
                  (el.matches('input,select') && parseFloat(getComputedStyle(el).fontSize) < 16))
              );
            })
            .map((el) => el.id || el.className),
        );
      assert.deepEqual(undersized, [], path + ' controls');
      if (path === 'fleet' || path === 'atlas') {
        const input = page.locator('.finder input');
        await page.locator('.stage-index article').nth(5).scrollIntoViewIfNeeded();
        await fit('.finder input');
        await input.tap();
        await input.fill('73');
        await input.press('Enter');
        await page.waitForFunction((h) => location.hash === h, path === 'fleet' ? '#stage-73' : '#hall-13');
        assert(!(await input.evaluate((el) => el === document.activeElement)));
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS mobile', engine.name());
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) await test(engine);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
