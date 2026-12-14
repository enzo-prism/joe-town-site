"""Refresh the static atlas from a Joe Town checkout without shipping a second API."""
import json
import re
import sys
from html import escape
from pathlib import Path

game = Path(sys.argv[1])
swift = (game / 'Sources/GameCore/Village/Starflight.swift').read_text()
guide = (game / 'docs/STARFLIGHT_24_0.md').read_text()
rows = {int(parts[0]): parts for line in guide.splitlines() if re.match(r'^\| 1[1-9] |^\| 20 ',line)
        for parts in [[x.strip() for x in line.strip('|').split('|')]]}
positions = [(10,35),(30,19),(50,39),(70,24),(90,37),(90,72),(70,84),(50,69),(30,82),(10,67)]
planets, worlds, stages = [], [], []
for block in swift.split('StarAge(id: ')[1:]:
    level = int(block.split(',')[0])
    def field(name):
        return escape(re.search(rf'{name}: "([^"]+)"', block)[1])
    name, clan, boss = field('name'), field('clan'), field('boss')
    stage_list = json.loads(re.search(r'stages: (\[.*?\])', block)[1])
    color = '#' + re.search(r'tint: 0x([0-9A-F]+)',block)[1]
    _, scope, era, landmark, effect, spell = rows[level]
    assert name == era and len(stage_list) == 6
    x,y=positions[level-11]
    planets.append(f'''<a class="world" aria-label="{level} · {name}" href="#hall-{level}" style="--x:{x}%;--y:{y}%;--tint:{color}">
 <i aria-hidden="true"></i><span data-hall="{level}">{level} · {name}</span>
</a>''')
    worlds.append(f'''<article class="world-card" id="hall-{level}" style="--tint:{color}">
 <div class="world-title">
  <div><small>Hall {level} / Stages {scope}</small><h2>{name}</h2></div>
  <img class="route-art" loading="lazy" width="490" height="490" src="images/candy/hall{level}.webp" alt="">
 </div>
 <p>{field("log")}</p>
 <dl>
  <div><dt>Landmark</dt><dd>{landmark}</dd></div>
  <div><dt>Per rank</dt><dd>{effect}</dd></div>
  <div><dt>Raid spell</dt><dd>{spell}</dd></div>
  <div><dt>Clan</dt><dd>{clan}</dd></div>
  <div><dt>Boss</dt><dd>{boss}</dd></div>
 </dl>
 <a href="/?hall={level}#starflight" class="btn primary">Fly this route →</a>
</article>''')
    entries = ''.join(f'<li><a href="#hall-{level}"><span>{(level-1)*6+i}</span>{escape(stage)}</a></li>' for i,stage in enumerate(stage_list,1))
    stages.append(f'<article><h3>{name}</h3><p>{clan} · {boss}</p><ul>{entries}</ul></article>')
assert len(worlds) == 10
page = Path('atlas.html')
html = page.read_text()
for key, items in [('planets',planets),('worlds',worlds),('stages',stages)]:
    begin,end = f'<!--{key}-->',f'<!--/{key}-->'
    start=html.index(begin)+len(begin)
    stop=html.index(end)+len(end) if end in html else start
    html = html[:start]+'\n'+'\n'.join(items)+'\n'+end+html[stop:]
page.write_text(html)
