<div align="center">

# Chronotune

**Every place has a soundtrack.** An interactive atlas of music history: spin the globe, pick a decade, and listen.

[![Checks](https://github.com/definitelynot-tanmay/Chronotune/actions/workflows/checks.yml/badge.svg)](https://github.com/definitelynot-tanmay/Chronotune/actions/workflows/checks.yml)
<img src="https://img.shields.io/badge/JavaScript-f7df1e?style=flat-square" alt="JavaScript">
<img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js">
<img src="https://img.shields.io/badge/No%20build%20step-8a6d3b?style=flat-square" alt="No build step">

[**Open the live site →**](https://definitelynot-tanmay.github.io/Chronotune/)

[![The opening: a close-up of a spinning record under the words "Every place has a soundtrack."](assets/share/preview.jpg)](https://definitelynot-tanmay.github.io/Chronotune/)

| 16 featured places | 13 decades | 1,700+ recordings | 190+ sourced notes |
|:---:|:---:|:---:|:---:|

</div>

## About

Chronotune (formerly Periodify) opens on a full-screen photograph, fades through charcoal into a large interactive Earth, and lets you choose a place and a decade, listen to real recordings from them, read sourced notes, and compare two places side by side.

## Run locally

There is no build step or package install. It uses browser ES modules (three.js is vendored; topojson-client, d3-geo, world-atlas and Google Fonts load from public CDNs), so it runs as a small static site.

From the project directory, use any static file server (ES modules and the data requests need HTTP rather than `file://`):

```bash
python -m http.server 4174
```

Then open <http://localhost:4174>.

## How the page unfolds

1. **Opening** (`threshold.js`): a close-up of a spinning record and the headline. Scrolling through the runway plays one timeline: the headline fades and drifts up, the photograph darkens and scales very slightly, the scene settles into charcoal with one thin gold ring behind where the Earth will be, the Earth fades up with its blue atmosphere, then navigation, the atlas copy and the player arrive in turn. Every frame is a pure function of the scroll position, so scrolling back reverses it, and nothing blocks interaction. Reduced motion replaces it with a cross-fade. `reveal.js` fades each section below the atlas in once as it arrives.
2. **Atlas**: the Earth, with the featured places listed in `FEATURED` in `app.js`. Choosing a place, on the globe or the list, draws a line from that point to three notes: the place, the decade there, and a song.
3. **Eras**: a 3D carousel of the 13 decades from the 1900s to now (click, arrow keys, swipe).
4. **Listening room**: a vinyl record carrying the real cover art, a waveform drawn from the audio actually playing, and the recordings for the place and decade.
5. **Beyond the music**: notes for the place and decade, each with its source.
6. **Compare**: two place-and-decade pairs side by side.

## Photo credit

The opening photograph, `assets/hero/spinning-record.jpg`, is ["Spinnin' Record" by Jack Hamilton](https://commons.wikimedia.org/wiki/File:Spinnin%27_Record_(Unsplash).jpg), released under CC0 (originally on Unsplash).

## Architecture

- `index.html`: the page, top bar, player, dialogs.
- `styles.css`: design tokens and every section, including responsive and reduced-motion rules.
- `threshold.js`: the opening and its single scroll-driven timeline. Imports nothing, so it runs before the globe code arrives.
- `reveal.js`: one-time, staggered fade-ins for the sections below the atlas.
- `app.js`: state, globe integration, country lookup, panels, carousel, listening room, stories, comparison, search, saved discoveries and the player.
- `audio.js`: native audio controller with loading, buffering, playback, seeking, volume, error and completion states.
- `assets/globe/globe.js`: the Earth renderer, wired through the import map in `index.html`.

## Data, and how it is checked

- `data/songs.json` comes from `tools/resolve-songs.py` (European candidates are in `tools/candidates_europe.py`). A few early recordings and hand-checked replacements were merged directly, so a full rebuild may not reproduce them all; keep the committed file. It looks up a hand-picked list of candidates in Apple's public iTunes Search API and keeps a song under a decade **only when the catalogue's release date falls inside that decade**. Live takes, remixes, instrumentals and karaoke versions are rejected. Dropped candidates and the reason are written to `tools/songs-rejected.json`. Previews are Apple's 30-second clips and link to Apple Music.
- `tools/add-archive-recordings.py` adds dated early recordings that Apple's catalogue lacks, from Wikimedia Commons (files marked public domain) and the Internet Archive (78s and Library of Congress National Jukebox discs dated before 1926): Russia, the United Kingdom, Germany, Spain and Japan. They play in full, are labelled with their source, and carry the year the archive states. The script skips entries already in `data/songs.json`, so it can be rerun after a full rebuild.
- `tools/add-country.py` adds one place at a time, from the picks in `tools/countries/`, under the same rules. It replaces only that place in `data/songs.json`, so adding a country never touches the others: `python tools/add-country.py brazil`. With `--new` it keeps the songs already listed and looks up only the picks added since: `python tools/add-country.py --new mexico`.
- `data/notes.json` holds one short note per place and decade, each paraphrased from the Wikipedia article it cites. `tools/fetch-sources.py` fetches those article summaries into `tools/sources.json`, and `tools/build-notes.py` holds the notes and writes the JSON. A decade whose source says nothing about it gets no note.
- Where nothing passes the checks, the site says so ("not traced yet") rather than guessing.

To rebuild the songs (about ten minutes, because the API is rate-limited):

```bash
python tools/resolve-songs.py
```

`tests/test_data.py` checks these rules: every song dated inside its decade, no song twice in a country, every note tied to its source. GitHub runs it on each push to `main` and each pull request (`.github/workflows/checks.yml`). To run it yourself, with nothing to install:

```bash
python -m unittest discover tests
```

No API keys or secrets are used anywhere.
