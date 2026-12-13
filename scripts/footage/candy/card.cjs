const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await page.route(/google/, (r) => r.abort());
  await page.goto('http://127.0.0.1:8317/');
  await page.addStyleTag({
    content:
      '.hero{min-height:630px}.mast,.down,.buy,.headline p{display:none}.headline{top:5%}h1{width:65%}.cast{width:97cqh;bottom:8%}.land{height:86%}',
  });
  await page.screenshot({ path: 'images/candy/share.jpg', quality: 94 });
  await b.close();
})();
