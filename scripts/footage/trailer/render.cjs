const { chromium } = require('/Users/enzo/z13-website/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 1 });
  await p.goto('file://' + __dirname + '/cards.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  for (const id of ['cap-farm','cap-city','cap-orbit','cap-crew','cap-tram','cap-raid1','cap-raid2','cap-pond','cap-shuttle','title','end']) {
    await p.locator('#' + id).screenshot({ path: `${id}.png`, omitBackground: true });
  }
  const og = p.locator('#og');
  await og.screenshot({ path: 'og.png' });
  await b.close();
})();
