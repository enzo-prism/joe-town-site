// Pass the 31.2 game checkout as the first argument.
const sharp = require('sharp');
const { join } = require('node:path');
const sprites = join(process.argv[2], 'Sources/GameRenderer/Resources/VillageSprites');
for (const name of ['sailChick', 'tideMedic', 'novaRam', 'riftRunner', 'quasarHen']) {
  sharp(join(sprites, 'cosmos_' + name + '.png'))
    .webp({ lossless: true })
    .toFile('images/orbit/' + name + '.webp');
}
