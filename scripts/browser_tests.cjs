const pw = require('playwright'),
  assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8317/';
// Playwright with optional AXE=1 axe-core checks. Stub analytics on all origins.
async function run(engine, width, height, mode) {
  const b = await pw[engine].launch();
  try {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 700,
      hasTouch: width < 700,
      deviceScaleFactor: width < 700 ? 2 : 1,
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
      javaScriptEnabled: mode !== 'nojs',
    });
    const issues = [],
      hits = [];
    const id = engine + width + mode;
    p.setDefaultTimeout(6500);
    p.on('pageerror', (e) => issues.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
    });
    await p.route(/googletagmanager|google-analytics/, (r) =>
      r.fulfill({ body: '', contentType: 'text/javascript' }),
    );
    p.on('requestfinished', async (r) => {
      try {
        hits.push([r.url().replace(base, ''), (await r.sizes()).responseBodySize]);
      } catch {}
    });
    await p.goto(base, { timeout: 20000 });
    await p.waitForTimeout(450);
    let sizes = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      document.body.scrollHeight,
      document.querySelector('.actions').getBoundingClientRect().bottom,
      ...Array.from(document.images)
        .filter((i) => i.complete && !i.naturalWidth)
        .map((i) => i.src),
    ]);
    console.log(
      id,
      sizes,
      hits.length,
      hits.reduce((s, r) => s + r[1], 0),
      issues,
    );
    assert.equal(sizes[0], width);
    assert.equal(sizes.length, 3);
    assert.deepEqual(issues, []);
    if (mode === 'nojs' || mode === 'layout') {
      assert(await p.locator('.actions a').first().isVisible());
      return;
    }
    if (mode === 'normal') {
      await p.locator('.mascot').click();
      await p.waitForFunction(() =>
        document.querySelector('.mascot span').style.backgroundImage.includes('wave'),
      );
      await p.waitForTimeout(1550);
    }
    if (width < 900) {
      await p.locator('.menu').click();
      await p.locator('#menu a[href="#faq"]').click();
      await p.waitForTimeout(1000);
      assert.equal(await p.evaluate(() => window.dataLayer.some((x) => x[1] === 'scroll')), false);
      assert(!(await p.locator('#menu').isVisible()));
      await p.locator('.mast .brand').click();
      await p.waitForTimeout(1000);
    }
    const click = async (s) => p.locator(s).first().click();
    await click('.actions [data-movie]');
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0.03);
    await click('#player .close');
    await click('#sound');
    await p.waitForTimeout(250);
    await click('#sound');
    for (let id of ['mac', 'ios', 'picnic']) {
      await click('[data-film=' + id + ']');
      await click('.frame a');
      await p.waitForFunction(() => document.querySelector('video').currentTime > 0.03);
      await click('#player .close');
    }
    await click('[data-look="1"]');
    await click('.turn-controls button:last-child');
    await p.waitForFunction(() =>
      document.querySelector('.turn span').style.backgroundImage.includes('spin1'),
    );
    await p.locator('.turn').press('ArrowLeft');
    assert.equal(await p.locator('.turn').getAttribute('aria-valuenow'), '15');
    await click('#treat');
    if (mode !== 'reduced')
      await p.waitForFunction(() =>
        document.querySelector('.turn span').style.backgroundImage.includes('treat1'),
      );
    else assert.equal(await p.locator('.turn span').evaluate((s) => s.style.backgroundImage), '');
    await click('.orbit button:first-child');
    assert.equal(await p.locator('#route').inputValue(), '20');
    await click('.orbit button:last-child');
    assert.equal(await p.locator('#route').inputValue(), '11');
    await click('#motion');
    let off = mode !== 'reduced';
    assert.equal(await p.evaluate(() => window.dataLayer.some((x) => x[1] === 'motion_toggle')), false);
    await p.reload();
    assert.equal(await p.evaluate(() => !document.documentElement.classList.contains('moving')), off);
    if (engine === 'chromium' && process.env.AXE) {
      await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      assert.deepEqual(
        await p.evaluate(async () =>
          (await axe.run()).violations.map((v) => [v.id, v.nodes.length, v.nodes[0].target]),
        ),
        [],
      );
    }
    if (mode === 'normal') {
      for (let page of ['press', 'privacy', 'playground']) {
        await p.goto(base + page + '.html', { timeout: 20000 });
        await p.waitForTimeout(350);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        if (page === 'playground') {
          await click('.hero [data-trailer]');
          assert(await p.evaluate(() => document.querySelector('.hero video').paused));
          await click('[data-trailer-close]');
          await click('[data-hatch-go]');
        }
      }
    }
    assert.deepEqual(issues, []);
    console.log('PASS', id);
  } finally {
    await b.close();
  }
}
(async () => {
  for (const batch of [
    [
      ['chromium', 390, 844, 'normal'],
      ['webkit', 390, 844, 'normal'],
      ['chromium', 1440, 900, 'normal'],
    ],
    [
      ['chromium', 375, 667, 'reduced'],
      ['webkit', 390, 844, 'nojs'],
      ['chromium', 320, 640, 'layout'],
      ['webkit', 820, 1180, 'layout'],
      ['chromium', 844, 390, 'layout'],
    ],
  ])
    await Promise.all(
      batch.map((x) =>
        run(...x).catch((e) => {
          console.log(
            x,
            e.message.slice(0, 550),
            e.stack
              .split('\n')
              .filter((t) => t.includes('tests.cjs'))
              .slice(0, 1),
          );
          process.exitCode = 1;
        }),
      ),
    );
})();
