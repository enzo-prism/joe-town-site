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
    if (mode === 'offline-fonts') await p.route(/\.woff2$/, (route) => route.abort());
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
        const header = rect('.mast');
        const title = rect('h1 img');
        const copy = rect('.intro p');
        const actions = rect('.actions');
        const foot = rect('.hero-foot');
        return (
          header.bottom < title.top &&
          title.left > 0 &&
          title.right < innerWidth &&
          title.bottom < copy.top &&
          copy.bottom < actions.top &&
          (foot.height === 0 || actions.bottom < foot.top) &&
          [...document.querySelectorAll('.actions .btn')].every((el) => el.scrollWidth <= el.clientWidth + 1)
        );
      }),
      'The header, title, copy, actions and scene controls need separate space',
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
    if (mode === 'nojs' || mode === 'layout' || mode === 'offline-fonts') {
      assert(await p.locator('.actions a').first().isVisible());
      if (mode === 'nojs') assert.equal(await p.locator('.shelf a:visible').count(), 29);
      return;
    }
    assert(!hits.some(([url]) => /\.(mp4|m4a|webm)$/.test(url)));
    assert(
      !hits.some(([url]) => /orbit\/(settlement|launch)(-square)?\.webp$/.test(url)),
      'Defer the other campaign scenes',
    );
    const click = async (s) => p.locator(s).first().click();
    for (const [button, scene] of [
      ['.forward', 'pilot'],
      ['.forward', 'commander'],
      ['.forward', 'settlement'],
      ['.forward', 'launch'],
      ['.forward', 'admiral'],
      ['.back', 'launch'],
    ]) {
      await click(button);
      const src = await p.locator('.scene:not(.departing) img').evaluate(async (img) => {
        await img.decode();
        return img.currentSrc;
      });
      assert(src.endsWith(scene + (width <= 700 ? '-square' : '') + '.webp'));
    }
    if (mode === 'normal') {
      await click('.roster summary');
      await click('.bird1');
      await p.waitForFunction(() =>
        document.querySelector('.bird1 span').style.backgroundImage.includes('hello1'),
      );
      if (width <= 1050) await click('.menu');
      await click('#motion');
      if (width <= 1050) await click('#menu .close');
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
    assert.equal(clips.length, 29);
    assert.equal(new Set(clips).size, 29);
    await click('.deck');
    assert.match(await p.locator('.mail-index span').textContent(), /Sunset/);
    await click('.mail-index button:last-child');
    assert.match(await p.locator('.mail-index span').textContent(), /Orbital/);
    await click('.actions [data-movie]');
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0.03);
    assert.equal(await p.locator('#clip-list').inputValue(), 'gameplay');
    await click('#previous-film');
    assert.equal(await p.locator('#clip-list').inputValue(), 'spot');
    await click('#previous-film');
    assert.equal(await p.locator('#clip-list').inputValue(), 'eggdrop');
    await click('#previous-film');
    assert.equal(await p.locator('#clip-list').inputValue(), 'fox');
    await click('#previous-film');
    assert.equal(await p.locator('#clip-list').inputValue(), clips.at(-1));
    await click('#next-film');
    await click('#next-film');
    await click('#next-film');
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
      await click('.movies .pager:not([hidden]) > button:last-child');
      await p.waitForFunction(() => document.querySelector('#films-4').scrollLeft > 150);
      await click('.movies .pager:not([hidden]) > button:first-child');
      await p.waitForFunction(() => document.querySelector('#films-4').scrollLeft < 2);
      await p.locator('#guide select').selectOption('7');
      await p.waitForFunction(() => document.querySelector('.pages').scrollLeft > 1700);
      await click('#guide .pager button:last-child');
      await p.waitForFunction(() => document.querySelector('.pages').scrollLeft < 2);
    }
    for (const button of await p.locator('.era-links button').all()) {
      await button.click();
      assert(await p.locator('#' + (await button.getAttribute('aria-controls'))).isVisible());
      assert.equal(await p.locator('.eras article:not([hidden])').count(), 1);
    }
    if (width > 700) {
      await click('.topics button:last-child');
      assert(await p.locator('#topic-7').isVisible());
      await click('.topics button:first-child');
    }
    // A single World Egg rank fits a Nova Ram or two Fold Foxes.
    const draft = p.locator('.draft');
    await p.locator('#rank').selectOption('1');
    await draft.nth(2).locator('button:last-child').click();
    assert.match(await p.locator('#usage').textContent(), /16 . 16 spaces.*Full/);
    assert.equal(await p.locator('.draft button:last-child:enabled').count(), 0);
    await click('#clear-squad');
    const fox = draft.nth(3).locator('button:last-child');
    await fox.click();
    await fox.click();
    assert.match(await p.locator('#usage').textContent(), /16 . 16 spaces.*Full/);
    await p.locator('#rank').selectOption('3');
    await draft.nth(4).locator('button:last-child').click();
    await draft.nth(1).locator('button:last-child').click();
    assert.match(await p.locator('#usage').textContent(), /48 . 48 spaces.*Full/);
    await p.locator('#rank').selectOption('2');
    assert.match(await p.locator('#usage').textContent(), /Over by 16/);
    await click('#clear-squad');
    await draft.first().locator('button:last-child').click();
    assert.match(await p.locator('#usage').textContent(), /5 . 32 spaces/);
    await click('#squad [data-movie]');
    assert.equal(await p.locator('#clip-list').inputValue(), 'squad');
    await click('#try-it');
    await p.waitForFunction(() => location.hash === '#squad');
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
      assert(
        await p
          .locator('#arcade')
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
        'Landscape flight board must fit',
      );
      await p.setViewportSize({ width, height });
      await click('#arcade .close');
      await click('#starflight #undo');
      await click('.modes .expand');
      await p.setViewportSize({ width: 568, height: 320 });
      assert(
        await p
          .locator('#arcade')
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
        'Landscape road board must fit',
      );
      await p.setViewportSize({ width, height });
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
    assert.equal(await p.locator('#rack button').count(), 42);
    assert.equal(await p.locator('#rack button:visible').count(), 8);
    await click('.collections button:last-child');
    assert.equal(await p.locator('#rack button:visible').count(), 18);
    await click('.collections button:nth-child(2)');
    assert.equal(await p.locator('#rack button:visible').count(), 16);
    await click('#rack button:last-child');
    await click('.next');
    await p.waitForFunction(() =>
      document.querySelector('#model span').style.backgroundImage.includes('turn41'),
    );
    await p.locator('#model').press('ArrowLeft');
    assert.equal(await p.locator('#model').getAttribute('aria-valuenow'), '0');
    const names = new Set();
    for (let i = 0; i < 14; i++) {
      await click('#shuffle');
      names.add(await p.locator('#name').inputValue());
    }
    assert.equal(names.size, 14);
    await click('.collections button:nth-child(2)');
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
      for (let page of ['fleet', 'village', 'friends', 'atlas', 'press', 'privacy', 'playground']) {
        await p.goto(base + page + '.html', { timeout: 20000 });
        await p.waitForTimeout(350);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        if (
          ['fleet', 'village', 'friends', 'atlas'].includes(page) &&
          engine === 'chromium' &&
          process.env.AXE
        ) {
          await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
          const violations = await p.evaluate(async () =>
            (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
          );
          assert.deepEqual(violations, []);
        }
        if (page === 'fleet') {
          assert.equal(await p.locator('#index-list li').count(), 120);
          const mapFits = await p.evaluate(() => {
            const box = document.querySelector('.airspace').getBoundingClientRect();
            return [...document.querySelectorAll('#ports button')].every((el) => {
              const target = el.getBoundingClientRect();
              return target.left >= box.left && target.right <= box.right;
            });
          });
          assert(mapFits, 'Every fort should fit inside the chart');
          await click('#ports button:nth-child(3)');
          assert.equal(await p.locator('#fort').textContent(), 'Timber Watch');
          await click('#captain');
          assert.equal(await p.locator('#gold').textContent(), '1,920');
          await click('#cleared');
          assert.equal(await p.locator('#gold').textContent(), '288');
          await click('#prev-sector');
          await click('#captain');
          assert.equal(await p.locator('#fort').textContent(), 'The Very First Morning');
          assert.equal(await p.locator('#related').getAttribute('href'), 'atlas.html#hall-20');
          await p.fill('#fort-search', '73');
          await click('#index-list li:visible a');
          assert.equal(await p.locator('#related').getAttribute('href'), 'atlas.html#hall-13');
          await click('#rivals button:nth-child(3)');
          assert.match(await p.locator('#verdict').textContent(), /three stars/);
          await click('#rivals button:nth-child(2)');
          assert.match(await p.locator('#verdict').textContent(), /Correct/);
          await click('#rematch');
          assert.match(await p.locator('#verdict').textContent(), /Fleet 02/);
        }
        if (page === 'village') {
          await click('[data-hall="9"]');
          await click('#night');
          assert.match(await p.locator('.sun-track img').getAttribute('src'), /ny-9-night/);
          assert.equal(await p.locator('#sun-version').textContent(), 'Hall 9 · 54.1 · Night');
          await click('[data-hall="20"]');
          assert.match(await p.locator('.sun-track img').getAttribute('src'), /ny-20-night/);
          await click('#night');
          assert.match(await p.locator('.sun-track img').getAttribute('src'), /ny-20\.webp/);
          await click('.dock-links a:nth-child(3)');
          assert.match(await p.locator('.dock-shot img').getAttribute('src'), /ny-tailor/);
          await click('#midnight');
          assert.equal(await p.locator('.party-view input').inputValue(), '100');
          assert(await p.locator('#blimp').isVisible());
          await p.waitForFunction(() => /Happy New Year/.test(document.querySelector('#cheer').textContent), null, { timeout: 9000 });
          assert.equal(await p.locator('#count b').count(), 4);
          await p.locator('.party-view input').press('Home');
          assert(await p.locator('#blimp').isHidden());
          assert(await p.locator('#count').isHidden());
          assert.equal(await p.locator('#cheer').textContent(), '');
          assert.match(await p.locator('#total').textContent(), /823,600 gold/);
          await p.selectOption('#to-land', '1');
          await p.selectOption('#from-land', '4');
          assert.match(await p.locator('#total').textContent(), /432,000 gold/);
          await p.locator('#coop-level').press('End');
          assert.match(await p.locator('#egg-pay').textContent(), /32,000/);
        }
        if (page === 'friends') {
          for (const button of await p.locator('.visit-steps button').all()) {
            await button.click();
            await p.waitForFunction(
              () => document.querySelector('[data-visit]:not([hidden]) img')?.naturalWidth > 0,
            );
          }
          await click('[data-visit]:visible a');
          assert(await p.locator('#zoom').isVisible());
          await click('#zoom .close');
          await click('.stationery button:last-child');
          await p.fill('#greeting', 'Welcome to Second Dawn!');
          await p.fill('#sign', 'PrivateSender');
          const [card] = await Promise.all([p.waitForEvent('download'), click('#save-post')]);
          const bytes = require('node:fs').readFileSync(await card.path());
          assert.equal(card.suggestedFilename(), 'joe-town-orbital.png');
          assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1440, 1200]);
          assert(!hits.some(([url]) => url.includes('PrivateSender')));
        }
        if (page === 'atlas') {
          assert.equal(await p.locator('.stage-index li').count(), 60);
          for (const [i, world] of (await p.locator('.world').all()).entries()) {
            await world.click();
            assert.equal(await p.locator('.world-card:visible').getAttribute('id'), 'hall-' + (11 + i));
            assert.equal(
              await p.locator('.world-card:visible .btn').getAttribute('href'),
              '/?hall=' + (11 + i) + '#starflight',
            );
          }
          await click('.world-step button:last-child');
          assert(await p.locator('#hall-11').isVisible());
          await click('#hall-11 .jump-stages');
          assert.equal(await p.locator('.stage-index li:visible').count(), 6);
          await click('#reset-find');
          assert.equal(await p.locator('.stage-index li:visible').count(), 60);
          await p.fill('#search', 'Moss Pilots');
          assert.equal(await p.locator('.stage-index li:visible').count(), 6);
          await p.fill('#search', '73');
          assert.equal(await p.locator('.stage-index li:visible').count(), 1);
          await click('.stage-index li:visible a');
          assert(await p.locator('#hall-13').isVisible());
          await click('#hall-13 .btn');
          await p.waitForFunction(
            () => location.hash === '#starflight' && document.querySelector('#route')?.value === '13',
          );
          assert.equal(await p.locator('.atlas-link').getAttribute('href'), 'atlas.html#hall-13');
        }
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
      ['chromium', 390, 844, 'offline-fonts'],
      ['webkit', 320, 640, 'offline-fonts'],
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
