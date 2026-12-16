// node scripts/footage/fleet/assets.cjs GAME CAPTURES SCRATCH PANORAMA
const sharp = require('sharp'),
  fs = require('node:fs');
const [game, source, temp, hero] = process.argv.slice(2),
  out = 'images/fleet/',
  sprites = game + '/Sources/GameRenderer/Resources/VillageSprites/';
async function write(src, name, w, q = 86, rotate = 0) {
  const f = name.includes('/') ? name : out + name;
  const info = await sharp(src)
    .rotate(rotate)
    .resize({ width: w, withoutEnlargement: true })
    .webp({ quality: q })
    .toFile(f + '.webp');
  if (!name.includes('/')) console.log(name, info.width, info.height);
}
(async () => {
  await write(hero, 'admiral', 1760, 88);
  await write(
    await sharp(hero).extract({ left: 887, top: 0, width: 887, height: 887 }).png().toBuffer(),
    'admiral-square',
    870,
    86,
  );
  await write(
    await sharp(sprites + 'atlas_1.png')
      .extract({ left: 1280, top: 0, width: 256, height: 256 })
      .png()
      .toBuffer(),
    'fox-king',
    180,
  );
  for (let i = 1; i <= 25; i++) await write(sprites + 'atlas_' + i + '.png', 'fleet' + i, 1536, 89);
  for (const name of ['gold', 'corn', 'relic'])
    await write(sprites + 'icon_currency_' + name + '.png', name, 96);
  for (const name of ['before', 'after', 'evening', 'orbit', 'noel_sleigh', 'noel_post'])
    await write(source + '/Christmas Express/Art/' + name + '.png', name, 1440);
  for (const i of [5, 6, 7, 11, 12])
    await write(
      source + '/Sky Fleet/Encounter Atlas/Art/screen' + i + '.png',
      'capture' + i,
      1550,
      86,
      i < 11 ? 270 : 0,
    );
  for (let i = 0; i <= 1; i++) await write(source + '/Village Land/' + i + '.png', 'land' + i, 1340, 85, 270);
  await write(source + '/Lucky Coop - Golden Eggs.png', 'eggs', 1080);
  await write(source + '/Village Land/t20.png', 'estate', 1380);
  for (let n = 11; n <= 20; n++)
    await sharp(sprites + 'cosmos_hall' + n + '.png')
      .resize(490, 490, { fit: 'contain', background: '#0000' })
      .webp({ quality: 89 })
      .toFile('images/candy/hall' + n + '.webp');
  for (const name of ['laurel', 'autumn'])
    await write(sprites + 'wardrobe_backdrop_' + name + '.png', 'images/candy/' + name, 800);
  const looks = [
    ...fs
      .readFileSync(game + '/Sources/GameRenderer/Village/TailorShelf.swift', 'utf8')
      .matchAll(/\.init\(name: "(.+?)", look: \.init\((.*)\)\),?/g),
  ].map(([, name, setup]) => ({
    name,
    stage: (setup.match(/backdrop: \.backdrop(\w+)/)?.[1] || 'meadow').toLowerCase(),
  }));
  if (looks.length !== 42 || looks[24].name !== 'Apple Picking') throw Error('Check game wardrobe order');
  global.window = {};
  require('../../../js/catalog.js');
  window.catalog.looks = looks.slice(24).concat(looks.slice(0, 24));
  fs.writeFileSync(
    'js/catalog.js',
    '// Joe Town 33.0. See scripts/footage/fleet/assets.cjs for the Tailor and candy/export.cjs for Starflight.\nwindow.catalog = ' +
      JSON.stringify(window.catalog, null, 2) +
      ';\n',
  );
  for (let i = 0; i < 42; i++) {
    const idx = (i + 18) % 42,
      dir = temp + '/rig/',
      dest = 'images/candy/';
    await write(dir + 'look' + i + '.png', dest + 'look' + idx, 820, 90);
    await write(dir + 'look' + i + '.png', dest + 'thumb' + idx, 145, 84);
    const cells = [],
      n = 360;
    for (let a = 0; a < 24; a++)
      cells.push({
        input: await sharp(dir + 'turn' + i + '-' + a + '.png')
          .resize(n)
          .png()
          .toBuffer(),
        left: (a % 6) * n,
        top: Math.floor(a / 6) * n,
      });
    await sharp({ create: { width: n * 6, height: n * 4, channels: 4, background: '#0000' } })
      .composite(cells)
      .webp({ quality: 84 })
      .toFile(dest + 'turn' + idx + '.webp');
  }
})();
