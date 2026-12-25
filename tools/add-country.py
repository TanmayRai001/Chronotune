"""Add one featured country's songs to data/songs.json without rebuilding the others.

    python tools/add-country.py brazil [mexico ...]        (run from the project root)
    python tools/add-country.py --new mexico               (keep the songs already listed, look up only new picks)

A file marked "extra" holds only additions to a place whose first picks live in resolve-songs.py, so it always keeps.

Each tools/countries/<slug>.json lists the picks: Apple catalogue songs by decade ([artist, title], with
a third item, "search", when the song is outside the artist's 200 best-known tracks) and dated archive
recordings ([decade, year, title, performer, archive.org identifier]). The rules are those of resolve-songs.py: a song
is kept only when the catalogue has it, with a preview, dated inside the decade. Archive items must be dated before 1926.
Needs one request per artist, spaced to stay inside Apple's limit of about 20 a minute."""
import importlib.util, json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
_spec = importlib.util.spec_from_file_location('resolve_songs', os.path.join(HERE, 'resolve-songs.py'))
rules = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rules)

UA = {'User-Agent': 'chronotune-data-build/1.0'}
CACHE = os.environ.get('CHRONOTUNE_CACHE')  # optional folder of saved catalogue answers, so a rerun asks for nothing twice


def get(url):
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as response:
                return json.load(response)
        except Exception as error:
            last = error
            time.sleep(8 * (attempt + 1))
    raise last


def catalogue(slug, store, artist, title=None):
    # with a title, one direct search instead of the artist's 200 best-known tracks
    key = f'{artist} {title}' if title else artist
    path = os.path.join(CACHE, f'{slug}.json') if CACHE else None
    saved = json.load(open(path, encoding='utf-8')) if path and os.path.exists(path) else {}
    if key not in saved:
        query = {'term': key, 'entity': 'song', 'limit': 200, 'country': store, **({} if title else {'attribute': 'artistTerm'})}
        saved[key] = get('https://itunes.apple.com/search?' + urllib.parse.urlencode(query)).get('results', [])
        time.sleep(3.2)
        if path:
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(saved, f, ensure_ascii=False)
    return [r for r in saved[key] if r.get('previewUrl') and rules.same_artist(artist, r.get('artistName')) and not rules.bad_version(r)]


def apple(store, rows, decade, title):
    want = rules.norm(title)
    hits = [r for r in rows if rules.norm(r['trackName']) == want] or [r for r in rows if rules.close(want, rules.norm(r['trackName']))]
    dated = [r for r in hits if (r.get('releaseDate') or '')[:4].isdigit() and decade <= int(r['releaseDate'][:4]) < decade + 10]
    if not dated:
        return None
    r = min(dated, key=lambda r: r['releaseDate'])
    return {
        'id': r['trackId'], 'title': r['trackName'], 'artist': r['artistName'], 'album': r.get('collectionName') or '',
        'released': r['releaseDate'][:10], 'year': int(r['releaseDate'][:4]), 'genre': r.get('primaryGenreName') or '',
        'artwork': (r.get('artworkUrl100') or '').replace('100x100bb', '600x600bb'), 'preview': r['previewUrl'],
        'link': r.get('trackViewUrl') or '', 'store': store,
    }


def archive(year, title, artist, identifier):
    if year >= 1926:
        raise ValueError('archive recordings must be dated before 1926')
    files = get(f'https://archive.org/metadata/{identifier}').get('files', [])
    audio = [f['name'] for f in files if f['name'].lower().endswith(('.mp3', '.m4a')) and not f['name'].startswith('_')]
    if not audio:
        return None
    name = min(audio, key=lambda n: (not n.lower().endswith('.mp3'), len(n)))  # an MP3 when there is one, else the M4A
    return {'id': f'archive-{identifier}', 'title': title, 'artist': artist, 'album': 'Internet Archive', 'released': str(year), 'year': year,
            'genre': '', 'artwork': '', 'preview': f'https://archive.org/download/{identifier}/{urllib.parse.quote(name)}',
            'link': f'https://archive.org/details/{identifier}', 'source': 'Internet Archive'}


def listed(songs, artist, title):
    want = rules.norm(title)
    return any(rules.same_artist(artist, x['artist']) and rules.close(want, rules.norm(x['title'])) for x in songs)


def add(slug, keep=False):
    with open(os.path.join(HERE, 'countries', f'{slug}.json'), encoding='utf-8') as f:
        spec = json.load(f)
    with open('data/songs.json', encoding='utf-8') as f:
        data = json.load(f)
    keep = keep or spec.get('extra', False)
    found, missing = {int(d): list(l) for d, l in data['songs'].get(spec['country'], {}).items()} if keep else {}, []
    before = sum(map(len, found.values()))
    ids = {x['id'] for l in found.values() for x in l}
    rows = [row for row in spec.get('archive', []) if f'archive-{row[4]}' not in ids]
    with ThreadPoolExecutor(3) as pool:
        songs = list(pool.map(lambda row: archive(*row[1:]), rows))
    for (decade, year, title, artist, identifier), song in zip(rows, songs):
        found.setdefault(decade, []).append(song) if song else missing.append(f'{decade} {artist} - {title}')
    for decade, picks in spec.get('songs', {}).items():
        for artist, title, *by_title in picks:
            if keep and listed(found.get(int(decade), []), artist, title):
                continue
            song = apple(spec['store'], catalogue(slug, spec['store'], artist, title if by_title else None), int(decade), title)
            listing = found.setdefault(int(decade), [])
            if song and all(song['id'] != x['id'] for x in listing):
                listing.append(song)
            elif not song:
                missing.append(f'{decade} {artist} - {title}')
    data['songs'][spec['country']] = {str(d): found[d] for d in sorted(found) if found[d]}
    with open('data/songs.json', 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    counts = ' '.join(f'{d}:{len(found.get(d, []))}' for d in range(1900, 2030, 10))
    print(f"{spec['country']}: {sum(map(len, found.values())) - before} added  {counts}")
    for line in missing:
        print('  not found:', line)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    for name in sys.argv[1:]:
        if name != '--new':
            add(name, keep='--new' in sys.argv)
