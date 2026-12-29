"""Build accessible project links. Run with Python 3.10 or newer."""
import html
import json
from pathlib import Path

root = Path(__file__).parent
catalog = json.loads((root / 'projects.json').read_text(encoding='utf-8'))
page = root / 'docs' / 'index.html'
before, rest = page.read_text(encoding='utf-8').split('<!-- cards -->')
_, after = rest.split('<!-- end -->')
cards = []
scope = {'trapdoor':'Rule lab', 'sightline':'Top view', 'foldnote':'Measurements', 'lastlight':'Saved schedules',
         'afterlight':'Replay', 'flightflow':'Simulation', 'pierline':'Simulation', 'blinkpress':'Tap mode',
         'interview-reader':'Sample guide', 'slide-notes-check':'Text mode', 'encore-seating':'Solver',
         'relay-role-coverage':'Solver', 'unit-audit':'Replay'}
for slug, title, group, desc, *remote in catalog:
    link = 'https://pmn123.github.io/' + remote[0] if remote else f'./{slug}/'
    title, group, desc = map(html.escape, (title, group, desc))
    lazy = ' loading="lazy"' if len(cards) >= 6 else ''
    cards.append(f'''<article data-category="{group}" id="{slug}">
 <a class="launch" href="{link}" aria-label="Open {title}">
  <div class="image"><img src="previews/{slug}.jpg" width="755" height="472" alt=""{lazy}></div>
  <div class="copy"><div class="title"><h2>{title}</h2><span aria-hidden="true">↗</span></div><p>{desc}</p></div>
 </a>
 <div class="meta"><span>{group}{' · ' + scope[slug] if slug in scope else ''}</span><a href="https://github.com/PMN123/{slug}" aria-label="{title} source on GitHub">Source ↗</a></div>
</article>''')
assert len({row[0] for row in catalog}) == len(cards)
page.write_text(before + '<!-- cards -->\n' + '\n'.join(cards) + '\n<!-- end -->' + after, encoding='utf-8')
