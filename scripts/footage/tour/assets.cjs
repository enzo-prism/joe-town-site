// Extra art used in the four-map Lantern Roads demo and responsive movie shelf.
const sharp = require('sharp');
const dir = process.env.G + '/Sources/GameRenderer/Resources/';
(async () => {
  for (const name of ['joe', 'nests', 'peck', 'legends', 'watch', 'friends', 'raising', 'lucky']) {
    await sharp(process.env.CAP + '/' + name + '.png')
      .resize(726)
      .webp({ quality: 82 })
      .toFile('images/tour/' + name + '-small.webp');
  }
  if (process.argv.includes('--guide')) return;
  for (const [name, src, size] of [
    ['lamp', 'VillageSprites/prop_toy_lantern_post.png', 180],
    ['hills', 'lantern-valley.jpg', 650],
    ['tree', 'VillageSprites/detail_tree.png', 135],
    ['flowers', 'VillageSprites/detail_flowers.png', 140],
  ]) {
    await sharp(dir + src)
      .resize({ width: size })
      .webp({ quality: name === 'hills' ? 68 : 86 })
      .toFile('images/tour/' + name + '.webp');
  }
  for (const [name, frame] of [
    ['squad', '0110'],
    ['world', '0113'],
  ]) {
    await sharp(process.env.CAP + '/' + name + '/' + frame + '.jpg')
      .resize(480, 270)
      .webp({ quality: 82 })
      .toFile('images/tour/' + name + '.webp');
  }
})();
