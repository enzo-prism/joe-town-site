const font = require('opentype.js').loadSync(
  require.resolve('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'),
);
const letters = [
  ['J', 161, 153, 202, -10],
  ['O', 273, 130, 215, -2],
  ['E', 395, 135, 190, 9],
  ['T', 92, 294, 177, -10],
  ['O', 201, 285, 182, -4],
  ['W', 333, 277, 177, 2],
  ['N', 469, 272, 176, 9],
];
let ids = letters
  .map(([s, x, y, z, a], i) => {
    let p = font.getPath(s, 0, 0, z),
      b = p.getBoundingBox();
    return (
      '<path id="l' +
      i +
      '" transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      a +
      ') translate(' +
      -(b.x1 + b.x2) / 2 +
      ' 0)" d="' +
      p.toPathData(1) +
      '"/>'
    );
  })
  .join('');
let use = (f, s, w, y) =>
  letters
    .map(
      (_, i) =>
        '<use xlink:href="#l' +
        i +
        '" y="' +
        y +
        '" fill="' +
        f(i) +
        '" stroke="' +
        s +
        '" stroke-width="' +
        w +
        '" stroke-linejoin="round"/>',
    )
    .join('');
let all = (c, w, y = 0) => use(() => c, c, w, y);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 -62 560 424"><defs>
<linearGradient id="gold" x2="0%" y2="100%"><stop stop-color="#fff68f"/><stop offset=".23" stop-color="#ffdf47"/><stop offset="1" stop-color="#ffab18"/></linearGradient>
<linearGradient id="egg" x2="0%" y2="100%"><stop stop-color="white"/><stop offset=".56" stop-color="#fff9df"/><stop offset="1" stop-color="#ffe7ab"/></linearGradient>
<linearGradient id="red" x2="0%" y2="100%"><stop stop-color="#ff7863"/><stop offset="1" stop-color="#ed342d"/></linearGradient>${ids}</defs>
<g transform="rotate(-4 275 148) translate(0 17)">
<path d="M239 -1C213 -42 251 -65 267 -30C274 -88 329 -72 307 -25C354 -58 370 -3 306 10Z" fill="url(#red)" stroke="#632918" stroke-width="10" stroke-linejoin="round"/>
<path d="M285 -43Q288 -52 296 -51" fill="none" stroke="#ffaea2" stroke-width="8" stroke-linecap="round"/>
${all('#54271d', 31, 13)}${all('#54271d', 31, 2)}${all('#8b411e', 20, 7)}${all('#703319', 16)}${use((i) => (i < 3 ? '#edaf5b' : '#ed7212'), 'none', 0, 7)}${use((i) => (i < 3 ? 'url(#egg)' : 'url(#gold)'), 'none', 0, -1)}
</g></svg>`;
require('fs').writeFileSync('images/sunrise/wordmark.svg', svg);
require('sharp')(Buffer.from(svg))
  .resize(490)
  .png()
  .toFile(process.env.A + '/mark.png');
