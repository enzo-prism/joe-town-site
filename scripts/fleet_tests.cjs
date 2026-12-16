const { chromium, webkit } = require('playwright'),
  assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8317/';
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      const p = await b.newPage({
        viewport: { width: 320, height: 670 },
        isMobile: true,
        reducedMotion: 'reduce',
      });
      const issues = [];
      p.on('pageerror', (e) => issues.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400) issues.push(r.url());
      });
      await p.route(/google/, (r) => r.abort());
      await p.goto(base + 'fleet.html#stage-120');
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await p.innerText('#fort'), 'THE VERY FIRST MORNING');
      assert.equal(await p.evaluate(() => scrollY), 0);
      const all = await p.evaluate(async () => {
        const $ = (s) => document.querySelector(s),
          test = (ok, v) => {
            if (!ok) throw Error(String(v));
          };
        let seen = 0;
        const imgs = new Set();
        for (const k of window.campaign.keys()) {
          const sector = $('#sector');
          sector.value = k;
          sector.onchange();
          let i = 0;
          for (const button of document.querySelectorAll('#ports button')) {
            button.click();
            const d = window.campaign[k].forts[i++];
            test($('#fort').textContent === d.name, d.name);
            const r = button.getBoundingClientRect();
            test(r.left >= 0 && r.right <= 320, d.id);
            const url = getComputedStyle(button.querySelector('i')).backgroundImage.split('"')[1];
            test(url.endsWith('fleet' + (k + 1) + '.webp'), url);
            imgs.add(url);
            seen++;
          }
        }
        for (let k = 0; k < 5; k++) {
          const b = [...document.querySelectorAll('#rivals button')];
          imgs.add(getComputedStyle(b[0].querySelector('i')).backgroundImage.split('"')[1]);
          let wins = 0;
          for (let el of b) {
            el.click();
            if ($('#verdict').textContent.startsWith('Correct')) wins++;
          }
          test(wins === 1, 'war ' + k);
          $('#rematch').click();
        }
        await Promise.all(
          [...imgs].map((url) => {
            const im = new Image();
            im.src = url;
            return im.decode();
          }),
        );
        return [seen, imgs.size];
      });
      assert.deepEqual(all, [120, 25]);
      await p.goto(base + 'village.html#land');
      const pairs = await p.evaluate(() => {
        const sel = document.querySelector('#from-land'),
          to = document.querySelector('#to-land');
        let n = 0;
        for (let i = 0; i < 5; i++) {
          sel.value = i;
          sel.onchange();
          for (let j = i + 1; j <= 5; j++) {
            to.value = j;
            to.onchange();
            const expected = [600, 8000, 95000, 288000, 432000].slice(i, j).reduce((a, b) => a + b);
            if (
              !document
                .querySelector('#total')
                .textContent.includes(expected.toLocaleString('en-US') + ' gold')
            )
              throw Error('mismatch');
            n++;
          }
        }
        return n;
      });
      assert.equal(pairs, 15);
      await p.goto(base + '#flock');
      const looks = await p.evaluate(async () => {
        let count = 0;
        for (const cat of document.querySelectorAll('.collections button')) {
          cat.click();
          for (const button of document.querySelectorAll('#rack button:not([hidden])')) {
            button.click();
            const model = document.querySelector('#model img');
            await model.decode();
            if (model.alt !== 'Joe in ' + button.title) throw Error(button.title);
            count++;
          }
        }
        return count;
      });
      assert.equal(looks, 42);
      assert.deepEqual(issues, []);
      console.log(engine.name(), all, pairs, looks, 'pass');
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
