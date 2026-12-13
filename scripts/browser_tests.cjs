const pw = require('playwright'),
  assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8317/';
// Playwright with optional AXE=1 axe-core checks. Stub analytics on all origins.
async function run(engine, width, height, mode) {
  const b = await pw[engine].launch(engine === 'chromium' ? { args: ['--mute-audio'] } : {});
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
    await p.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.volume = 0;
        return play.call(this);
      };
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
    assert(
      await p.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        const center = rect('.bird1');
        if (matchMedia('(min-width:540px) and (max-width:980px) and (max-height:500px)').matches)
          return (
            rect('.headline').right < center.left &&
            rect('.headline').bottom < rect('.actions').top &&
            rect('.actions').bottom < innerHeight
          );
        return (
          rect('.headline').bottom < center.y + center.height * 0.12 &&
          rect('.actions').top > center.y + center.height * 0.85
        );
      }),
      'Hero must leave clearance above and below the central character',
    );
    if (mode !== 'nojs') {
      assert(
        await p.evaluate(async () => {
          await document.fonts.ready;
          const header = document.querySelector('.mast');
          const title = document.querySelector('h1').getBoundingClientRect();
          return [...header.querySelectorAll('a, button')].every((el) => {
            const rect = el.getBoundingClientRect();
            if (!rect.width) return true;
            const text = document.createRange();
            text.selectNodeContents(el.querySelector('span') || el);
            const lines = [...text.getClientRects()].filter((r) => r.width && r.height);
            return (
              rect.left > 0 &&
              rect.right < innerWidth &&
              rect.bottom < title.top &&
              lines.every(
                (r) => r.top <= rect.top + rect.height / 2 && r.bottom >= rect.top + rect.height / 2,
              )
            );
          });
        }),
        'Header controls and labels must fit on one line above the wordmark',
      );
    }
    // Rasterize the source artwork once, independently of its displayed size.
    if (engine === 'chromium' && width === 1440) {
      for (const selector of ['h1 img', '.mast .brand img']) {
        const clearEdges = await p.locator(selector).evaluate(async (img) => {
          await img.decode();
          const canvas = document.createElement('canvas');
          const { naturalWidth: w, naturalHeight: h } = img;
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const pixels = ctx.getImageData(0, 0, w, h).data;
          let painted = false;
          for (let i = 0; i < w * h; i++) {
            if (!pixels[4 * i + 3]) continue;
            if (i < w || i >= w * (h - 1) || i % w === 0 || i % w === w - 1) return false;
            painted = true;
          }
          return painted;
        });
        assert(clearEdges, selector + ' must have transparent padding on every edge');
      }
    }
    if (mode === 'nojs' || mode === 'layout') {
      assert(await p.locator('.actions a').first().isVisible());
      if (mode === 'nojs') assert.equal(await p.locator('.shelf a:visible').count(), 20);
      return;
    }
    assert(!hits.some(([url]) => /\.(mp4|m4a|webm)$/.test(url)));
    const click = async (s) => p.locator(s).first().click();
    if (mode === 'normal') {
      await click('.bird1');
      await p.waitForFunction(() =>
        document.querySelector('.bird1 span').style.backgroundImage.includes('hello1'),
      );
      if (width <= 700) await click('.menu');
      await click('#night');
      assert(await p.locator('html.dark').count());
      await click('#night');
      await click('#motion');
      if (width <= 700) await click('#menu .close');
    }
    assert(!(await p.locator('html.moving').count()));
    if (width < 900) {
      await click('.menu');
      await click('#menu a[href="#faq"]');
      assert(!(await p.locator('#menu').isVisible()));
      assert.equal(await p.evaluate(() => window.dataLayer.some((x) => x[1] === 'scroll')), false);
      await click('.mast .brand');
    }
    await click('#sound');
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'true');
    await click('#sound');
    const clips = await p.locator('.shelf a').evaluateAll((links) => links.map((link) => link.dataset.movie));
    assert.equal(clips.length, 20);
    assert.equal(new Set(clips).size, 20);
    await click('.actions [data-movie]');
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0.03);
    assert.equal(await p.locator('#clip-list').inputValue(), 'gameplay');
    await click('#previous-film');
    assert.equal(await p.locator('#clip-list').inputValue(), clips.at(-1));
    await click('#next-film');
    assert.equal(await p.locator('#clip-list').inputValue(), 'gameplay');
    if (width === 1440) {
      // Play the short village shot through. The default Python dev server cannot seek.
      await p.locator('#clip-list').selectOption('orchard');
      await p.locator('#continuous').check();
      await p.waitForFunction(() => document.querySelector('video').readyState >= 2);
      await p.locator('video').evaluate((v) => {
        v.playbackRate = 8;
      });
      await p.waitForFunction(() => document.querySelector('#clip-list').value === 'street');
      await p.locator('video').evaluate((v) => {
        v.playbackRate = 1;
      });
      await p.locator('#continuous').uncheck();
    }
    for (const film of width === 1440 || engine === 'webkit' ? clips : ['town', 'tailor', 'mac', 'ios']) {
      await p.locator('#clip-list').selectOption(film);
      await p.waitForFunction((id) => {
        const video = document.querySelector('#player video');
        return (
          video.currentSrc === document.querySelector('.shelf [data-movie="' + id + '"]').href &&
          video.currentTime > 0.03
        );
      }, film);
      assert(await p.locator('video').evaluate((v) => v.muted));
    }
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('video').hasAttribute('src'));
    for (let i = 0; i < 5; i++) {
      await p.locator('.genres button').nth(i).click();
      assert.equal(await p.locator('.shelf:visible').count(), 1);
      assert(await p.locator('#films-' + i).isVisible());
    }
    if (width <= 700) {
      await click('.movies .pager:not([hidden]) button:last-child');
      await p.waitForFunction(() => document.querySelector('#films-4').scrollLeft > 150);
      await click('.movies .pager:not([hidden]) button:first-child');
      await p.waitForFunction(() => document.querySelector('#films-4').scrollLeft < 2);
      await p.locator('#guide select').selectOption('7');
      await p.waitForFunction(() => document.querySelector('.pages').scrollLeft > 1700);
      await click('#guide .pager button:last-child');
      await p.waitForFunction(() => document.querySelector('.pages').scrollLeft < 2);
    }
    await click('#films-4 a');
    assert.equal(await p.locator('#clip-list').inputValue(), 'mac');
    await click('#try-it');
    await p.waitForFunction(() => location.hash === '#starflight' && !document.querySelector('#player').open);
    await click('.pages summary');
    await click('.snapshot');
    await p.locator('#screen img').evaluate((img) => img.decode());
    await click('#screen .close');
    await click('.pages summary');
    if (width <= 700) {
      await click('.space .expand');
      await click('#arcade #board button:nth-child(2)');
      await p.setViewportSize({ width: height, height: width });
      assert.match(await p.locator('#arcade #fuel').textContent(), /13/);
      await p.setViewportSize({ width, height });
      await click('#arcade .close');
      await click('#starflight #undo');
      await click('.modes .expand');
    }
    await click('#lanes button');
    if (width <= 700) await click('#arcade .close');
    assert(await p.locator('#advance').isEnabled());
    await click('#rewind');
    assert(await p.locator('#advance').isDisabled());
    // Minimal clockwise turns for each opening from the Swift district export.
    for (const turns of [[6], [6, 6, 6, 9, 9, 9], [0, 5, 9, 9], [0, 0, 1, 5, 5, 6]]) {
      await p.evaluate((turns) => {
        for (const i of turns) document.querySelector('#lanes').children[i].click();
      }, turns);
      assert(
        await p.locator('#advance').isEnabled(),
        'Unsolved ' + (await p.locator('#lights').textContent()),
      );
      await click('#advance');
    }
    await click('#restore');
    assert.equal(await p.locator('#rack button').count(), 18);
    await click('#rack button:last-child');
    await click('.next');
    await p.waitForFunction(() =>
      document.querySelector('#model span').style.backgroundImage.includes('turn17'),
    );
    await p.locator('#model').press('ArrowLeft');
    assert.equal(await p.locator('#model').getAttribute('aria-valuenow'), '0');
    const names = new Set();
    for (let i = 0; i < 14; i++) {
      await click('#shuffle');
      names.add(await p.locator('#name').inputValue());
    }
    assert.equal(names.size, 14);
    await p.locator('#name').fill('PrivateName');
    await click('#rack button:last-child');
    const [download] = await Promise.all([p.waitForEvent('download'), click('#save')]);
    const png = require('node:fs').readFileSync(await download.path());
    assert.equal(png.readUInt32BE(16), 1000);
    assert.equal(png.readUInt32BE(20), 1250);
    assert(!(await p.evaluate(() => JSON.stringify(window.dataLayer).includes('PrivateName'))));
    await p.locator('#board .ship').press('ArrowRight');
    assert.match(await p.locator('#fuel').textContent(), /13/);
    await click('#undo');
    assert.match(await p.locator('#fuel').textContent(), /14/);
    await click('#board button:nth-child(2)');
    await click('#restart');
    assert(await p.locator('#undo').isDisabled());
    // Independently solve all ten boards, then replay every move through the buttons.
    const results = await p.evaluate(() => {
      function solve({ map, fuel }) {
        const queue = [[0, '', []]],
          seen = new Set();
        while (queue.length) {
          const [at, stars, path] = queue.shift();
          const key = at + ':' + stars;
          if (seen.has(key)) continue;
          seen.add(key);
          if (map[at] === 'E' && stars.split(',').filter(Boolean).length === 3) return path;
          if (path.length === fuel) continue;
          for (const n of [at + 1, at - 1, at + 6, at - 6]) {
            if (!map[n] || map[n] === '#' || Math.abs((n % 6) - (at % 6)) > 1) continue;
            const next = map[n] === 'O' ? [...map].findIndex((s, i) => s === 'O' && n !== i) : n;
            let collected = stars;
            if (map[n] === '*') collected = [...new Set([...stars.split(','), String(n)])].sort().join(',');
            queue.push([next, collected, [...path, n]]);
          }
        }
        throw Error('Unsolvable ' + map);
      }
      return window.catalog.ages.map((age) => {
        const path = solve(age);
        for (const i of path) document.querySelector('#board').children[i].click();
        const result = document.querySelector('#status').textContent;
        document.querySelector('#dock').click();
        return result;
      });
    });
    assert.match(await p.locator('#best').textContent(), /All 30 stars/);
    assert.equal(results.length, 10);
    results.forEach((text) => assert.match(text, /Docked at .* with 3 stars!/));
    await p.reload({ timeout: 20000 });
    assert(!(await p.locator('html.moving').count()));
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
      ['webkit', 568, 320, 'layout'],
      ['webkit', 430, 932, 'layout'],
      ['webkit', 1024, 768, 'layout'],
      ['chromium', 1101, 780, 'layout'],
      ['webkit', 1201, 700, 'layout'],
      ['chromium', 1348, 1347, 'layout'],
      ['chromium', 768, 768, 'layout'],
      ['chromium', 600, 800, 'layout'],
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
