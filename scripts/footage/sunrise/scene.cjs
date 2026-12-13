const sharp = require('sharp'),
  { G, W, A } = process.env;
const src = G + '/Sources/GameRenderer/Resources/VillageSprites/',
  out = W + '/images/sunrise/';
const xml = (w, h, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
let seed = 54178;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
async function render() {
  const w = 1500,
    h = 1260,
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
  const turf = 'M-50 1260 Q60 900 196 782 Q400 505 950 457 Q1240 410 1550 550 L1550 1300H-50Z';
  svg(
    `<defs><linearGradient id="m" x2="0" y2="1"><stop stop-color="#e5fa88"/><stop offset=".33" stop-color="#bfe75b"/><stop offset=".9" stop-color="#94cd43"/></linearGradient></defs><path d="${turf}" fill="url(#m)"/>`,
  );
  const tex = await sharp(src + 'meadow_flock.png')
    .resize(750)
    .removeAlpha()
    .ensureAlpha(0.17)
    .png()
    .toBuffer();
  const texture = await sharp({ create: { width: w, height: h, channels: 4, background: '#0000' } })
    .composite([
      { input: tex, tile: true },
      { input: xml(w, h, '<path d="' + turf + '"/>'), blend: 'dest-in' },
    ])
    .png()
    .toBuffer();
  layers.push({ input: texture });
  let tips = '';
  for (let i = 0; i < 430; i++) {
    const x = rand() * w,
      y = 510 + rand() * 760,
      z = rand() * 0.86 + 0.45;
    if (y < Math.max(520, 1150 - x * 1.12)) continue;
    tips += `<path fill="${i % 2 ? '#528d22' : '#fff89e'}" opacity=".38" transform="translate(${x},${y}) scale(${z})" d="M0 0Q-5 -14 -14 -16Q-7 -1 0 0M4 0Q2 -16 12 -24L8 -4L23 -12L16 -3Z"/>`;
  }
  svg(tips);
  svg(
    `<path d="M980 595Q721 680 968 788Q1120 890 861 1041L1218 1280H276Q326 1048 701 941Q956 887 776 792Q575 649 920 577Z" fill="#d4ae52" opacity=".5"/><path d="M980 585Q721 670 968 778Q1120 880 861 1031L1218 1280H276Q326 1038 701 931Q956 877 776 782Q575 639 920 567Z" fill="#ffe1a0"/>`,
  );
  for (let a of [
    ['valley_pine', 434, 646, 177, false, 1.6],
    ['valley_oak', 580, 636, 215, true, 0.9],
    ['valley_cherry', 1134, 558, 276, false, 1.4],
    ['valley_pine', 1295, 594, 209, false, 1.6],
    ['valley_oak', 1448, 646, 326, true, 1.3],
    ['bldg_corn_silo', 991, 525, 262],
    ['valley_cottage', 452, 748, 333],
    ['bldg_corn_press', 1265, 742, 389],
    ['valley_berry', 301, 812, 212],
    ['cosmos_hall1', 842, 743, 630],
    ['valley_berry', 573, 789, 167, true],
    ['valley_caps', 230, 868, 132],
    ['bldg_flower_patch', 1130, 813, 147],
    ['valley_berry', 1430, 905, 380],
    ['valley_caps', 1355, 985, 215, true],
    ['valley_berry', 179, 1164, 228, true],
    ['bldg_flower_patch', 251, 1148, 188],
    ['valley_berry', 1279, 1301, 360],
    ['bldg_flower_patch', 1104, 1270, 220],
    ['valley_berry', 1490, 1267, 413, true, 2],
    ['valley_caps', 128, 1220, 136, false, 1.5],
  ])
    await prop(...a);
  let flowers = '';
  for (let i = 0; i < 35; i++) {
    const x = rand() * w,
      y = 710 + rand() * 490;
    if (y < Math.max(795, 1140 - x * 0.88) || x < 235 || x > 1300 || (x > 445 && x < 1080)) continue;
    flowers += `<g transform="translate(${x} ${y}) scale(${0.6 + rand()})"><ellipse fill="#526c15" opacity=".4" rx="17" ry="5" cy="9"/>${Array.from({ length: 6 }, (_, n) => '<ellipse ry="10" rx="7" cy="-9" transform="rotate(' + n * 60 + ')" fill="' + (i % 3 ? '#fffdea' : '#ff9776') + '"/>').join('')}<circle r="8" fill="#ffb422"/></g>`;
  }
  svg(flowers);
  await sharp({ create: { width: w, height: h, channels: 4, background: '#0000' } })
    .composite(layers)
    .webp({ quality: 88 })
    .toFile(out + 'village.webp');
  await sharp(out + 'village.webp')
    .resize(800)
    .png()
    .toFile(A + '/scene.png');
  await sharp(out + 'village.webp')
    .resize(920)
    .webp({ quality: 85 })
    .toFile(out + 'village-sm.webp');
  for (const [f, s] of [
    ['valley_oak', 420],
    ['valley_cherry', 420],
    ['valley_berry', 345],
    ['valley_caps', 228],
    ['bldg_flower_patch', 235],
  ])
    await sharp(src + f + '.png')
      .resize(s)
      .webp({ quality: 86 })
      .toFile(out + f + '.webp');
}
render();
