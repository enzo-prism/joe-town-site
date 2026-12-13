const sharp = require('sharp'),
  fs = require('node:fs');
const { G, T, U } = process.env;
const out = 'images/candy/',
  sprites = G + '/Sources/GameRenderer/Resources/VillageSprites/',
  rig = T + '/rig/';
async function write(src, name, width, q = 88) {
  await sharp(src)
    .rotate(['village', 'fitting'].includes(name) ? 270 : 0)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: q })
    .toFile(out + name + '.webp');
}
async function frames(name, n, dest = name) {
  const cells = [];
  for (let i = 0; i < 24; i++)
    cells.push({
      input: await sharp(rig + name + '-' + i + '.png')
        .resize(n)
        .png()
        .toBuffer(),
      left: (i % 6) * n,
      top: Math.floor(i / 6) * n,
    });
  await sharp({ create: { width: n * 6, height: n * 4, channels: 4, background: '#0000' } })
    .composite(cells)
    .webp({ quality: 84 })
    .toFile(out + dest + '.webp');
}
(async () => {
  await frames('hello1', 228, 'hello1-phone');
  if (process.argv.includes('--phone')) return frames('hello1', 372);
  for (let i = 0; i < 3; i++) {
    await write(rig + 'lead' + i + '.png', 'lead' + i, i === 1 ? 820 : 580, 94);
    await frames('hello' + i, i === 1 ? 372 : 320);
  }
  await sharp(rig + 'lead3.png')
    .extract({ left: 40, top: 72, width: 680, height: 680 })
    .resize(140)
    .webp({ quality: 93 })
    .toFile(out + 'badge.webp');
  await write(U + '/Candy Village - iPhone.png', 'village', 1566);
  await write(U + '/Tailor - iPhone.png', 'fitting', 1566);
  for (let i = 11; i <= 20; i++)
    await sharp(sprites + 'cosmos_hall' + i + '.png')
      .resize(490, 490, { fit: 'contain', background: '#0000' })
      .webp({ quality: 89 })
      .toFile(out + 'hall' + i + '.webp');
  for (const key of ['barn', 'meadow', 'night', 'ocean', 'velvet', 'sunset'])
    await write(sprites + 'wardrobe_backdrop_' + key + '.png', key, 800);
  for (const name of ['district_shuttle', 'result_star_gold', 'cosmos_hall1'])
    await write(sprites + name + '.png', name, 520);
  for (let i = 0; i < 18; i++) {
    await write(rig + 'look' + i + '.png', 'look' + i, 820, 90);
    await write(rig + 'look' + i + '.png', 'thumb' + i, 145, 84);
    await frames('turn' + i, 360);
  }
  const ages = [
    ...fs
      .readFileSync(G + '/Sources/GameCore/Village/Starflight.swift', 'utf8')
      .matchAll(/StarAge\(id: (\d+), name: "(.+?)",.*?log: "(.+?)",\s+board: "(.+?)",.*?fuel: (\d+)\)/gs),
  ].map(([, level, name, story, map, fuel]) => ({ level: +level, name, story, map, fuel: +fuel }));
  const looks = [
    ...fs
      .readFileSync(G + '/Sources/GameRenderer/Village/TailorShelf.swift', 'utf8')
      .matchAll(/\.init\(name: "(.+?)", look: \.init\((.*)\)\),?/g),
  ].map(([, name, setup]) => ({
    name,
    stage: (setup.match(/backdrop: \.backdrop(\w+)/)?.[1] || 'meadow').toLowerCase(),
  }));
  if (ages.length !== 10 || looks.length !== 18) throw Error([ages.length, looks.length]);
  fs.writeFileSync(
    'js/catalog.js',
    '// From Joe Town 31.0, TailorShelf and Starflight. See scripts/footage/candy/export.cjs.\nwindow.catalog = ' +
      JSON.stringify({ looks, ages }, null, 2) +
      ';\n',
  );
})();
