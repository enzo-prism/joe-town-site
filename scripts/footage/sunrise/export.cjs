const sharp = require('sharp'),
  { A, G, W } = process.env;
const out = W + '/images/sunrise/',
  src = G + '/Sources/GameRenderer/Resources/VillageSprites/';
async function web(path, file, size, quality = 88) {
  return sharp(path)
    .resize({ width: size, withoutEnlargement: true })
    .webp({ quality })
    .toFile(out + file + '.webp');
}
(async () => {
  for (let i = 0; i < 6; i++) {
    await web(A + '/rig/front' + i + '.png', 'friend' + i, 540);
    for (const [pose, file] of [
      ['turn', 'spin'],
      ['treat', 'treat'],
    ]) {
      const frames = [];
      for (let j = 0; j < 24; j++)
        frames.push({
          input: await sharp(A + '/rig/' + pose + i + '-' + j + '.png')
            .resize(352)
            .png()
            .toBuffer(),
          left: (j % 6) * 352,
          top: Math.floor(j / 6) * 352,
        });
      await sharp({ create: { width: 2112, height: 1408, channels: 4, background: '#0000' } })
        .composite(frames)
        .webp({ quality: 83 })
        .toFile(out + file + i + '.webp');
    }
  }
  await web(A + '/rig/wave0.png', 'joe', 560, 94);
  const frames = [];
  for (let j = 0; j < 24; j++)
    frames.push({
      input: await sharp(A + '/rig/wave' + j + '.png')
        .resize(456)
        .png()
        .toBuffer(),
      left: (j % 6) * 456,
      top: Math.floor(j / 6) * 456,
    });
  await sharp({ create: { width: 2736, height: 1824, channels: 4, background: '#0000' } })
    .composite(frames)
    .webp({ quality: 85 })
    .toFile(out + 'wave.webp');
  for (let i = 11; i <= 20; i++)
    await sharp(src + 'cosmos_hall' + i + '.png')
      .resize(520, 520, { fit: 'contain', background: '#0000' })
      .webp({ quality: 89 })
      .toFile(out + 'hall' + i + '.webp');
  for (let [i, n] of ['01-First-Hearth', '02-Halo-Gardens', '03-Starflight', '04-Meet-the-Flock'].entries())
    await web(G + '/../store24/outputs/Mac/Screenshots/' + n + '.png', 'mac' + i, 1440);
  for (let [i, n] of ['home', 'city', 'space', 'battle'].entries())
    await sharp(G + '/../joy/crack/' + n + '.png')
      .resize(1440, 900)
      .webp({ quality: 86 })
      .toFile(out + n + '.webp');
  for (let i of [4, 5]) await web(A + '/rig/joe' + i + '.png', 'chick' + i, 290);
  await sharp(src + 'prop_butterfly.png')
    .extract({ left: 0, top: 0, width: 96, height: 96 })
    .webp({ quality: 96 })
    .toFile(out + 'butterfly.webp');
})();
