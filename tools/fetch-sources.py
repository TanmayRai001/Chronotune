"""Fetch the Wikipedia summary (the article's lead section) behind each (country, decade) story note, so every note is
written from its source. Articles already in tools/sources.json are kept; new ones are asked for 20 at a time.
Writes tools/sources.json: {country: {decade: {title, url, extract}}}. Run from the project root."""
import json, sys, time, urllib.parse, urllib.request

ARTICLES = {
    'United States of America': {1900: 'Ragtime', 1910: 'Tin Pan Alley', 1920: 'Jazz Age', 1930: 'Swing music', 1940: 'Bebop', 1950: 'Rock and roll', 1960: 'Motown', 1970: 'Disco', 1980: 'Golden age hip hop', 1990: 'Grunge', 2000: 'Southern hip hop', 2010: 'Trap music', 2020: 'Hyperpop'},
    'Japan': {1900: 'Enka', 1910: 'Kachūsha no Uta', 1920: 'Ryūkōka', 1930: 'Tokyo Ondo', 1940: 'Ringo no Uta', 1950: 'Kayōkyoku', 1960: 'Group Sounds', 1970: 'Happy End (band)', 1980: 'City pop', 1990: 'Shibuya-kei', 2000: 'J-pop', 2010: 'Vocaloid', 2020: 'Yoasobi'},
    'India': {1900: 'Gauhar Jaan', 1910: 'Hindustani classical music', 1920: 'Bal Gandharva', 1930: 'Alam Ara', 1940: 'Playback singer', 1950: 'Filmi', 1960: 'Shankar–Jaikishan', 1970: 'R. D. Burman', 1980: 'Bappi Lahiri', 1990: 'Indipop', 2000: 'A. R. Rahman', 2010: 'Indian hip hop', 2020: 'Arijit Singh'},
    'United Kingdom': {1900: 'Music hall', 1910: "It's a Long Way to Tipperary", 1920: 'Dance band', 1930: 'Al Bowlly', 1940: 'Vera Lynn', 1950: 'Skiffle', 1960: 'British Invasion', 1970: 'Punk rock', 1980: 'Second British Invasion', 1990: 'Britpop', 2000: 'Grime (music genre)', 2010: 'UK drill', 2020: 'Afroswing'},
    'France': {1900: 'Café-chantant', 1910: 'Harry Fragson', 1920: 'Mon Homme', 1930: 'Quintette du Hot Club de France', 1940: 'La Vie en rose', 1950: 'Chanson', 1960: 'Yé-yé', 1970: 'Supernature (song)', 1980: 'Indochine (band)', 1990: 'French house', 2000: 'Nouvelle Chanson', 2010: 'PNL (rap duo)', 2020: 'Voilà (Barbara Pravi song)'},
    'Spain': {1900: 'Zarzuela', 1910: 'Cuplé', 1920: 'Concurso de Cante Jondo', 1930: 'Copla (music)', 1940: 'Lola Flores', 1950: 'The Last Torch Song', 1960: 'Black Is Black', 1970: 'Eres tú', 1980: 'La Movida Madrileña', 1990: 'Macarena', 2000: 'Operación Triunfo (Spanish TV series)', 2010: 'El mal querer', 2020: 'El Madrileño'},
    'Germany': {1900: 'Berliner Luft', 1910: 'Claire Waldoff', 1920: 'The Threepenny Opera', 1930: "Falling in Love Again (Can't Help It)", 1940: 'Lili Marleen', 1950: 'Freddy Quinn', 1960: 'Star-Club', 1970: 'Kraftwerk', 1980: '99 Luftballons', 1990: 'Love Parade', 2000: 'Wir sind Helden', 2010: 'Atemlos durch die Nacht', 2020: 'Komet (song)'},
    'Russia': {1900: 'Anastasia Vyaltseva', 1910: 'Farewell of Slavianka', 1920: 'Boris Fomin', 1930: 'Jolly Fellows', 1940: 'Dark Is the Night (Soviet song)', 1950: 'Ribs (recordings)', 1960: 'Bard (Soviet Union)', 1970: 'VIA (music)', 1980: 'Leningrad Rock Club', 1990: 'Ruki Vverh!', 2000: 'T.A.T.u.', 2010: 'Skibidi (Little Big song)', 2020: 'Uno (Little Big song)'},
    'Brazil': {1900: 'Maxixe (dance)', 1910: 'Pelo Telefone', 1920: 'Deixa Falar', 1930: 'Carmen Miranda', 1940: 'Baião (music)', 1950: 'Bossa nova', 1960: 'Tropicália', 1970: 'Clube da Esquina (album)', 1980: 'Rock in Rio', 1990: 'Mangue bit', 2000: 'Tribalistas (2002 album)', 2010: 'Ai Se Eu Te Pego', 2020: 'Envolver'},
    'Mexico': {1910: 'La Cucaracha', 1920: 'Mariachi', 1930: 'Lucha Reyes (Mexican singer)', 1940: 'Los Panchos', 1950: 'Pedro Infante', 1960: 'Sonora Santanera', 1970: 'Festival Rock y Ruedas de Avándaro', 1980: 'Timbiriche', 1990: 'Re (Café Tacuba album)', 2000: 'RBD', 2010: 'Hasta la Raíz', 2020: 'Ella Baila Sola (song)'},
    'Argentina': {1900: 'Tango music', 1910: 'Roberto Firpo', 1920: 'Caminito (song)', 1930: 'El día que me quieras (film)', 1940: 'Aníbal Troilo', 1950: 'Octeto Buenos Aires', 1960: 'La Balsa', 1970: 'Artaud (album)', 1980: 'Clics modernos', 1990: 'El amor después del amor', 2000: 'Bajofondo', 2010: 'Violetta (TV series)', 2020: 'Shakira: Bzrp Music Sessions, Vol. 53'},
    'Italy': {1900: 'Enrico Caruso', 1910: "'O surdato 'nnammurato", 1920: 'Turandot', 1930: "Parlami d'amore Mariù", 1940: 'Bella ciao', 1950: 'Nel blu, dipinto di blu', 1960: 'Cantagiro', 1970: 'Premiata Forneria Marconi', 1980: 'La voce del padrone (album)', 1990: 'Con te partirò', 2000: 'Xdono', 2010: 'Soldi (song)', 2020: 'Zitti e buoni'},
    'South Korea': {1900: 'National anthem of the Korean Empire', 1910: 'Hong Nan-pa', 1920: 'Arirang (1926 film)', 1930: 'Tears of Mokpo', 1940: 'Aegukga', 1950: 'The Kim Sisters', 1960: 'Shin Joong-hyun', 1970: 'Achim Isul', 1980: 'Deulgukhwa', 1990: 'I Know (Seo Taiji and Boys song)', 2000: 'BoA', 2010: 'Gangnam Style', 2020: 'Dynamite (BTS song)'},
    'Jamaica': {1900: 'Jamaican folk music', 1920: 'Jamaica Anansi Stories', 1930: 'Rastafari', 1940: 'Jah Jerry Haynes', 1950: 'Stanley Motta', 1960: 'Do the Reggay', 1970: 'One Love Peace Concert', 1980: 'Under Mi Sleng Teng', 1990: 'Buju Banton', 2000: 'Dutty Rock', 2010: 'Rapture (EP)', 2020: 'Shenseea'},
    'Nigeria': {1920: 'Abibu Oluwa', 1930: 'Jùjú music', 1940: 'Hubert Ogunde', 1950: 'Victor Olaiya', 1960: 'Fuji music', 1970: 'Kalakuta Republic', 1980: 'Synchro System', 1990: 'Salawa Abeni', 2000: 'African Queen (song)', 2010: "Oliver Twist (D'banj song)", 2020: 'Calm Down (Rema song)'},
    'South Africa': {1900: 'Enoch Sontonga', 1920: 'Marabi', 1930: 'The Lion Sleeps Tonight', 1940: 'Manhattan Brothers', 1950: 'King Kong (1959 musical)', 1960: 'Mbaqanga', 1970: 'Mannenberg', 1980: 'Bring Him Back Home (Nelson Mandela)', 1990: 'Boom Shaka', 2000: 'Mandoza', 2010: 'Gqom', 2020: 'Jerusalema'},
}


def summaries(titles):
    """{asked-for title: {title, url, extract}} for up to 20 articles in one request; missing articles and disambiguation pages are left out."""
    query = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, 'redirects': 1, 'titles': '|'.join(titles),
                                    'prop': 'extracts|info', 'inprop': 'url', 'exintro': 1, 'explaintext': 1, 'exlimit': 20})
    request = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + query, headers={'User-Agent': 'chronotune-data-build/1.0 (static site build script)'})
    with urllib.request.urlopen(request, timeout=25) as response:
        data = json.load(response)['query']
    renamed = {r['from']: r['to'] for kind in ('normalized', 'redirects') for r in data.get(kind, [])}
    pages = {p['title']: p for p in data['pages'] if p.get('extract') and 'may refer to' not in p['extract'][:200]}
    out = {}
    for asked in titles:
        title = asked
        for _ in range(3):  # normalised, then redirected
            title = renamed.get(title, title)
        if title in pages:
            page = pages[title]
            out[asked] = {'title': title, 'url': page['canonicalurl'], 'extract': page['extract'].strip()}
    return out


def main():
    try:
        out = json.load(open('tools/sources.json', encoding='utf-8'))
    except (OSError, ValueError):
        out = {}
    todo = [(country, decade, title) for country, rows in ARTICLES.items() for decade, title in rows.items()
            if not out.get(country, {}).get(str(decade), {}).get('extract')]
    for i in range(0, len(todo), 20):
        batch = todo[i:i + 20]
        for attempt in range(4):
            try:
                found = summaries([title for _, _, title in batch])
                break
            except OSError as error:
                print('retry', error, flush=True)
                time.sleep(4 * (attempt + 1))
        else:
            sys.exit('Wikipedia did not answer; nothing was written.')
        for country, decade, title in batch:
            if title in found:
                out.setdefault(country, {})[str(decade)] = found[title]
            print('ok  ' if title in found else 'FAIL', country[:6], decade, title, flush=True)
        time.sleep(1)
    with open('tools/sources.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
