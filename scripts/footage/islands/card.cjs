// Serve the site locally first. Render the same typography and art as the hero.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
    await page.route(/google/, (r) => r.abort());
    await page.goto('http://127.0.0.1:8317/');
    await page.addStyleTag({
      content:
        '.mast,.actions,.price,.hero-foot,.sky-trails{display:none}.hero-inner{min-height:630px;padding:0}.wrap{margin-inline:6%}.intro{width:46vw}.scene img{object-position:66% top}',
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector('.scene img').decode();
    });
    await page.screenshot({ path: 'images/islands/share.jpg', quality: 94 });
  } finally {
    await browser.close();
  }
})();
