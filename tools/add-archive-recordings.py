"""Early decades that Apple's catalogue barely covers: dated recordings from public archives.

Wikimedia Commons files are used only when marked public domain; Internet Archive 78s only when dated before 1926
(public domain in the United States). The year on every entry is the year the archive states, not ours.
Entries are merged into data/songs.json (entries already there are skipped, so the script can be rerun). Run from the project root."""
import hashlib, json, sys, time, urllib.parse, urllib.request

UA = {'User-Agent': 'chronotune-data-build/1.0 (static site build script)'}
RU, UK, DE, ES, JP = 'Russia', 'United Kingdom', 'Germany', 'Spain', 'Japan'

# (country, decade, year, title, performer, start of the Commons file name)
COMMONS = [
    (RU, 1900, 1901, 'Ты каждый день меня пытаешь', 'Анастасия Вяльцева', 'Ты каждый день меня пытаешь'),
    (RU, 1900, 1902, 'Эй, ухнем!', 'Фёдор Шаляпин', 'Эй, ухнем! - Фёдор Шаляпин'),
    (RU, 1900, 1907, 'Мы были молоды с тобой', 'Варвара Панина', 'Варвара Панина. Мы были молоды'),
    (RU, 1900, 1909, 'Гай-да тройка', 'Анастасия Вяльцева', 'Steinberg Gai-da troyka'),
    (RU, 1900, 1909, 'Умер бедняга в больнице военной', 'Надежда Плевицкая', 'Умер бедняга в больнице'),
    (RU, 1900, 1909, 'Хаз-Булат', 'Надежда Плевицкая', 'Хазъ-Булатъ'),
    (RU, 1910, 1910, 'Лети, лети, мечта любви', 'Анастасия Вяльцева', 'Steinberg Leti, leti'),
    (RU, 1910, 1912, 'Царица ночи (Волшебная флейта)', 'Антонина Нежданова', 'Nezhdanova AV - Tsaritsa nochi'),
    (RU, 1910, 1912, 'Маруся отравилась', 'Юрий Морфесси', 'Маруся отравилась'),
    (RU, 1910, 1913, 'Туманно, туманно', 'Юрий Морфесси', 'Steinberg Tumanno'),
    (RU, 1920, 1920, 'Prelude in C-sharp minor, Op. 3 No. 2', 'Sergei Rachmaninoff', 'Sergei Rachmaninoff performs'),
    (RU, 1930, 1931, 'Сомнение', 'Фёдор Шаляпин', 'Glinka Chaliapine Le doute'),
    (RU, 1930, 1934, 'Зачем тебя я, милый мой, узнала', 'Антонина Нежданова', 'Nezhdanova AV - Zachem'),
    (RU, 1940, 1946, 'Судьба', 'Александр Пирогов', 'Pirogov AS - Sudba'),
    (UK, 1900, 1907, "It's Part of a Policeman's Duty", 'Vesta Tilley', 'Vesta Tilley song 01'),
    (UK, 1900, 1908, "I'm the Idol of the Girls", 'Vesta Tilley', 'Vesta Tilley song 02'),
    (UK, 1900, 1908, 'Following a Fellow with a Face Like Me', 'Vesta Tilley', 'Vesta Tilley song 03'),
    (UK, 1910, 1910, "'Tis a Faded Picture", 'Florrie Forde', "'Tis a faded picture"),
    (UK, 1910, 1913, 'Hold Your Hand Out, Naughty Boy', 'Florrie Forde', 'Hold your hand out, naughty boy'),
    (UK, 1910, 1911, 'Land of Hope and Glory', 'Clara Butt', 'Clara Butt - Land Of Hope'),
    (UK, 1910, 1914, 'Keep the Home Fires Burning', 'Frederick Wheeler', 'Keep the Home Fires Burning - Frederick Wheeler.ogg'),
    (UK, 1920, 1921, 'Mon Homme (My Man)', "Jack Hylton's Jazz Band", 'Mon Homme (My Man)'),
    (UK, 1920, 1921, 'Love Nest', "Jack Hylton's Jazz Band", 'Love Nest.ogg'),
    (UK, 1930, 1931, 'Guilty', 'Al Bowlly', 'Al Bowly - Guilty'),
    (UK, 1930, 1936, 'Rose Room', 'Jack Hylton', '"Rose Room" (1936)'),
]

# (country, decade, year, title, performer, start of the archive.org identifier)
ARCHIVE = [
    (RU, 1920, 1922, 'Ночной смотр (Midnight Review)', 'Фёдор Шаляпин', 'CHALIAPIN:Midnight Review:1922'),
    (RU, 1920, 1923, 'Пророк (The Prophet)', 'Фёдор Шаляпин', 'CHALIAPIN:The Prophet:1923'),
    (RU, 1920, 1923, 'Трепак (Trepak)', 'Фёдор Шаляпин', 'CHALIAPIN:Trepak:1923'),
    (RU, 1920, 1924, 'Песня сибирских арестантов (Siberian Prisoners’ Song)', 'Фёдор Шаляпин', "CHALIAPIN:Siberian Prisoners' Song:1924"),
    (RU, 1920, 1925, 'Вдоль по Питерской (Down the Petersky)', 'Фёдор Шаляпин', 'CHALIAPIN:Down The Petersky:1925'),
    (RU, 1920, 1925, 'Дубинушка (Dubinushka)', 'Фёдор Шаляпин', 'CHALIAPIN:Dubinushka:1925'),
    (UK, 1900, 1908, 'Out Went the Gas', 'Harry Champion', 'ebgm-10475'),
    (UK, 1900, 1909, 'Yip-I-Addy-I-Ay', 'Florrie Forde', '78_florrie-forde_yip-i-adee-i-aye'),
    (UK, 1900, 1909, 'Girls of the Clogs and Shawl', 'Florrie Forde', '78_florrie-forde_girls-of-the-clogs-and-shaw'),
    (UK, 1900, 1908, 'Put a Bit of Powder on It, Father', 'Billy Williams', '78_put-a-bit-of-powder-on-it-father_mr-billy-williams_gbia0278776a'),
    (UK, 1900, 1909, 'Ombra mai fu (Handel)', 'Clara Butt', '03154-butt-ombra-mai-fu'),
    (UK, 1910, 1911, "I'm Henery the Eighth, I Am", 'Harry Champion', 'HarryChampion'),
    (UK, 1910, 1914, 'My Dear Marie', 'Gertie Gitana', '78_my-dear-marie_gertie-gitana-mamie-fenton_gbia3038277a'),
    (UK, 1910, 1917, "I'll Dream of You", 'Gertie Gitana', '78_ill-dream-of-you_gertie-gitana-syd-berkly_gbia3030854a'),
    (UK, 1910, 1916, "Let's All Harmonise", 'Florrie Forde', 'florrie-forde-lets-all-harmonise-zonophone-1814-1916'),
    (UK, 1910, 1910, 'Abide with Me', 'Clara Butt', '78_abide-with-me_clara-butt-liddle_gbia02983'),
    (UK, 1920, 1922, 'Palais de Danse', "“Queen's” Dance Orchestra (Jack Hylton)", '78_palais-de-danse_queens-dance-orchestra'),
    (UK, 1920, 1922, 'If Winter Comes', "“Queen's” Dance Orchestra (Jack Hylton)", '78_if-winter-comes_queens-dance-orchestra'),
    (UK, 1920, 1924, 'Sahara', 'Jack Hylton and His Orchestra', '78_sahara_jack-hylton-and-his-orchestra-jack-hylton-h-nicholls_gbia0120434b'),
    (UK, 1920, 1924, "I Wonder What's Become of Sally?", 'Jack Hylton and His Orchestra', '78_i-wonder-whats-become-of-sally_jack-hylton-and-his-orchestra-yellen-ager_gbia0120434a'),
    (UK, 1920, 1922, 'The Missus and I', 'Stanley Holloway', '78_the-missus-and-i-_stanley-holloway'),
    (DE, 1900, 1905, 'Auf ins Metropol: Das Kohlenmädel', 'Fritzi Massary', '2-44004-massary-kohlenmadel'),
    (DE, 1900, 1905, 'Ausser Rand und Band (Paul Lincke)', 'Carlo Böhm & Dora Kepler', '2-44030-nimmmichmit'),
    (DE, 1900, 1908, 'Donnerwetter – tadellos (Paul Lincke)', 'Josef Giampietro & Marie Dietrich', 'donner08'),
    (DE, 1900, 1909, 'Halloh! Die große Revue: Lied vom österreichischen Leutnant (Paul Lincke)', 'Josef Giampietro', 'halloh-lied-vom-osterreichischen-leutnant'),
    (DE, 1910, 1911, 'Vom Nordpol zurück', 'Otto Reutter', 'loc-jukebox-130066-vom-nordpol-zur-ck'),
    (DE, 1910, 1911, "Trink'n wir noch'n Tröppchen", 'Otto Reutter', 'loc-jukebox-130075-trink-n-wir-noch-n-tr-ppc'),
    (DE, 1910, 1916, 'Väterliche Ermahnungen', 'Otto Reutter', 'loc-jukebox-186253-v-terliche-ermahnungen'),
    (DE, 1910, 1915, 'Die Kaiserin (Leo Fall)', 'Fritzi Massary', 'kaiser15'),
    (DE, 1910, 1916, 'Die Csárdásfürstin (Emmerich Kálmán)', 'Fritzi Massary', 'csard16'),
    (DE, 1910, 1918, 'Wäschermädel-Lied (Die Kaiserin)', 'Fritzi Massary', '13421-massary-waschermadel'),
    (DE, 1910, 1913, 'Tasso (E tu mi far morir)', 'Marek Weber mit seiner Künstlerkapelle', 'tasso-marek-weber'),
    (ES, 1900, 1909, 'Träumerei (Schumann)', 'Pablo Casals', '1909-traumerei-schumann-pablo-casals-col-5679'),
    (ES, 1910, 1914, 'Air on the G String (Bach)', 'Pablo Casals', '1914-air-for-g-string-bach-pablo-casals-col-'),
    (ES, 1910, 1914, 'Liebestraum (Liszt)', 'Pablo Casals', '1914-liebestraum-liszt-pablo-casals-col-a-57'),
    (ES, 1920, 1920, 'El majo discreto (Granados)', 'Lucrezia Bori', '78_elmajodiscreto_181_11'),
    (JP, 1900, 1902, 'Modoribashi (Tokiwazu)', "Kin'nosuke", 'loc-jukebox-326857-tokiwazu-modoribashi'),
    (JP, 1900, 1906, 'Tsubozakadera: Sawa shinai (Jōruri)', 'Toyotake Roshō', 'loc-jukebox-326858-jo-ruri-tsubozakadera'),
]


def get(url):
    last = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as response:
                return json.load(response)
        except Exception as error:
            last = error
            time.sleep(6 * (attempt + 1))
    raise last


def entry(ident, title, artist, year, url, page, source):
    return {'id': ident, 'title': title, 'artist': artist, 'album': source, 'released': str(year), 'year': year, 'genre': '',
            'artwork': '', 'preview': url, 'link': page, 'source': source}


def commons(country, decade, year, title, artist, start):
    base = 'https://commons.wikimedia.org/w/api.php?'
    found = get(base + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'list': 'search', 'srnamespace': 6, 'srlimit': 20, 'srsearch': f'filetype:audio {start}'}))
    names = [r['title'] for r in found['query']['search'] if r['title'][5:].startswith(start)]
    if not names:
        raise LookupError(f'no Commons file starts with {start!r}')
    page = next(iter(get(base + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': names[0], 'prop': 'imageinfo', 'iiprop': 'url|extmetadata'}))['query']['pages'].values()))
    info = page['imageinfo'][0]
    licence = info['extmetadata'].get('LicenseShortName', {}).get('value', '')
    if 'public domain' not in licence.lower():
        raise ValueError(f'{names[0]} is not marked public domain ({licence})')
    url = info['url'].split('?')[0]
    if not url.lower().endswith('.mp3'):  # Commons keeps an MP3 copy of every audio file; it plays everywhere
        head, name = url.split('/wikipedia/commons/')
        url = f'{head}/wikipedia/commons/transcoded/{name}/{name.rsplit("/", 1)[1]}.mp3'
    return entry(f'commons-{hashlib.sha1(names[0].encode()).hexdigest()[:12]}', title, artist, year, url, info['descriptionurl'], 'Wikimedia Commons')


def mp3_of(identifier):
    files = get(f'https://archive.org/metadata/{identifier}').get('files', [])
    mp3 = [f['name'] for f in files if f['name'].lower().endswith('.mp3') and not f['name'].startswith('_')]
    return sorted(mp3, key=len)[0] if mp3 else None


def archive(country, decade, year, title, artist, key):
    if key.startswith('CHALIAPIN:'):  # Chaliapin 78s: the record is found by title and year
        _, words, y = key.split(':')
        query = f'creator:(Chaliapin) AND mediatype:audio AND collection:(78rpm OR georgeblood) AND year:{y}'
        docs = get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode([('q', query), ('fl[]', 'identifier'), ('fl[]', 'title'), ('rows', 60), ('output', 'json')]))['response']['docs']
        wanted = words.lower().replace("'", '')
        candidates = sorted(d['identifier'] for d in docs if wanted in str(d.get('title', '')).lower().replace("'", '').replace('’', ''))
    else:  # an identifier, or the start of one (some were truncated when found)
        docs = get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode([('q', f'identifier:{key}*'), ('fl[]', 'identifier'), ('rows', 5), ('output', 'json')]))['response']['docs']
        candidates = sorted(d['identifier'] for d in docs)
    for identifier in candidates:
        name = mp3_of(identifier)
        if name:
            return entry(f'archive-{identifier}', title, artist, year, f'https://archive.org/download/{identifier}/{urllib.parse.quote(name)}', f'https://archive.org/details/{identifier}', 'Internet Archive')
    raise LookupError(f'no playable record for {key!r}')


def main():
    rows = []
    with open('data/songs.json', encoding='utf-8') as f:
        have = {(c, d, x['title']) for c, decades in json.load(f)['songs'].items() for d, l in decades.items() for x in l if x.get('source')}
    for item, build in [(i, commons) for i in COMMONS] + [(i, archive) for i in ARCHIVE]:
        if (item[0], str(item[1]), item[3]) in have:  # already merged, so a rerun only does what is missing
            continue
        try:
            song = build(*item)
            rows.append({'country': item[0], 'decade': item[1], 'song': song})
            print('ok  ', item[0][:3], item[2], song['artist'], '-', song['title'], flush=True)
        except Exception as error:
            print('FAIL', item[0][:3], item[2], item[3], '|', error, flush=True)
        time.sleep(1.2)
    with open('data/songs.json', encoding='utf-8') as f:
        data = json.load(f)
    added = 0
    for row in rows:
        listing = data['songs'].setdefault(row['country'], {}).setdefault(str(row['decade']), [])
        if not any(x['id'] == row['song']['id'] for x in listing):
            listing.append(row['song'])
            added += 1
    data['songs'] = {c: {d: l for d, l in sorted(v.items())} for c, v in data['songs'].items()}
    with open('data/songs.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('added', added)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
