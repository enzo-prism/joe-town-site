const pw = require('playwright');
(async () => {
  const b = await pw.chromium.launch(),
    p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await p.route(/google/, (r) => r.abort());
  await p.goto('http://127.0.0.1:8317/');
  await p.addStyleTag({
    content:
      '.hero{padding:0;min-height:630px;height:630px}.mast,.down,.hero:after,.actions,.intro,.price,.versions-link{display:none}.pitch{width:43vw;margin-left:3vw}.scene{width:62vw;bottom:-2%}.hook{font-size:42px}.foreground{background-size:10%,9%,16%}',
  });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'images/sunrise/share.jpg', quality: 93 });
  await b.close();
})();
