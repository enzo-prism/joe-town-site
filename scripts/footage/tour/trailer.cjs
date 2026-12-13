// A 40-second gameplay edit. Always run from the repository root after encode.sh.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const dir = process.env.CAP;
const shots = [
  ['tour/orchard', 0.4, 4, 'Build a village for chickens'],
  ['sunrise/picnic', 0.7, 3, 'Sweep up the harvest'],
  ['tour/stroll', 2, 3, 'Find your favorite Joe'],
  ['candy/tailor', 2, 3.5, 'Choose from 18 looks'],
  ['sunrise/picnic', 7.4, 3.5, 'Make friends over a picnic'],
  ['tour/street', 3, 3, 'Bring the streetcars to town'],
  ['tour/squad', 0.9, 5, 'Lead your flock on a raid'],
  ['tour/launch', 0.6, 3.5, 'Take off for orbit'],
  ['sunrise/starflight', 7.8, 4.5, 'Plot a course through the stars'],
  ['tour/world', 1.4, 4, 'Raise the World Egg'],
  ['candy/share', 0, 3, ''],
];
async function build() {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const flags = [],
    filters = [];
  await p.route(/google/, (r) => r.abort());
  await p.goto(pathToFileURL(process.cwd() + '/index.html').href);
  await p.setContent(`<style>
 @font-face{font-family:Fredoka;src:url('${pathToFileURL(process.cwd() + '/fonts/fredoka.woff2')}');font-weight:300 700}
 body{margin:0;text-align:center;font:650 47px Fredoka;color:#172353;letter-spacing:-1px}
 b{position:absolute;bottom:40px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:9px 34px 14px;background:#fffbee;border:5px solid;border-radius:30px;box-shadow:inset 0 -7px #ffda73,0 6px #172353,0 13px 16px #17235345}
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
      : 'scale=1280:-2,pad=1280:720:0:(oh-ih)/2:color=0x192450';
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
      '27',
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
