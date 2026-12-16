const sharp = require('sharp');
const dir = process.argv[2] + '/Sunlit Village/';
(async () => {
  for (const key of [
    '1',
    '8',
    '9',
    '20',
    'old1',
    'old9',
    'summer2',
    'winter',
    'dock_build',
    'dock_army',
    'dock_flock',
    'dock_attack',
    'Tailor',
    'Chest',
    'Flight',
    'shop',
  ]) {
    const output = await sharp(dir + key + '.png')
      .rotate(['Tailor', 'Chest', 'Flight'].includes(key) ? 270 : 0)
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile('images/fleet/sun-' + key + '.webp');
    console.log(key, output.width, output.height, output.size);
  }
})();
