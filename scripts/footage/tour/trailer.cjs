// A 40-second gameplay edit. Always run from the repository root after encode.sh.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const dir = process.env.CAP;
const shots = [
  ['tour/orchard', 0.4, 3, 'Build a village for chickens'],
  ['sunrise/picnic', 0.7, 2.5, 'Sweep up the harvest'],
  ['orbit/island', 2, 3, 'Survey the whole island'],
  ['fleet/express', 2.7, 3.5, 'Catch the Christmas Express'],
  ['fleet/carol', 0.8, 3, 'Choose from 42 looks'],
  ['fleet/flutter', 5.3, 2, 'Watch Joe flutter'],
  ['tour/street', 3, 2, 'Build a city'],
  ['fleet/fox', 0.35, 2.5, 'Pick a floating fort'],
  ['fleet/fox', 10, 3.5, 'Challenge the Fox King'],
  ['fleet/wars', 7.55, 2.5, 'Join the Flock Wars'],
  ['tour/launch', 0.6, 3, 'Take off for orbit'],
  ['sunrise/starflight', 7.8, 3.5, 'Chart a route through the stars'],
  ['tour/world', 1.4, 3, 'Raise the World Egg'],
  ['fleet/share', 0, 3, ''],
];
async function build() {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const flags = [],
    filters = [];
  await p.route(/google/, (r) => r.abort());
  await p.goto(pathToFileURL(process.cwd() + '/index.html').href);
  await p.setContent(`<style>
 @font-face{font-family:Barlow;src:url('${pathToFileURL(process.cwd() + '/fonts/condensed.woff2')}');font-weight:700}
 body{margin:0;text-align:center;font:700 44px Barlow;color:white;letter-spacing:1px;text-transform:uppercase}
 b{position:absolute;bottom:38px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:10px 28px 14px;background:#080d14ed;border-left:8px solid #ff702c;clip-path:polygon(0 0,100% 0,100% 83%,97% 100%,0 100%)}
 </style><b>Joe Town</b>`);
  await p.evaluate(() => document.fonts.ready);
  let parts = '';
  for (const [i, [src, start, duration, title]] of shots.entries()) {
    const last = !title;
    if (!last) {
      await p.locator('b').evaluate((el, t) => (el.textContent = t), title);
      await p.screenshot({ path: dir + '/' + i + '.png', omitBackground: true });
    }
    flags.push(
      ...(last ? ['-loop', '1', '-framerate', '24'] : ['-ss', String(start)]),
      '-t',
      String(duration),
      '-i',
      'images/' + src + (last ? '.jpg' : '.mp4'),
    );
    const input = 2 * i;
    const fit = last
      ? 'scale=1372:720,crop=1280:720'
      : 'scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x080c10';
    filters.push(`[${input}:v]fps=24,${fit},setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`);
    if (!last) {
      flags.push('-i', dir + '/' + i + '.png');
      filters.push(
        `[v${i}][${input + 1}:v]overlay=y='max(0,130-800*t)':enable='lt(t,${duration - 0.12})'[t${i}]`,
      );
    }
    parts += last ? '[v' + i + ']' : '[t' + i + ']';
  }
  await b.close();
  filters.push(parts + 'concat=n=' + shots.length + ':v=1:a=0[out]');
  flags.push('-i', 'audio/village-peace-excerpt.m4a');
  filters.push(
    '[' +
      (shots.length * 2 - 1) +
      ':a]atrim=duration=40,afade=in:d=0.3,afade=out:st=38:d=2,volume=0.65[music]',
  );
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      ...flags,
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[out]',
      '-map',
      '[music]',
      '-c:v',
      'libx264',
      '-threads',
      '5',
      '-preset',
      'slow',
      '-crf',
      '28',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      '-t',
      '40',
      'images/tour/gameplay.mp4',
    ],
    { stdio: 'inherit' },
  );
}
build().catch((e) => {
  console.error(e.message.slice(0, 400));
  process.exit(1);
});
