"""Checks on the archive's own rules. No installs and no network: python -m unittest discover tests"""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DECADES = {str(year) for year in range(1900, 2030, 10)}
# Songs the catalogue misdates, with the year they were really recorded.
# Source: https://en.wikipedia.org/wiki/George_Formby_on_screen,_stage,_record_and_radio
MISDATED = {('George Formby', "Why Don't Women Like Me"): 1933, ('George Formby', "Swimmin' with the Wimmin'"): 1933}


def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def featured():
    source = re.search(r'const FEATURED = \[(.*?)\]', (ROOT / 'app.js').read_text(encoding='utf-8'), re.S).group(1)
    return re.findall(r"'([^']+)'", source)


class Songs(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.songs = load('data/songs.json')['songs']
        cls.rows = [(country, decade, song) for country, decades in cls.songs.items() for decade, songs in decades.items() for song in songs]

    def test_featured_places_are_the_places_with_songs(self):
        self.assertEqual(set(featured()), set(self.songs))

    def test_decades_are_known_and_never_empty(self):
        for country, decades in self.songs.items():
            self.assertLessEqual(set(decades), DECADES, country)
            for decade, songs in decades.items():
                self.assertTrue(songs, f'{country} {decade} is empty: leave the decade out instead')

    def test_every_song_was_released_in_its_decade(self):
        for country, decade, song in self.rows:
            with self.subTest(country=country, decade=decade, title=song['title']):
                self.assertTrue(int(decade) <= song['year'] < int(decade) + 10)
                self.assertTrue(song['released'].startswith(str(song['year'])))

    def test_misdated_songs_are_not_listed_under_the_wrong_decade(self):
        for country, decade, song in self.rows:
            year = MISDATED.get((song['artist'], song['title']))
            if year:
                self.assertEqual(int(decade), year // 10 * 10, f"{country}: {song['title']} was recorded in {year}")

    def test_every_song_has_a_title_an_artist_and_secure_links(self):
        for country, decade, song in self.rows:
            with self.subTest(country=country, decade=decade, title=song['title']):
                self.assertTrue(song['title'].strip() and song['artist'].strip())
                self.assertTrue(song['preview'].startswith('https://'))
                self.assertTrue(song['link'].startswith('https://'))

    def test_no_song_appears_twice_in_a_country(self):
        for country, decades in self.songs.items():
            ids = [song['id'] for songs in decades.values() for song in songs]
            self.assertEqual(len(ids), len(set(ids)), country)

    def test_internet_archive_recordings_predate_1926(self):
        for country, decade, song in self.rows:
            if song.get('source') == 'Internet Archive':
                self.assertLess(song['year'], 1926, f"{country}: {song['title']}")


class Notes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.notes = load('data/notes.json')['notes']
        cls.sources = load('tools/sources.json')

    def test_every_note_has_text_and_cites_the_article_it_was_written_from(self):
        for country, decades in self.notes.items():
            self.assertIn(country, featured())
            self.assertLessEqual(set(decades), DECADES, country)
            for decade, note in decades.items():
                with self.subTest(country=country, decade=decade):
                    self.assertTrue(note['text'].strip())
                    source = self.sources[country][decade]
                    self.assertTrue(source['extract'].strip())
                    self.assertEqual(note['source']['url'], source['url'])
                    self.assertTrue(source['url'].startswith('https://en.wikipedia.org/wiki/'))


class Page(unittest.TestCase):
    def test_local_files_named_in_the_page_exist(self):
        page = (ROOT / 'index.html').read_text(encoding='utf-8')
        for path in set(re.findall(r'(?:src|href)="\./([^"#?]+)', page)):
            self.assertTrue((ROOT / path).is_file(), path)

    def test_named_imports_are_in_the_import_map(self):
        # The site has no build step: a browser cannot load `import x from 'package'` unless the page maps it.
        page = (ROOT / 'index.html').read_text(encoding='utf-8')
        known = json.loads(re.search(r'<script type="importmap">(.*?)</script>', page, re.S).group(1))['imports']
        for script in ROOT.glob('*.js'):
            for name in re.findall(r"^import\s(?:[^'\"]*?from\s*)?['\"]([^'\"]+)['\"]", script.read_text(encoding='utf-8'), re.M):
                if not name.startswith(('./', '../', '/', 'https://')):
                    with self.subTest(script=script.name, name=name):
                        self.assertIn(name, known)

    def test_share_image_exists(self):
        page = (ROOT / 'index.html').read_text(encoding='utf-8')
        path = re.search(r'og:image" content="https://definitelynot-tanmay\.github\.io/Chronotune/([^"]+)', page).group(1)
        self.assertTrue((ROOT / path).is_file(), path)


if __name__ == '__main__':
    unittest.main()
