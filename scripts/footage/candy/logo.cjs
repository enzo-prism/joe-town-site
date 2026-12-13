const font = require('opentype.js').loadSync(
  require.resolve('@fontsource/titan-one/files/titan-one-latin-400-normal.woff'),
);
const glyphs = [
  ['J', 95, 170, 133, 182, -10],
  ['O', 252, 139, 166, 184, -4],
  ['E', 408, 124, 130, 177, -1],
  ['T', 606, 119, 151, 183, 0],
  ['O', 761, 126, 163, 178, 4],
  ['W', 953, 146, 212, 177, 6],
  ['N', 1148, 172, 159, 177, 10],
];
let paths = glyphs.map(([s, x, y, w, h, a], i) => {
  const p = font.getPath(s, 0, 0, 200),
    b = p.getBoundingBox();
  return `<path id="g${i}" transform="translate(${x} ${y}) rotate(${a}) scale(${w / (b.x2 - b.x1)} ${h / (b.y2 - b.y1)}) translate(${-(b.x1 + b.x2) / 2} ${-(b.y1 + b.y2) / 2})" d="${p.toPathData(2)}"/>`;
});
const gradient = (id, a, b, c) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
function layer(y, colors, w = 0) {
  return (
    `<g transform="translate(0 ${y})" stroke-width="${w}" stroke-linejoin="round">` +
    paths
      .map((_, i) => {
        const color = colors[+(i > 2)];
        return `<use xlink:href="#g${i}" fill="${color}" stroke="${w ? color : 'none'}"/>`;
      })
      .join('') +
    '</g>'
  );
}
const navy = ['#192450', '#192450'];
const xml = `<svg viewBox="0 0 1270 327" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1270" height="327"><defs>${paths.join('')}${gradient('cream', '#ffffff', '#fffcf0', '#ffe6b6')}${gradient('gold', '#fff66f', '#ffda30', '#ffab13')}</defs>
${layer(27, navy, 30)}${layer(12, navy, 32)}${layer(0, navy, 29)}
${layer(16, ['#9786ae', '#ca4521'], 3)}${layer(9, ['#ffbf77', '#f96914'], 3)}
${layer(-3, ['#ffffff', '#fff7bd'], 4)}${layer(1, ['url(#cream)', 'url(#gold)'])}
<g transform="translate(237 38) rotate(-6)" stroke="#192450" stroke-width="11" stroke-linejoin="round"><path d="M-30 13Q-58 -40 -22 -33L-10 -25Q-2 -71 19 -29L19 -17Q73 -46 36 13Q-4 26 -30 13Z" fill="#f53236"/><path d="M-32 -17l4 11m32 -23v13m34 14l-3 4" stroke="#ff9785" stroke-width="8" stroke-linecap="round"/></g></svg>`;
require('fs').writeFileSync('images/candy/logo.svg', xml);
