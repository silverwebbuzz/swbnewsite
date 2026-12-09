"""Split the media manifest (by local file, never deleting a file any kept page uses) into 'used by kept content' vs 'unused', from output/content-plan.json.
Writes output/media/usage.json. Does not delete anything."""
import json, glob, urllib.parse, collections, os
plan = {r['url']: r['decision'] for r in json.load(open('output/content-plan.json'))}
keep_url = {u for u, d in plan.items() if d.startswith('keep') or d == 'remove-410 (keep data)'}
M = json.load(open('output/media/manifest.json'))['items']
lib = json.load(open('output/wp-rest/media.json'))
by_id = {m['id']: m for m in lib}
orig_of = {}
for m in lib:
    for s in (m.get('media_details') or {}).get('sizes', {}).values():
        orig_of[s['source_url']] = m['source_url']
used, why = set(), collections.defaultdict(set)
def mark(u, reason):
    if not u: return
    u = urllib.parse.urljoin('https://www.silverwebbuzz.com/', u)
    used.add(u); why[u].add(reason)
    if u in orig_of: used.add(orig_of[u]); why[orig_of[u]].add('original of ' + reason)
for f in glob.glob('output/pages/*.json'):
    p = json.load(open(f))
    if p['url'] not in keep_url: continue
    for i in p.get('images') or []:
        mark(i['src'], 'page'); mark(i.get('largestSrcset'), 'page')
    for k in ('og:image', 'og:image:secure_url'):
        for v in [].concat if False else ([p.get('openGraph', {}).get(k)] if isinstance(p.get('openGraph', {}).get(k), str) else (p.get('openGraph', {}).get(k) or [])):
            mark(v, 'og')
    mark((p.get('twitter') or {}).get('twitter:image'), 'og')
    for l in (p.get('links') or {}).get('internal', []):
        if l.get('isFile'): mark(l['href'], 'linked file')
# Featured images of kept REST items (incl. portfolio cards).
for t in ('pages', 'case_study', 'qa', 'portfolio-new'):
    for it in json.load(open(f'output/wp-rest/{t}.json')):
        link = urllib.parse.urlunsplit(('https', 'www.silverwebbuzz.com', urllib.parse.urlsplit(it['link']).path, '', ''))
        if link in keep_url and it.get('featured_media') in by_id:
            mark(by_id[it['featured_media']]['source_url'], 'featured')
g = json.load(open('output/global/globals.json'))
for k in ('header', 'footer'):
    mark((g.get('logo') or {}).get(k, {}).get('src') if (g.get('logo') or {}).get(k) else None, 'logo')
for fv in g.get('favicons') or []: mark(fv['href'], 'favicon')
items_used = [m for m in M if m['url'] in used and m.get('ok')]
# Compare by local file: several URLs (www / non-www, encoded variants) can share one file.
used_files = {m['localPath'] for m in items_used}
items_unused = [m for m in M if m['url'] not in used and m.get('ok') and m['localPath'] not in used_files]
mb = lambda xs: round(sum(x.get('bytes') or 0 for x in xs) / 1e6)
out = {'used': [{'url': m['url'], 'localPath': m['localPath'], 'why': sorted(why[m['url']])} for m in items_used],
       'unused': [{'url': m['url'], 'localPath': m['localPath'], 'sources': m['sources'][:3]} for m in items_unused]}
json.dump(out, open('output/media/usage.json', 'w'), indent=1)
print(f'used by kept content: {len(items_used)} files, {mb(items_used)} MB')
print(f'unused: {len(items_unused)} files, {mb(items_unused)} MB')
print('unused by origin:', collections.Counter('backup-only' if 'backup:wp-uploads' in m['sources'] else ('library' if 'library' in m['sources'] else 'page-only') for m in items_unused))
