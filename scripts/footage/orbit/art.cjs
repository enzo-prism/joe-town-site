// Source PNGs are the three selected campaign illustrations, in scene order.
const sharp = require('sharp');
const paths = process.argv.slice(2);
const out = 'images/orbit/';
async function build() {
  if (paths.length !== 3) throw new Error('Pass commander, settlement and launch PNGs');
  for (const [i, name] of ['commander', 'settlement', 'launch'].entries()) {
    const source = sharp(paths[i]);
    const { width, height } = await source.metadata();
    await source
      .clone()
      .webp({ quality: 89 })
      .toFile(out + name + '.webp');
    // Keep the subject on a portrait screen, without fetching the desktop panorama.
    await source
      .clone()
      .extract({ left: width - height, top: 0, width: height, height })
      .webp({ quality: 84 })
      .toFile(out + name + '-square.webp');
  }
}
build();
