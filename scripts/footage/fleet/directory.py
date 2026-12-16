"""Render a readable directory from the Swift export. Run at repository root."""
from html import escape
from pathlib import Path
import json

data = json.loads(Path('js/campaign.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
result = []
for ch in data:
    title, clan, boss = (escape(ch[k]) for k in ('title','clan','boss'))
    links = ''.join(f'<li id="stage-{v["id"]}"><a href="#stage-{v["id"]}"><span>{v["id"]}</span>{escape(v["name"])}</a></li>' for v in ch['forts'])
    result.append(f'<article><h3>{title}</h3><p>{clan} · {boss}</p><ul>{links}</ul></article>')
path = Path('fleet.html')
text = path.read_text()
path.write_text(text.split('<!--stages-->')[0]+'<!--stages-->\n'+'\n'.join(result)+'\n<!--/stages-->'+text.split('<!--/stages-->')[1])
