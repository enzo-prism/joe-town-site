const sharp = require('sharp'),
  { G } = process.env;
const src = G + '/Sources/GameRenderer/Resources/VillageSprites/',
  out = 'images/candy/';
const xml = (w, h, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
let seed = 1871;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
async function render(small, phone = false) {
  const w = phone ? 840 : small ? 1160 : 2200,
    h = 940,
    layers = [];
  const svg = (content) => layers.push({ input: xml(w, h, content), left: 0, top: 0 });
  async function prop(n, x, y, size, flip = false, blur = 0) {
    const im = sharp(src + n + '.png')
      .trim({ threshold: 2 })
      .resize({ width: size });
    if (flip) im.flop();
    if (blur) im.blur(blur);
    const { data, info } = await im.png().toBuffer({ resolveWithObject: true });
    const left = x - Math.floor(size / 2),
      top = y - info.height;
    const crop = {
      left: Math.max(0, -left),
      top: Math.max(0, -top),
      width: Math.min(size, left + size, w - left),
      height: Math.min(info.height, top + info.height, h - top),
    };
    if (crop.width < 1 || crop.height < 1) return;
    svg(
      `<defs><radialGradient id="s"><stop stop-color="#395018" stop-opacity=".56"/><stop offset="1" stop-color="#506126" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y - size * 0.09}" rx="${size * 0.66}" ry="${size * 0.18}" fill="url(#s)"/>`,
    );
    layers.push({
      input: await sharp(data).extract(crop).png().toBuffer(),
      left: Math.max(left, 0),
      top: Math.max(top, 0),
    });
  }
  function grad(id, a, b, c) {
    return `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  }
  for (let j = 0; j < 2; j++) {
    let far =
      '<defs>' +
      grad('hill', ...(j ? ['#8ddbb6', '#76d3ac', '#afe591'] : ['#b2ece0', '#7fd6d6', '#b0ede1'])) +
      '</defs>';
    for (let x = -130; x < w; x += 100 + rand() * 90) {
      const y = 140 + 80 * j + rand() * 88 + 60 * Math.sin((x / w) * Math.PI);
      far += `<rect x="${x}" y="${y}" width="240" height="380" rx="94" fill="url(#hill)"/>`;
    }
    svg(far);
  }
  for (let x = -20; x < w + 80; x += 64 + rand() * 52)
    await prop(
      rand() < 0.2 ? 'valley_cherry' : 'valley_oak',
      Math.round(x),
      Math.round(368 + rand() * 35),
      Math.round(74 + rand() * 48),
      rand() < 0.5,
      2,
    );
  const turf = `M0 326 Q${w * 0.24} 393 ${w * 0.5} 357 T${w} 353 V940H0Z`;
  svg(`<defs>${grad('m', '#e5ff86', '#addd46', '#76bc31')}</defs><path d="${turf}" fill="url(#m)"/>`);
  const tex = await sharp(src + 'meadow_flock.png')
    .resize(740)
    .removeAlpha()
    .ensureAlpha(0.18)
    .png()
    .toBuffer();
  layers.push({
    input: await sharp({ create: { width: w, height: h, channels: 4, background: '#0000' } })
      .composite([
        { input: tex, tile: true },
        { input: xml(w, h, '<path d="' + turf + '"/>'), blend: 'dest-in' },
      ])
      .png()
      .toBuffer(),
  });
  let tips = '';
  for (let i = 0; i < 700; i++) {
    const x = rand() * w,
      y = 380 + rand() * 570,
      z = rand() * 0.78 + 0.25;
    tips += `<path fill="${i % 3 ? '#568d20' : '#fffca7'}" opacity=".36" transform="translate(${x},${y}) scale(${z})" d="M0 0Q-5 -14 -14 -16Q-7 -1 0 0M4 0Q2 -16 12 -24L8 -4L23 -12L16 -3Z"/>`;
  }
  svg(tips);
  const pond = 'M-30 500 Q330 545 640 428 Q790 365 1100 373 Q890 377 750 453 Q370 680 -30 661Z';
  svg(
    `<defs>${grad('water', '#a0f5ff', '#3bd8ed', '#36afe1')}</defs><g transform="scale(${w / 2200},1)"><path d="${pond}" fill="#91c62e" stroke="#76a52e" stroke-width="25"/><path d="${pond}" fill="url(#water)" stroke="#b0f7ff" stroke-width="6"/><path stroke="#b0f7ff" stroke-width="6" stroke-linecap="round" d="M117 603h93m18 -17h33m245 -68h44m60 -25h17m-177 60h26"/></g>`,
  );
  const k = small ? 0.76 : 1;
  // On phones the flock spans the frame. Bring the village above their shoulders.
  if (phone) {
    for (const [name, x, y, size, flip] of [
      ['valley_oak', 15, 371, 183],
      ['valley_maple', 189, 365, 154],
      ['valley_pine', 316, 368, 110],
      ['valley_pine', 575, 362, 113],
      ['valley_cherry', 810, 384, 180],
      ['prop_toy_windmill', 212, 382, 163],
      ['valley_cottage', 48, 410, 261],
      ['bldg_corn_press', 626, 404, 175],
      ['cosmos_hall1', 797, 415, 256],
      ['valley_berry', 2, 483, 141],
      ['valley_bridge', 95, 646, 164],
      ['valley_berry', 831, 579, 160],
      ['valley_caps', 803, 631, 118, true],
      ['bldg_flower_patch', -8, 693, 91],
      ['valley_berry', -26, 948, 196, true],
      ['valley_berry', 862, 942, 138],
      ['valley_caps', 36, 952, 124],
      ['detail_flowers', 807, 907, 76],
    ])
      await prop(name, x, y, size, flip);
  } else
    for (let [n, x, y, z, f, b] of [
      ['valley_oak', 30, 424, 325],
      ['valley_maple', 333, 407, 172],
      ['valley_pine', 633, 410, 131],
      ['valley_oak', 695, 401, 124],
      ['prop_toy_windmill', 513, 441, 232],
      ['valley_cottage', 221, 514, 415],
      ['valley_berry', 55, 533, 210],
      ['valley_bridge', 349, 659, 280],
      ['valley_caps', 77, 755, 201],
      ['valley_oak', -556, 418, 190],
      ['valley_pine', -640, 424, 138],
      ['bldg_corn_press', -508, 472, 249],
      ['valley_cherry', -60, 478, 365],
      ['cosmos_hall1', -268, 587, 417],
      ['valley_berry', -22, 626, 285],
      ['bldg_flower_patch', -461, 575, 143],
      ['valley_caps', -225, 692, 175, true],
      ['valley_berry', 2, 922, 379, true],
      ['bldg_flower_patch', 236, 857, 171],
      ['valley_berry', -133, 923, 350],
      ['detail_flowers', -343, 835, 155],
      ['valley_caps', 395, 960, 133],
      ['valley_berry', -505, 1060, 265, true, 2],
      ['valley_berry', 281, 1093, 294, true, 2],
      ['valley_caps', -55, 1020, 223, false, 2],
      ['valley_caps', 44, 1073, 230, false, 2],
    ])
      if (!small || y < 740 || Math.abs(x) < 350)
        await prop(
          n,
          Math.round(
            (x < 0 ? w : 0) + (x < 0 ? -1 : 1) * ((Math.abs(x) - (small ? (y > 740 ? 263 : 155) : 0)) * k),
          ),
          y,
          Math.round(z * k),
          f,
          b,
        );
  let flowers = '';
  for (let i = 0; i < 90; i++) {
    const x = rand() * w,
      y = 591 + rand() * 349;
    if (x < w * 0.1 || x > w * 0.9 || Math.abs(x - w / 2) < w * (small ? 0.375 : 0.165)) continue;
    flowers += `<g transform="translate(${x} ${y}) scale(${0.33 + rand() * 0.77})"><ellipse fill="#526c15" opacity=".4" rx="17" ry="5" cy="9"/>${Array.from({ length: 6 }, (_, n) => '<ellipse ry="10" rx="7" cy="-9" transform="rotate(' + n * 60 + ')" fill="' + (i % 4 ? '#fffdea' : '#ff9776') + '"/>').join('')}<circle r="8" fill="#ffb422"/></g>`;
  }
  svg(flowers);
  await sharp({ create: { width: w, height: h, channels: 4, background: '#0000' } })
    .composite(layers)
    .webp({ quality: 88 })
    .toFile(out + (phone ? 'grove' : small ? 'glen' : 'valley') + '.webp');
}
async function renderAll() {
  if (!process.argv.includes('--phone')) {
    await render(false);
    await render(true);
  }
  seed = 510;
  await render(true, true);
}
renderAll();
