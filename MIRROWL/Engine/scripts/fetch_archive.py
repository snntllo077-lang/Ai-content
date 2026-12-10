"""Find and fetch free archival media with its licence recorded.

    .venv/bin/python -I Engine/scripts/fetch_archive.py search met "marble bust roman"
    .venv/bin/python -I Engine/scripts/fetch_archive.py search aic "stock exchange"
    .venv/bin/python -I Engine/scripts/fetch_archive.py search commons "Wall Street 1929"
    .venv/bin/python -I Engine/scripts/fetch_archive.py search nasa "earth at night"
    .venv/bin/python -I Engine/scripts/fetch_archive.py search nasa-video "STS-61 spacewalk"   # footage (MP4)
    .venv/bin/python -I Engine/scripts/fetch_archive.py search loc "curb market brokers"
    .venv/bin/python -I Engine/scripts/fetch_archive.py get met 247173 Projects/<slug> [--as bust.jpg]
    .venv/bin/python -I Engine/scripts/fetch_archive.py restore Projects/<slug>   # re-download every file in CREDITS.json

`search` lists only items that are public domain / CC0 (Commons: also CC-BY / CC-BY-SA, flagged).
`get` downloads the full-resolution file into Projects/<slug>/assets/ and appends to assets/CREDITS.json:
  {file, source, id, title, creator, date, licence, url, credit}
The YouTube description's media credits are generated from CREDITS.json; CC-BY/SA items MUST be credited.
"""
import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

UA = 'MIRROWL-archive-fetcher/1.0 (documentary research; python-urllib)'
# Wikimedia only serves standard thumbnail widths to bots: 320, 800, 1024, 1280, 1920, 2560, 2880 (w.wiki/GHai)


def open_url(url, accept='*/*', timeout=60, tries=5):
    """GET with polite retries: honours Retry-After on 429/503, else backs off 5, 10, 20, 40 s."""
    for k in range(tries):
        req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept})
        try:
            return urllib.request.urlopen(req, timeout=timeout)
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or k == tries - 1:
                raise
            wait = int(e.headers.get('Retry-After') or 0) or 5 * 2 ** k
            host = urllib.parse.urlparse(url).netloc
            if wait > 120:
                raise SystemExit(f'{host} asks us to wait {wait}s (rate limit). Try again later or use another source (e.g. loc).')
            print(f'  {e.code} from {host}, retrying in {wait}s', file=sys.stderr)
            time.sleep(wait)


def get_json(url):
    with open_url(url, 'application/json', 40) as r:
        return json.load(r)


def download(url, dest: Path):
    with open_url(url, timeout=120) as r, open(dest, 'wb') as f:
        while chunk := r.read(1 << 16):
            f.write(chunk)


def strip_html(s):
    return re.sub(r'<[^>]+>', '', s or '').strip()


# ---------------- The Met (CC0 when isPublicDomain) ----------------
def met_search(q, n):
    # v1/search was retired 2026-10-01; v1.1 is paginated (offset/limit)
    ids = get_json(f'https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q={urllib.parse.quote(q)}&limit={n * 4}&offset=0').get('objectIDs') or []
    out = []
    for i in ids[: n * 4]:
        try:
            o = met_item(i)
        except urllib.error.HTTPError:  # withdrawn objects answer 404/410
            continue
        if o and o['licence'] == 'CC0':
            out.append(o)
        if len(out) >= n:
            break
    return out


def met_item(i):
    o = get_json(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{i}')
    if not o.get('primaryImage'):
        return None
    return {
        'source': 'met', 'id': str(i), 'title': o.get('title'), 'creator': o.get('artistDisplayName') or o.get('culture') or '',
        'date': o.get('objectDate'), 'licence': 'CC0' if o.get('isPublicDomain') else 'NOT PUBLIC DOMAIN',
        'url': o.get('objectURL'), 'image': o['primaryImage'],
        'credit': 'The Metropolitan Museum of Art (CC0)',
    }


# ---------------- Art Institute of Chicago (CC0 when is_public_domain) ----------------
def aic_search(q, n):
    f = 'id,title,artist_display,date_display,image_id,is_public_domain'
    d = get_json(f'https://api.artic.edu/api/v1/artworks/search?q={urllib.parse.quote(q)}&limit={n * 3}&fields={f}&query[term][is_public_domain]=true')
    out = []
    for o in d.get('data', []):
        if o.get('image_id') and o.get('is_public_domain'):
            out.append(aic_fmt(o))
        if len(out) >= n:
            break
    return out


def aic_item(i):
    f = 'id,title,artist_display,date_display,image_id,is_public_domain'
    return aic_fmt(get_json(f'https://api.artic.edu/api/v1/artworks/{i}?fields={f}')['data'])


def aic_fmt(o):
    return {
        'source': 'aic', 'id': str(o['id']), 'title': o.get('title'), 'creator': (o.get('artist_display') or '').split('\n')[0],
        'date': o.get('date_display'), 'licence': 'CC0' if o.get('is_public_domain') else 'NOT PUBLIC DOMAIN',
        'url': f"https://www.artic.edu/artworks/{o['id']}",
        'image': f"https://www.artic.edu/iiif/2/{o['image_id']}/full/1686,/0/default.jpg",
        'credit': 'Art Institute of Chicago (CC0)',
    }


# ---------------- Wikimedia Commons (licence per file) ----------------
OK_COMMONS = re.compile(r'^(public domain|pd|cc0|cc[- ]by(-sa)?[- ]?[0-9.]*)', re.I)


def commons_search(q, n):
    d = get_json('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6, 'gsrsearch': q, 'gsrlimit': n * 3,
        'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 2560,
    }))
    out = []
    for p in sorted((d.get('query', {}).get('pages') or {}).values(), key=lambda p: p.get('index', 0)):
        o = commons_fmt(p)
        if o and OK_COMMONS.match(o['licence']):
            out.append(o)
        if len(out) >= n:
            break
    return out


def commons_item(title):
    if not title.startswith('File:'):
        title = 'File:' + title
    d = get_json('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'titles': title, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 2560,
    }))
    return commons_fmt(next(iter(d['query']['pages'].values())))


def commons_fmt(p):
    ii = (p.get('imageinfo') or [None])[0]
    if not ii:
        return None
    m = ii.get('extmetadata', {})
    lic = strip_html(m.get('LicenseShortName', {}).get('value', 'unknown'))
    artist = strip_html(m.get('Artist', {}).get('value', ''))
    needs_credit = lic.lower().startswith('cc by') or lic.lower().startswith('cc-by')
    return {
        'source': 'commons', 'id': p['title'], 'title': strip_html(m.get('ObjectName', {}).get('value', '')) or p['title'],
        'creator': artist, 'date': strip_html(m.get('DateTimeOriginal', {}).get('value', '')), 'licence': lic,
        'url': ii.get('descriptionurl'), 'image': ii.get('thumburl') or ii.get('url'),
        'credit': f"{artist or 'Unknown'} / Wikimedia Commons ({lic})" + (' - CREDIT REQUIRED' if needs_credit else ''),
    }


# ---------------- NASA Image Library ----------------
def nasa_search(q, n):
    d = get_json(f'https://images-api.nasa.gov/search?media_type=image&q={urllib.parse.quote(q)}')
    out = []
    for it in d.get('collection', {}).get('items', [])[:n]:
        out.append(nasa_fmt(it['data'][0], it.get('links', [{}])[0].get('href')))
    return out


def nasa_item(nid):
    d = get_json(f'https://images-api.nasa.gov/search?nasa_id={urllib.parse.quote(nid)}')
    it = d['collection']['items'][0]
    assets = get_json(f'https://images-api.nasa.gov/asset/{urllib.parse.quote(nid)}')['collection']['items']
    big = next((a['href'] for a in assets if '~orig' in a['href']), None) or next((a['href'] for a in assets if '~large' in a['href']), assets[0]['href'])
    return nasa_fmt(it['data'][0], big)


def nasa_video_search(q, n):
    d = get_json(f'https://images-api.nasa.gov/search?media_type=video&q={urllib.parse.quote(q)}')
    return [nasa_fmt(it['data'][0], None) for it in d.get('collection', {}).get('items', [])[:n]]


def nasa_video_item(nid):
    """Archival NASA footage: the largest web MP4 (~large, else ~orig, ~medium)."""
    d = get_json(f'https://images-api.nasa.gov/search?nasa_id={urllib.parse.quote(nid)}')
    it = d['collection']['items'][0]
    assets = [a['href'] for a in get_json(f'https://images-api.nasa.gov/asset/{urllib.parse.quote(nid)}')['collection']['items']]
    mp4 = [h for h in assets if h.lower().endswith('.mp4')]
    pick = next((h for tag in ('~large', '~orig', '~medium') for h in mp4 if tag in h), mp4[0] if mp4 else None)
    return nasa_fmt(it['data'][0], pick)


def nasa_fmt(dd, href):
    return {
        'source': 'nasa', 'id': dd['nasa_id'], 'title': dd.get('title'), 'creator': dd.get('photographer') or dd.get('center') or 'NASA',
        'date': (dd.get('date_created') or '')[:10], 'licence': 'NASA media (generally not copyrighted; check description)',
        'url': f"https://images.nasa.gov/details/{dd['nasa_id']}", 'image': href, 'credit': 'NASA',
        # third-party material sometimes sits in NASA's library: the description names it
        'notes': re.sub(r'\s+', ' ', strip_html(dd.get('description') or ''))[:400],
    }


# ---------------- Library of Congress (rights per item) ----------------
LOC_OK = re.compile(r'no known restrictions|public domain|no known copyright', re.I)


def loc_get(url):
    # loc.gov answers 503 in bursts and sometimes returns {"status": 503} with HTTP 200
    for k in range(5):
        d = get_json(url)
        if d.get('status') in (None, 200):
            return d
        time.sleep(5 * 2 ** k)
    raise SystemExit('loc.gov unavailable, try again later')


def loc_search(q, n):
    d = loc_get(f'https://www.loc.gov/photos/?q={urllib.parse.quote(q)}&fo=json&c={n * 3}&fa=online-format:image')
    out = []
    for r in d.get('results', []):
        if str(r.get('access_restricted')).lower() == 'true':
            continue
        lccn = r.get('id', '').rstrip('/').split('/')[-1]
        # search results carry no rights field: `get` checks rights_advisory and refuses anything not cleared
        out.append({'source': 'loc', 'id': lccn, 'title': r.get('title'), 'creator': '', 'date': r.get('date'), 'licence': 'check@get', 'url': r.get('id'), 'image': None, 'credit': 'Library of Congress'})
        if len(out) >= n:
            break
    return out


def loc_date(created: str) -> str:
    """'[between ca. 1907 and 1920]' -> 'between ca. 1907 and 1920'; 'c[between 1908 and 1915]' -> 'c. between 1908 and 1915'; '1905.' -> '1905'."""
    c = created.strip()
    circa = c.startswith('c') and not c[:1].isdigit() and c[1:2] in '[0123456789'
    c = re.sub(r'^c(?=[\[\d])', '', c).strip('[]. ')
    c = c.replace('[', '').replace(']', '')
    return ('c. ' + c) if circa and c else c


def loc_item(lccn):
    d = loc_get(f'https://www.loc.gov/item/{urllib.parse.quote(lccn)}/?fo=json')
    it = d.get('item', {})
    rights = it.get('rights_advisory') or it.get('rights') or ''
    rights = ' '.join(rights) if isinstance(rights, list) else rights
    files = [f for grp in (d.get('resources') or [{}])[0].get('files', []) for f in grp]
    tif = [f for f in files if f.get('mimetype') == 'image/tiff']
    jpg = sorted([f for f in files if f.get('mimetype') == 'image/jpeg'], key=lambda f: f.get('width') or 0)
    image = (tif[0]['url'] if tif else (jpg[-1]['url'] if jpg else None))
    creators = it.get('contributor_names') or it.get('creators') or []
    # `date` is often a placeholder (the first year of a range, or a collection's start year, as
    # "1905-01-01" for every Harris & Ewing photo): the catalogue's own wording is the honest date
    cp = it.get('created_published') or []
    cp = (cp[0] if isinstance(cp, list) and cp else cp) or ''
    date = loc_date(cp) or it.get('date')
    return {
        'source': 'loc', 'id': lccn, 'title': it.get('title'), 'creator': ', '.join(creators) if isinstance(creators, list) else str(creators),
        'date': date, 'licence': 'No known restrictions' if LOC_OK.search(rights) else 'NOT CLEARED: ' + rights[:80],
        'url': f'https://www.loc.gov/item/{lccn}/', 'image': image, 'credit': 'Library of Congress, Prints & Photographs Division',
    }


SEARCH = {'met': met_search, 'aic': aic_search, 'commons': commons_search, 'nasa': nasa_search, 'nasa-video': nasa_video_search, 'loc': loc_search}
ITEM = {'met': met_item, 'aic': aic_item, 'commons': commons_item, 'nasa': nasa_item, 'nasa-video': nasa_video_item, 'loc': loc_item}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search')
    s.add_argument('source', choices=SEARCH)
    s.add_argument('query')
    s.add_argument('-n', type=int, default=8)
    g = sub.add_parser('get')
    g.add_argument('source', choices=ITEM)
    g.add_argument('id')
    g.add_argument('project')
    g.add_argument('--as', dest='name')
    r = sub.add_parser('restore')
    r.add_argument('project')
    a = ap.parse_args()

    if a.cmd == 'restore':  # images are not kept in git; CREDITS.json is the manifest
        assets = Path(a.project) / 'assets'
        for c in json.loads((assets / 'CREDITS.json').read_text()):
            if (assets / c['file']).exists():
                continue
            o = ITEM[c['source']](c['id'])
            tmp = assets / (Path(c['file']).stem + (Path(urllib.parse.urlparse(o['image']).path).suffix.lower() or '.jpg'))
            download(o['image'], tmp)
            if tmp.suffix in ('.tif', '.tiff'):
                from PIL import Image
                Image.open(tmp).convert('RGB').save(assets / c['file'], quality=95)
                tmp.unlink()
            elif tmp.name != c['file']:
                tmp.rename(assets / c['file'])
            print('restored', assets / c['file'])
        return

    if a.cmd == 'search':
        for o in SEARCH[a.source](a.query, a.n):
            print(f"{o['id']:<12} | {o['licence']:<10} | {(o['date'] or '')[:20]:<20} | {(o['title'] or '')[:60]} | {(o['creator'] or '')[:30]}")
        return
    o = ITEM[a.source](a.id)
    if not o:
        raise SystemExit('no image for that id')
    if not o.get('image'):
        raise SystemExit(f"no downloadable image for {a.id}")
    if o['licence'].startswith('NOT'):
        raise SystemExit(f"refused: {o['title']} is not public domain ({o['url']})")
    assets = Path(a.project) / 'assets'
    assets.mkdir(parents=True, exist_ok=True)
    ext = Path(urllib.parse.urlparse(o['image']).path).suffix.lower() or '.jpg'
    if a.name and ext in ('.tif', '.tiff'):
        a.name = str(Path(a.name).with_suffix(ext))
    name = a.name or f"{a.source}-{re.sub(r'[^A-Za-z0-9]+', '-', o['id']).strip('-')[:60]}{ext}"
    download(o['image'], assets / name)
    if (assets / name).suffix.lower() in ('.tif', '.tiff'):  # archival masters -> high-quality JPEG
        from PIL import Image
        jpg = (assets / name).with_suffix('.jpg')
        Image.open(assets / name).convert('RGB').save(jpg, quality=95)
        (assets / name).unlink()
        name = jpg.name
    cpath = assets / 'CREDITS.json'
    credits = json.loads(cpath.read_text()) if cpath.exists() else []
    credits = [c for c in credits if c['file'] != name] + [{'file': name, **{k: v for k, v in o.items() if k != 'image'}}]
    cpath.write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    print(f"saved {assets / name}  [{o['licence']}]  {o['title']}")


if __name__ == '__main__':
    sys.exit(main())
