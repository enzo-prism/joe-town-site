const sharp = require('sharp'),
  { A } = process.env;
const ground = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs>
<linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="#7bd4ff"/><stop offset=".7" stop-color="#fff9dd"/></linearGradient>
<linearGradient id="turf" x2="0%" y2="100%"><stop stop-color="#d8f07c"/><stop offset="1" stop-color="#9dd255"/></linearGradient>
<radialGradient id="s"><stop stop-color="#61470b" stop-opacity=".49"/><stop offset="1" stop-color="#61470b" stop-opacity="0"/></radialGradient></defs>
<path d="M0 0H1280V720H0Z" fill="url(#sky)"/>
<path d="M0 345Q280 178 720 424Q1024 166 1280 360V720H0Z" fill="#a6da90"/>
<path d="M0 468Q600 320 1280 465V720H0Z" fill="url(#turf)"/>
${[240, 640, 1040].map((x) => '<ellipse fill="url(#s)" cx="' + x + '" cy="580" rx="165" ry="35"/>').join('')}</svg>`);
(async () => {
  const base = await sharp(ground)
    .composite([
      { input: 'images/sunrise/valley_cherry.webp', left: -175, top: 100 },
      { input: 'images/sunrise/valley_oak.webp', left: 1040, top: 105 },
    ])
    .png()
    .toBuffer();
  for (let i = 0; i < 96; i++) {
    const layers = [];
    for (const [k, n] of [1, 0, 3].entries()) {
      const f = i - [4, 0, 8][k];
      const u = Math.max(0, Math.min(1, (f - 34) / 40));
      const a = Math.round(12 * (1 - Math.cos(Math.PI * u))) % 24;
      const pose = f < 0 ? 'front' + n : f < 24 ? 'treat' + n + '-' + f : 'turn' + n + '-' + a;
      const size = n === 0 ? 532 : 464;
      layers.push({
        input: await sharp(A + '/rig/' + pose + '.png')
          .resize(size)
          .png()
          .toBuffer(),
        left: 240 + k * 400 - size / 2,
        top: 580 - Math.round(size * 0.84),
      });
    }
    await sharp(base)
      .composite(layers)
      .jpeg({ quality: 95 })
      .toFile(A + '/cast/' + i + '.jpg');
  }
})();
