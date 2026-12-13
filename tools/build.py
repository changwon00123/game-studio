#!/usr/bin/env python3
"""games/*.html metadata -> games.json. --publish builds only public assets."""
from pathlib import Path
from html.parser import HTMLParser
import argparse, json, re, shutil
ROOT=Path(__file__).resolve().parents[1]
class Meta(HTMLParser):
    def __init__(self): super().__init__(); self.meta={}; self.scripts=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta' and a.get('name','').startswith('game-'): self.meta[a['name'][5:]]=a.get('content','')
        if tag=='script': self.scripts.append(a.get('src',''))
def build():
    games=[]; ids=set()
    for path in sorted((ROOT/'games').glob('*.html')):
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]*\.html',path.name): raise SystemExit(f'{path.name}: use lowercase letters, numbers and hyphens')
        parser=Meta();parser.feed(path.read_text(encoding='utf-8'));m=parser.meta
        for key in ('id','title','description','icon'):
            if not m.get(key): raise SystemExit(f'{path.name}: missing game-{key}')
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}',m['id']) or m['id'] in ids: raise SystemExit(f'{path.name}: invalid/duplicate game-id')
        required=['../core/config.js','../core/arcade.js','../core/game-sdk.js']
        if any(s not in parser.scripts for s in required) or [parser.scripts.index(s) for s in required]!=sorted(parser.scripts.index(s) for s in required): raise SystemExit(f'{path.name}: missing/wrong order SDK scripts')
        ids.add(m['id']);games.append(dict(id=m['id'],title=m['title'],description=m['description'],icon=m['icon'],path='games/'+path.name,order=int(m.get('order','100'))))
    games.sort(key=lambda g:(g['order'],g['id']))
    (ROOT/'games.json').write_text(json.dumps(games,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return games
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--publish',action='store_true');args=ap.parse_args();games=build();print(f'{len(games)} games registered')
    if args.publish:
        dest=ROOT/'_site';shutil.rmtree(dest,ignore_errors=True);dest.mkdir()
        for file in ['index.html','games.json']:shutil.copy2(ROOT/file,dest/file)
        for folder in ['core','games']:shutil.copytree(ROOT/folder,dest/folder)
        (dest/'.nojekyll').touch()
