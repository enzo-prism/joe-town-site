// node scripts/footage/islands/media.cjs <capture directory> [campaign art PNG] [game root]
const sharp = require('sharp');
const { join } = require('node:path');
const [folder, art, game] = process.argv.slice(2);
const out = 'images/islands/';
async function exportImages() {
  for (const [file, name, width] of [
    ['Island Cards/Morning invitation', 'morning', 720],
    ['Island Cards/Sunset invitation', 'sunset', 720],
    ['Island Cards/Orbital invitation', 'orbital', 720],
    ['Island Cards/Messages - Invite a friend', 'messages', 1200],
    ['Island Cards/Open invitation - iPhone', 'open', 1572],
    ['Island Cards/Visit and send a postcard - iPhone', 'return', 1572],
    ['Joe Town - Friends', 'directory', 1470],
    ['Joe Town - Visit', 'creek', 1680],
    ['Joe Town - Orbital Visit', 'maple', 1680],
  ]) {
    const info = await sharp(join(folder, file + '.png'))
      .resize(width)
      .webp({ quality: 87 })
      .toFile(out + name + '.webp');
    console.log(name, info.width, info.height, info.size);
  }
  if (game) {
    const info = await sharp(join(game, 'Sources/GameRenderer/Resources/VillageSprites/isle_satellite.png'))
      .resize(144)
      .webp({ quality: 90 })
      .toFile(out + 'satellite.webp');
    console.log('satellite', info.width, info.height);
  }
  if (!art) return;
  const src = sharp(art);
  const { width, height } = await src.metadata();
  await src
    .clone()
    .resize(1760, 880)
    .webp({ quality: 87 })
    .toFile(out + 'pilot.webp');
  await src
    .clone()
    .extract({ left: width - height, top: 0, width: height, height })
    .resize(870)
    .webp({ quality: 83 })
    .toFile(out + 'pilot-square.webp');
}
exportImages();
