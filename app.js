import { createAudioController } from './audio.js';
import { createGlobe } from './assets/globe/globe.js';
import DOMPurify from 'dompurify';

// Geographic helpers load from a CDN only when the globe starts, so the page renders without them.
const TOPO_URL = 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm';
const GEO_URL = 'https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm';
const WORLD_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
const ICONS = './assets/icons/sprite.svg';

// ---------------------------------------------------------------- archive data
// The featured places are traced decade by decade (songs in data/songs.json; notes in data/notes.json for the first fifteen).
// The others keep a lighter overview; every other country on the globe is still selectable.
const FEATURED = ['United States of America', 'Japan', 'India', 'United Kingdom', 'France', 'Spain', 'Germany', 'Russia', 'Brazil', 'Mexico', 'Argentina', 'Italy', 'South Korea', 'Jamaica', 'Nigeria', 'South Africa'];
const COUNTRY_META = {
  'United States of America': { display: 'United States', short: 'US', region: 'North America', lat: 38.9, lng: -77, palette: ['#bf805c', '#7d8d78'], overview: 'Blues, jazz, country, rock and roll, soul and hip-hop all took shape in the United States, and records, radio and film carried them around the world.', genres: ['blues', 'jazz', 'rock and roll', 'soul', 'hip-hop'], artists: ['Louis Armstrong', 'Aretha Franklin', 'Kendrick Lamar'] },
  'Japan': { region: 'East Asia', lat: 35.7, lng: 139.7, palette: ['#a96d68', '#6d8190'], overview: 'Japanese popular music runs from prewar and postwar kayōkyoku and enka through city pop and electronic pioneers to J-pop and anime-era hits.', genres: ['kayōkyoku', 'enka', 'city pop', 'J-pop'], artists: ['Hibari Misora', 'Yellow Magic Orchestra', 'Hikaru Utada'] },
  'India': { region: 'South Asia', lat: 28.6, lng: 77.2, palette: ['#bd835b', '#718777'], overview: 'For most of the century Indian popular music meant film song, sung by playback singers for Hindi and regional cinema, alongside classical traditions and, later, independent scenes.', genres: ['filmi', 'ghazal', 'Indian classical', 'indie'], artists: ['Lata Mangeshkar', 'R. D. Burman', 'A. R. Rahman'] },
  'United Kingdom': { short: 'UK', region: 'Northern Europe', lat: 51.5, lng: -0.1, palette: ['#be765e', '#4b7070'], overview: 'From music hall and dance bands to the British Invasion, punk, rave and grime, British music has kept remaking itself in clubs, art schools and on pirate radio.', genres: ['music hall', 'beat', 'punk', 'rave', 'grime'], artists: ['Vera Lynn', 'The Beatles', 'Little Simz'] },
  'Brazil': { region: 'South America', lat: -15.8, lng: -47.9, palette: ['#b8785a', '#789079'], overview: 'Brazilian music carries a whole landscape in its rhythm: samba, bossa nova, tropicália, and a thousand local reinventions of the dance floor.', genres: ['MPB', 'samba', 'tropicália'], artists: ['Milton Nascimento', 'Gal Costa', 'Tim Maia'] },
  'France': { region: 'Western Europe', lat: 48.9, lng: 2.3, palette: ['#9d6f64', '#688083'], overview: 'From café-concert and chanson to yé-yé, French touch and French rap, popular music in France has long put the voice and the lyric first.', genres: ['chanson', 'yé-yé', 'French house', 'French rap'], artists: ['Édith Piaf', 'Serge Gainsbourg', 'Daft Punk'] },
  'Spain': { region: 'Southern Europe', lat: 40.4, lng: -3.7, palette: ['#b4624a', '#8a7a55'], overview: 'Flamenco and copla run through Spain’s century, joined by pop of the 1960s, the Movida of the 1980s and a new generation remaking flamenco and urban music.', genres: ['flamenco', 'copla', 'pop-rock', 'urban'], artists: ['La Niña de los Peines', 'Mecano', 'Rosalía'] },
  'Germany': { region: 'Central Europe', lat: 52.5, lng: 13.4, palette: ['#8f7d5c', '#5d6f7e'], overview: 'Cabaret and close harmony, Schlager, the experiments of krautrock and electronic music, and German-language pop and hip-hop all have a home here.', genres: ['cabaret', 'Schlager', 'krautrock', 'electronic'], artists: ['Comedian Harmonists', 'Kraftwerk', 'Nena'] },
  'Russia': { region: 'Eastern Europe', lat: 55.8, lng: 37.6, palette: ['#9a5f57', '#5f7480'], overview: 'Romances and opera voices, the Soviet era’s estrada songs, the rock of the 1980s and today’s pop and hip-hop make up a century sung largely in Russian.', genres: ['romance', 'estrada', 'rock', 'pop'], artists: ['Feodor Chaliapin', 'Alla Pugacheva', 'Kino'] },
  'Nigeria': { region: 'West Africa', lat: 9.1, lng: 7.5, palette: ['#ad795b', '#6d8e78'], overview: 'Nigeria’s sound is built for movement. Highlife, Afrobeat and Afropop turn social commentary into rhythm with an unmistakable forward pull.', genres: ['Afrobeat', 'highlife', 'Afropop'], artists: ['Fela Kuti', 'Burna Boy'] },
  'South Africa': { region: 'Southern Africa', lat: -30.6, lng: 22.9, palette: ['#b17b5b', '#647d78'], overview: 'South African music holds memory and release in the same measure, from township jazz and mbaqanga to the deep, patient pulse of house.', genres: ['amapiano', 'jazz', 'house'], artists: ['Miriam Makeba', 'Hugh Masekela', 'Kabza De Small'] },
  'Mexico': { region: 'North America', lat: 19.4, lng: -99.1, palette: ['#b77b5c', '#75886e'], overview: 'Mexican music carries a vivid dialogue between tradition and reinvention, from the brass of the plaza to the intimate scale of the bedroom.', genres: ['ranchera', 'rock en español', 'cumbia'], artists: ['Chavela Vargas', 'Café Tacvba', 'Natalia Lafourcade'] },
  'Jamaica': { region: 'Caribbean', lat: 18.1, lng: -77.3, palette: ['#c17d55', '#6f8c72'], overview: 'A small island with an outsized echo: ska, reggae, dub and dancehall, each one a new way of making space inside the beat.', genres: ['reggae', 'dub', 'dancehall'], artists: ['Lee “Scratch” Perry', 'Bob Marley', 'Grace Jones'] },
  'Argentina': { region: 'South America', lat: -34.6, lng: -58.4, palette: ['#8f6f63', '#5f7f92'], overview: 'Tango grew up around Buenos Aires and filled its dance halls for decades; folk song, rock sung in Spanish and a new wave of trap and pop followed.', genres: ['tango', 'folklore', 'rock nacional', 'trap'], artists: ['Carlos Gardel', 'Mercedes Sosa', 'Soda Stereo'] },
  'Italy': { region: 'Southern Europe', lat: 41.9, lng: 12.5, palette: ['#a8674f', '#6f8570'], overview: 'Opera voices and Neapolitan songs were among the first records made in Italy; the Sanremo festival, singer-songwriters, Italo disco and arena rock carried its melody forward.', genres: ['canzone napoletana', 'canzone d’autore', 'Italo disco', 'pop'], artists: ['Enrico Caruso', 'Mina', 'Lucio Battisti'] },
  'South Korea': { region: 'East Asia', lat: 37.6, lng: 127, palette: ['#a06a78', '#61798c'], overview: 'Trot ballads, the psychedelic rock of the 1970s, the songwriters of the 1980s and the idol groups that followed trace the road to today’s K-pop.', genres: ['trot', 'psychedelic rock', 'ballad', 'K-pop'], artists: ['Kim Choo Ja', 'Cho Yong-pil', 'BTS'] },
};
// world-atlas names the US "United States of America"; search and saved items may use the short name.
const COUNTRY_ALIASES = { 'United States': 'United States of America' };

const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_DECADE = Math.floor(CURRENT_YEAR / 10) * 10;
const DECADES = Array.from({ length: (CURRENT_DECADE - 1900) / 10 + 1 }, (_, index) => 1900 + index * 10);
// archive-wide notes: what changed for recorded music everywhere, not claims about one country
const DECADE_CONTEXT = {
  1900: 'The recording era begins to turn fleeting performances into objects that can travel.', 1910: 'Ragtime, early jazz and the gramophone bring new syncopations into living rooms.', 1920: 'Radio makes music a shared public experience, while jazz begins to travel at speed.', 1930: 'Big bands and the cinema create lush new arrangements through a decade of uncertainty.', 1940: 'Swing, folk and songs of separation carry memory through a world at war.', 1950: 'The 45 rpm single and the teenager reshape the scale, speed and commerce of popular music.', 1960: 'Studios become instruments; pop, soul, folk and psychedelia push against the edges.', 1970: 'The decade stretches the groove: disco, punk, dub and electronic music find new bodies.', 1980: 'Synthesizers and music television turn pop into a bright, visual, global language.', 1990: 'Sampling, rave culture and independent scenes make the edges of music porous.', 2000: 'The internet changes how music is discovered, shared and made intimate.', 2010: 'Streaming collapses distance; local scenes speak directly to a global audience.', 2020: 'The present archive is still being written, a polyphony of scenes, rooms and algorithms.',
};

// ---------------------------------------------------------------- state
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// matches the stacked atlas layout in styles.css
const stackedAtlas = window.matchMedia('(max-width: 1100px) and (orientation: portrait), (max-width: 720px), (max-height: 560px) and (orientation: landscape)');
const state = {
  country: 'United Kingdom', decade: 1970, anchor: null, panelsOpen: false,
  songs: {}, songsMeta: null, notes: {}, tracks: [], trackIndex: -1, roomIndex: 0,
  isPlaying: false, audioStatus: 'idle', currentTime: 0, duration: 0, volume: 0.72,
  activeView: 'home', countriesGeo: [], countryCoords: null, saved: loadSaved(), globeReady: false,
  compare: [{ country: 'United Kingdom', decade: 1960 }, { country: 'Japan', decade: 1980 }],
};
const $ = (id) => document.getElementById(id);
const audio = $('audio');
let earth = null;
let geo = null; // { geoContains, geoCentroid } once loaded

const playback = createAudioController(audio, {
  onChange(snapshot) {
    const previousStatus = state.audioStatus;
    const wasPlaying = state.isPlaying;
    Object.assign(state, { isPlaying: snapshot.isPlaying, audioStatus: snapshot.status, currentTime: snapshot.currentTime, duration: snapshot.duration, volume: snapshot.volume });
    updatePlayerUI();
    if (previousStatus !== snapshot.status || wasPlaying !== snapshot.isPlaying) { renderTracks(); renderRoom(); renderCompare(); }
  },
  onError(error) { showToast(error.message); },
  onEnded() { nextTrack(1); },
});

// ---------------------------------------------------------------- helpers
const icon = (name, cls = 'ui-icon') => `<svg class="${cls}" aria-hidden="true"><use href="${ICONS}#${name}"></use></svg>`;
// DOMPurify drops these two by default: the icons are <use> references to our own sprite, and source links open in a new tab.
DOMPurify.setConfig({ ADD_TAGS: ['use'], ADD_ATTR: ['target'] });
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const safeURL = (value) => (/^https:\/\//.test(value || '') ? value : '');
const formatCoords = (lat, lng) => `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lng).toFixed(1)}° ${lng >= 0 ? 'E' : 'W'}`;
const decadeRange = (decade) => (decade === CURRENT_DECADE ? `${decade} – now` : `${decade} – ${decade + 9}`);

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem('radiooo-saved') || '[]'); // storage key kept so earlier saves survive the rename
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.country === 'string' && /^[\p{L}\p{M}\s.,'’()-]+$/u.test(item.country) && Number.isInteger(item.decade) && item.decade >= 1900 && item.decade <= CURRENT_DECADE && typeof item.key === 'string' && typeof item.genres === 'string') : [];
  } catch { return []; }
}
function saveSaved() { try { localStorage.setItem('radiooo-saved', JSON.stringify(state.saved)); } catch { /* private mode */ } }

function metaFor(name = state.country) {
  if (COUNTRY_META[name]) return COUNTRY_META[name];
  const point = name === state.country ? state.countryCoords : null;
  return {
    display: name, region: '', lat: point?.lat ?? null, lng: point?.lng ?? null, palette: ['#88746a', '#526966'],
    overview: 'This country is on the Periodify globe, but its notes are still being researched. The archive will grow here without filling gaps with guesses.',
    genres: [], artists: [], archivePending: true,
  };
}
const displayCountry = (name = state.country) => metaFor(name).display || name;
// "in the United Kingdom", "in Japan"
const inPlace = (name = state.country) => { const label = displayCountry(name); return /^(United|Netherlands|Philippines|Czech Republic|Dominican Republic|Central African)/.test(label) ? `the ${label}` : label; };
const coordsFor = (meta) => (Number.isFinite(meta.lat) && Number.isFinite(meta.lng) ? formatCoords(meta.lat, meta.lng) : 'Coordinates pending');
const songsFor = (country, decade) => state.songs[country]?.[String(decade)] || [];
const noteFor = (country, decade) => state.notes[country]?.[String(decade)] || null;
function formatTime(seconds) { if (!Number.isFinite(seconds) || seconds < 0) return '0:00'; const m = Math.floor(seconds / 60); const s = Math.floor(seconds % 60).toString().padStart(2, '0'); return `${m}:${s}`; }
function showToast(message) { const toast = $('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600); }
function toTrack(song, country, decade) { return { ...song, audio: song.preview, country, decade }; }
// the song's own name for headings; the catalogue's full name ("… (From 'Film')", "… - 2019 Remaster") stays in the details
const plainTitle = (title) => String(title).replace(/\s*[\(\[].*?[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim() || title;

function fadeIn(element) {
  if (reducedMotion || !element?.animate) return;
  element.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
}

// ---------------------------------------------------------------- atlas: the traced places
function renderAtlasPlaces() {
  $('atlasPlaces').innerHTML = DOMPurify.sanitize(FEATURED.map((name) => {
    const meta = COUNTRY_META[name];
    return `<li><button class="atlas-place" data-place="${escapeHTML(name)}" aria-pressed="${name === state.country && state.panelsOpen}"><span class="atlas-place-name">${escapeHTML(meta.display || name)}</span><span class="atlas-place-meta">${escapeHTML(meta.region)}</span></button></li>`;
  }).join(''));
}

// ---------------------------------------------------------------- atlas: the panels that grow from the chosen point
function renderPanels(animate) {
  const meta = metaFor();
  const panels = $('atlasPanels');
  panels.hidden = !state.panelsOpen;
  document.querySelector('.atlas').classList.toggle('has-panels', state.panelsOpen);
  panels.classList.toggle('is-pending', Boolean(meta.archivePending));
  $('chipCountry').textContent = displayCountry();
  $('chipCoordinates').textContent = coordsFor(meta);
  $('chipRegion').textContent = meta.region || 'Region pending';
  $('stationNote').textContent = meta.overview;
  $('stationGenres').textContent = meta.genres.length ? meta.genres.join(', ') : 'Pending research';
  $('stationArtists').textContent = meta.artists.length ? meta.artists.join(', ') : 'Pending research';

  const note = noteFor(state.country, state.decade);
  $('stationDecadeLabel').textContent = `The ${state.decade}s`;
  $('stationEraScope').textContent = note ? `in ${inPlace()}` : 'across the archive';
  $('stationDecadeNote').textContent = note ? note.text : DECADE_CONTEXT[state.decade];

  const songs = songsFor(state.country, state.decade);
  const first = songs[0];
  $('panelSong').innerHTML = DOMPurify.sanitize(first
    ? `${safeURL(first.artwork) ? `<img class="panel-art" src="${escapeHTML(first.artwork)}" alt="" width="56" height="56" loading="lazy" />` : `<span class="panel-art art-year">${first.year}</span>`}<div><strong>${escapeHTML(first.title)}</strong><span>${escapeHTML(first.artist)} · ${first.year}</span><small>${songs.length} recording${songs.length === 1 ? '' : 's'} from the ${state.decade}s</small></div>`
    : `<div><strong>No recordings traced yet</strong><span>${FEATURED.includes(state.country) ? `Nothing from the ${state.decade}s here passed the catalogue check.` : 'Songs are traced for the featured places so far.'}</span></div>`);
  $('listenButton').disabled = !first;
  renderAtlasPlaces();
  if (animate && state.panelsOpen) [...panels.children].forEach((child, index) => setTimeout(() => fadeIn(child), index * 90));
  if (state.panelsOpen) drawLeader(animate);
}

// a hairline from the exact point on the Earth to the first panel; redrawn as the globe turns
let leaderDrawn = false;
function drawLeader(restart = false) {
  const svg = $('atlasLeader');
  if (!state.panelsOpen || !earth || !state.anchor) { svg.classList.remove('is-on'); return; }
  const host = document.querySelector('.atlas').getBoundingClientRect();
  if (host.bottom < 0 || host.top > window.innerHeight) return;
  const point = earth.project(state.anchor.lat, state.anchor.lng);
  const panel = $('panelPlace').getBoundingClientRect();
  if (!point.visible || !panel.width) { svg.classList.remove('is-on'); return; }
  const px = point.x - host.left, py = point.y - host.top;
  const beside = panel.left - host.left > px + 24;
  let ax, ay, kx, ky;
  if (beside) { ax = panel.left - host.left; ay = panel.top - host.top + 40; kx = ax - 40; ky = ay; }
  else { ax = panel.left - host.left + 32; ay = panel.top - host.top; kx = ax; ky = ay - 32; }
  $('leaderPath').setAttribute('d', `M${px.toFixed(1)},${py.toFixed(1)} L${kx.toFixed(1)},${ky.toFixed(1)} L${ax.toFixed(1)},${ay.toFixed(1)}`);
  $('leaderDot').setAttribute('cx', px.toFixed(1));
  $('leaderDot').setAttribute('cy', py.toFixed(1));
  if (restart || !leaderDrawn) {
    svg.classList.remove('is-on');
    void svg.getBoundingClientRect();
    leaderDrawn = true;
  }
  svg.classList.add('is-on');
}

function openPanels() { state.panelsOpen = true; renderPanels(true); }
function closePanels() { state.panelsOpen = false; leaderDrawn = false; renderPanels(false); drawLeader(); }

// ---------------------------------------------------------------- decade archive: the 3D carousel
function buildCarousel() {
  const stage = $('timelineList');
  stage.innerHTML = DOMPurify.sanitize(DECADES.map((decade) => `<button class="era-card" role="radio" data-decade="${decade}" aria-label="The ${decade}s"><span class="era-numeral" aria-hidden="true">${String(decade).slice(2)}</span><span class="era-year">${decade}s</span><span class="era-range">${decadeRange(decade)}</span><span class="era-line">${DECADE_CONTEXT[decade]}</span><span class="era-count" data-count></span></button>`).join(''));
  $('eraDots').innerHTML = DECADES.map(() => '<i></i>').join('');
  stage.addEventListener('click', (event) => { const card = event.target.closest('[data-decade]'); if (card && !swipe.moved) selectDecade(Number(card.dataset.decade)); });
  stage.addEventListener('keydown', (event) => {
    const index = DECADES.indexOf(state.decade);
    const next = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: DECADES.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const decade = DECADES[Math.max(0, Math.min(DECADES.length - 1, next))];
    if (decade !== state.decade) selectDecade(decade);
    stage.querySelector(`[data-decade="${decade}"]`)?.focus({ preventScroll: true });
  });
  $('eraPrev').addEventListener('click', () => stepDecade(-1));
  $('eraNext').addEventListener('click', () => stepDecade(1));

  // swipe and drag: one decade per gesture, with a little resistance so taps still select
  const carousel = $('carousel');
  const swipe = { x: 0, active: false, moved: false };
  carousel.addEventListener('pointerdown', (event) => { swipe.x = event.clientX; swipe.active = true; swipe.moved = false; });
  carousel.addEventListener('pointermove', (event) => {
    if (!swipe.active) return;
    const dx = event.clientX - swipe.x;
    if (Math.abs(dx) > 48) { stepDecade(dx < 0 ? 1 : -1); swipe.x = event.clientX; swipe.moved = true; }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => carousel.addEventListener(type, () => { swipe.active = false; setTimeout(() => { swipe.moved = false; }, 0); }));
}
function stepDecade(step) {
  const index = DECADES.indexOf(state.decade) + step;
  if (index >= 0 && index < DECADES.length) selectDecade(DECADES[index]);
}
function renderCarousel() {
  const active = DECADES.indexOf(state.decade);
  $('timelineList').querySelectorAll('[data-decade]').forEach((card, index) => {
    const d = index - active;
    const selected = d === 0;
    card.style.setProperty('--d', d);
    card.style.setProperty('--ad', Math.abs(d));
    card.classList.toggle('is-active', selected);
    card.classList.toggle('is-far', Math.abs(d) > 3);
    card.setAttribute('aria-checked', String(selected));
    card.tabIndex = selected ? 0 : -1;
    const count = songsFor(state.country, Number(card.dataset.decade)).length;
    card.querySelector('[data-count]').textContent = count ? `${count} recording${count === 1 ? '' : 's'} traced` : 'Not traced yet';
    card.classList.toggle('is-empty', !count);
  });
  $('eraDots').querySelectorAll('i').forEach((dot, index) => dot.classList.toggle('on', index === active));
  $('eraPrev').disabled = active === 0;
  $('eraNext').disabled = active === DECADES.length - 1;
  $('archivePlace').textContent = displayCountry();
}

// ---------------------------------------------------------------- listening room
function currentRoomTrack() { return state.tracks[state.trackIndex >= 0 ? state.trackIndex : state.roomIndex] || null; }
function renderRoom() {
  const track = currentRoomTrack();
  const meta = metaFor();
  const label = $('vinylLabel');
  $('vinyl').classList.toggle('is-spinning', state.isPlaying);
  if (!track) {
    $('listenTitle').textContent = 'The listening room';
    $('listenSub').textContent = FEATURED.includes(state.country)
      ? `No recording from ${inPlace()} in the ${state.decade}s passed the catalogue check yet. Try a neighbouring decade.`
      : `Songs are traced for the ${FEATURED.length} featured places so far.`;
    $('listenFacts').innerHTML = '';
    label.style.backgroundImage = '';
    label.style.setProperty('--c1', meta.palette[0]);
    $('appleLink').hidden = true;
    $('roomPlay').disabled = true;
    return;
  }
  $('roomPlay').disabled = false;
  $('listenTitle').textContent = plainTitle(track.title);
  $('listenSub').textContent = track.artist;
  const fullName = plainTitle(track.title) !== track.title ? `<div><dt>${track.source ? 'Full title' : 'Catalogue title'}</dt><dd>${escapeHTML(track.title)}</dd></div>` : '';
  $('listenFacts').innerHTML = DOMPurify.sanitize(`${fullName}<div><dt>${track.source ? 'Dated' : 'Released'}</dt><dd>${escapeHTML(track.released || track.year)}</dd></div><div><dt>${track.source ? 'Source' : 'Album'}</dt><dd>${escapeHTML(track.album || '—')}</dd></div><div><dt>${track.source ? 'Length' : 'Genre'}</dt><dd>${escapeHTML(track.source ? 'Full recording' : track.genre || '—')}</dd></div><div><dt>Place</dt><dd>${escapeHTML(displayCountry(track.country))} · ${track.decade}s</dd></div>`);
  const art = safeURL(track.artwork);
  label.style.backgroundImage = art ? `url("${art}")` : '';
  label.style.setProperty('--c1', meta.palette[0]);
  const link = safeURL(track.link);
  $('appleLink').hidden = !link;
  if (link) $('appleLink').href = link;
  $('appleLink').querySelector('span').textContent = track.source ? `View on ${track.source}` : 'Listen on Apple Music';
  const playingThis = state.isPlaying && currentRoomTrack() === state.tracks[state.trackIndex];
  $('roomPlay').setAttribute('aria-label', playingThis ? 'Pause' : `Play ${track.title}`);
  $('roomPlay').querySelector('use').setAttribute('href', `${ICONS}#${playingThis ? 'pause' : 'play'}`);
}

function renderTracks() {
  const songs = state.tracks;
  $('tracksHeading').textContent = `${displayCountry()} · ${state.decade}s`;
  const archived = songs.filter((song) => song.source).length;
  const from = !archived ? '30-second previews from Apple Music, dated by the catalogue'
    : archived === songs.length ? 'full recordings from public archives, with the year each archive gives'
      : 'Apple Music previews and full recordings from public archives';
  $('trackCount').textContent = songs.length ? `${songs.length} recording${songs.length === 1 ? '' : 's'} · ${from}` : 'Nothing traced for this place and decade yet';
  $('trackList').innerHTML = DOMPurify.sanitize(songs.map((track, index) => {
    const selected = index === state.trackIndex;
    const playing = selected && state.isPlaying;
    const loading = selected && (state.audioStatus === 'loading' || state.audioStatus === 'buffering') && !playing;
    const art = safeURL(track.artwork);
    return `<li><button class="song-card ${selected ? 'playing' : ''}" data-track="${index}" aria-label="${playing ? 'Pause' : 'Play'} ${escapeHTML(track.title)} by ${escapeHTML(track.artist)}"><span class="song-art">${art ? `<img src="${escapeHTML(art)}" alt="" width="160" height="160" loading="lazy" />` : `<span class="art-year">${track.year}</span>`}<span class="song-state">${playing ? '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>' : loading ? '<span class="loader" aria-hidden="true"></span>' : icon('play')}</span></span><span class="song-title">${escapeHTML(track.title)}</span><span class="song-artist">${escapeHTML(track.artist)} · ${track.year}</span></button></li>`;
  }).join(''));
}

function renderSavedButton() {
  const saved = state.saved.some((item) => item.key === `${state.country}-${state.decade}`);
  const button = $('saveDiscovery');
  button.setAttribute('aria-pressed', String(saved));
  button.setAttribute('aria-label', saved ? 'Remove this saved discovery' : 'Save this discovery');
  button.querySelector('span').textContent = saved ? 'Saved' : 'Save';
  button.querySelector('use').setAttribute('href', `${ICONS}#${saved ? 'heart-fill' : 'heart'}`);
}

// ---------------------------------------------------------------- beyond the music: sourced stories
function renderStories() {
  const meta = metaFor();
  const note = noteFor(state.country, state.decade);
  const songs = songsFor(state.country, state.decade);
  $('storiesSub').textContent = `${displayCountry()} in the ${state.decade}s`;
  const source = (s) => (s && safeURL(s.url) ? `<a class="story-source" href="${escapeHTML(s.url)}" target="_blank" rel="noreferrer">Source: ${escapeHTML(s.title)}</a>` : '');
  const cards = [
    { title: `The ${state.decade}s here`, lead: note ? note.text : 'Not yet researched for this place.', body: note ? (note.more || '') : 'This decade has no sourced note for this place yet. The archive leaves the gap visible rather than guessing.', foot: note ? source(note.source) : '' },
    { title: displayCountry(), lead: meta.overview, body: meta.genres.length ? `Genres to listen for: ${meta.genres.join(', ')}. Artists to trace: ${meta.artists.join(', ')}.` : '', foot: '' },
    { title: `The ${state.decade}s everywhere`, lead: DECADE_CONTEXT[state.decade], body: 'A note on the decade across the whole archive, not a claim about any one country.', foot: `<a class="story-source" href="https://en.wikipedia.org/wiki/${encodeURIComponent(`${state.decade}s_in_music`)}" target="_blank" rel="noreferrer">Source: ${state.decade}s in music, Wikipedia</a>` },
    { title: 'How songs are chosen', lead: `${songs.length} recording${songs.length === 1 ? '' : 's'} listed for this place and decade.`, body: state.songsMeta ? `${state.songsMeta.rule} Previews, artwork and dates come from the ${state.songsMeta.source}, checked ${state.songsMeta.built}. Some early recordings are public archive files, listed with the year the archive gives.` : '', foot: '' },
  ];
  $('storyGrid').innerHTML = DOMPurify.sanitize(cards.map((card, index) => `<details class="story" ${index === 0 ? 'open' : ''}><summary><span class="story-title">${escapeHTML(card.title)}</span>${icon('chevron-down', 'ui-icon story-chevron')}</summary><p class="story-lead">${escapeHTML(card.lead)}</p>${card.body ? `<p class="story-body">${escapeHTML(card.body)}</p>` : ''}${card.foot}</details>`).join(''));
}

// ---------------------------------------------------------------- comparison
function renderCompare() {
  const options = (selected) => [...FEATURED, ...Object.keys(COUNTRY_META).filter((name) => !FEATURED.includes(name))].map((name) => `<option value="${escapeHTML(name)}" ${name === selected ? 'selected' : ''}>${escapeHTML(displayCountry(name))}</option>`).join('');
  const decades = (selected) => DECADES.map((decade) => `<option value="${decade}" ${decade === selected ? 'selected' : ''}>${decade}s</option>`).join('');
  $('compareGrid').innerHTML = DOMPurify.sanitize(state.compare.map((side, slot) => {
    const meta = metaFor(side.country);
    const note = noteFor(side.country, side.decade);
    const songs = songsFor(side.country, side.decade);
    const list = songs.length
      ? `<ol class="compare-songs">${songs.slice(0, 3).map((song, index) => { const playing = state.isPlaying && state.tracks[state.trackIndex]?.id === song.id; return `<li><button data-compare-play="${slot}:${index}" aria-label="${playing ? 'Pause' : 'Play'} ${escapeHTML(song.title)}">${icon(playing ? 'pause' : 'play')}<span><strong>${escapeHTML(song.title)}</strong><small>${escapeHTML(song.artist)} · ${song.year}</small></span></button></li>`; }).join('')}</ol>`
      : '<p class="compare-empty">No recordings traced for this pairing yet.</p>';
    return `<article class="compare-side"><div class="compare-pickers"><label><span>Place</span><select data-compare-country="${slot}">${options(side.country)}</select></label><label><span>Decade</span><select data-compare-decade="${slot}">${decades(side.decade)}</select></label></div><h3 class="compare-name">${escapeHTML(displayCountry(side.country))}<em>${side.decade}s</em></h3><p class="compare-note">${escapeHTML(note ? note.text : (meta.archivePending ? meta.overview : DECADE_CONTEXT[side.decade]))}</p><p class="compare-genres">${escapeHTML(meta.genres.join(' · ') || 'Genres pending')}</p>${list}</article>`;
  }).join('<div class="compare-axis" aria-hidden="true"><span>and</span></div>'));
}

function renderAll({ animate = false } = {}) {
  state.tracks = songsFor(state.country, state.decade).map((song) => toTrack(song, state.country, state.decade));
  if (state.roomIndex >= state.tracks.length) state.roomIndex = 0;
  renderCarousel(); renderPanels(animate); renderRoom(); renderTracks(); renderSavedButton(); renderStories();
  document.title = `Periodify — ${displayCountry()} in the ${state.decade}s`;
}

function renderArchiveStats() {
  const traced = Object.values(state.songs).reduce((sum, decades) => sum + Object.values(decades).reduce((n, list) => n + list.length, 0), 0);
  $('archiveStats').textContent = traced ? `${traced} recordings traced across ${DECADES.length} decades. Every other country is selectable on the globe.` : `${DECADES.length} decades, 1900 to now. Every country is selectable on the globe.`;
  $('introPlaces').textContent = `${FEATURED.length} places traced · ${DECADES.length} decades`;
}

// ---------------------------------------------------------------- globe
function initGlobe() {
  return (async () => {
    try {
      const [{ feature }, { geoContains, geoCentroid }, world] = await Promise.all([
        import(TOPO_URL), import(GEO_URL),
        fetch(WORLD_URL).then((response) => { if (!response.ok) throw new Error(`Country data request failed (${response.status})`); return response.json(); }),
      ]);
      geo = { geoContains, geoCentroid };
      state.countriesGeo = feature(world, world.objects.countries).features;
      const markers = Object.entries(COUNTRY_META).map(([id, meta]) => ({ id, lat: meta.lat, lon: meta.lng, color: FEATURED.includes(id) ? 0xc8a96e : 0x8d8676 }));
      earth = createGlobe($('globe'), {
        texturePath: './assets/globe/textures/',
        markers,
        maxPixelRatio: 1.75,
        atmosphere: true,
        atmosphereStrength: 0.32,
        initialView: { lat: 24, lon: 8 },
        onReady: () => { state.globeReady = true; setStatus('Earth online', 'online'); },
        onHover: handleGlobeHover,
        onFrame: () => { if (state.panelsOpen) drawLeader(); },
        onPick: ({ lat, lon }) => {
          const country = findCountryAt(lat, lon);
          if (country) selectCountry(country.properties.name, { coords: { lat, lng: lon }, anchor: { lat, lng: lon } });
        },
      });
      await earth.ready();
      $('globeWrap').classList.remove('globe-fallback');
      const meta = metaFor();
      flyToPlace(meta.lat, meta.lng, 0);
      earth.setActiveMarker(matchCountry(state.country));
      // draw a couple of frames so textures are on the GPU, then rest while the opening scene covers the Earth
      requestAnimationFrame(() => requestAnimationFrame(syncGlobeRunning));
    } catch (error) {
      $('globeWrap').classList.add('globe-fallback');
      $('globe').innerHTML = '<div class="fallback-earth"><span>The Earth could not load.<br />The listed places and search still work.</span></div>';
      setStatus('Earth unavailable', 'offline');
      console.warn('Periodify globe unavailable:', error);
    }
  })();
}
// threshold.js reports whether the globe is behind the opening scene; no point rendering it there
// ...and neither is there any once the atlas has scrolled out of view
let atlasOnScreen = true;
function syncGlobeRunning() {
  if (!earth || !state.globeReady) return;
  if (window.periodifyThreshold?.globeVisible === false || !atlasOnScreen) earth.pause(); else earth.resume();
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { atlasOnScreen = entry.isIntersecting; syncGlobeRunning(); }).observe(document.querySelector('.atlas'));
}
document.addEventListener('periodify:globe-visibility', syncGlobeRunning);
function setStatus(text, mode) { $('appStatus').textContent = text; document.body.classList.toggle('earth-online', mode === 'online'); document.body.classList.toggle('earth-offline', mode === 'offline'); }
// Keep the camera tilt modest so high-latitude places sit above centre instead of turning the pole toward the viewer.
const VIEW_TILT_LIMIT = 25;
function flyToPlace(lat, lng, duration) { earth?.flyTo(Math.max(-VIEW_TILT_LIMIT, Math.min(VIEW_TILT_LIMIT, lat)), lng, { duration, zoom: 1.08 }); }
const findCountryAt = (lat, lon) => (geo ? state.countriesGeo.find((candidate) => geo.geoContains(candidate, [lon, lat])) : null);

// Hover names the country under the pointer; throttled to one lookup per frame.
let hoverPoint = null; let hoverFrame = 0; let hoverName = '';
function handleGlobeHover(point) {
  hoverPoint = point;
  if (hoverFrame) return;
  hoverFrame = requestAnimationFrame(() => {
    hoverFrame = 0;
    const country = hoverPoint ? findCountryAt(hoverPoint.lat, hoverPoint.lon) : null;
    const name = country ? displayCountry(matchCountry(country.properties.name) || country.properties.name) : '';
    if (name === hoverName) return;
    hoverName = name;
    $('globeHint').textContent = name ? `${name} · click to open` : 'Drag to turn the Earth · click a country';
    $('globeCaption').classList.toggle('is-hovering', Boolean(name));
  });
}

function normalizeCountry(name = '') { return name.toLowerCase().replace(/\s+of\s+america$/, '').replace(/\s+/g, ' ').trim(); }
function matchCountry(name) {
  if (COUNTRY_META[name]) return name;
  if (COUNTRY_ALIASES[name]) return COUNTRY_ALIASES[name];
  const normalized = normalizeCountry(name);
  return Object.keys(COUNTRY_META).find((key) => normalizeCountry(key) === normalized) || null;
}

function resetPlaybackForContext() {
  if (state.isPlaying || state.trackIndex >= 0) playback.reset();
  state.trackIndex = -1; state.roomIndex = 0;
  $('playerTitle').textContent = 'Choose a song';
  $('playerArtist').textContent = '30-second previews';
  $('albumArt').style.backgroundImage = '';
}

function selectCountry(name, { coords = null, anchor = null, announce = true, open = true } = {}) {
  const matched = matchCountry(name) || name;
  const changed = matched !== state.country;
  state.country = matched;
  let target = coords;
  if (!COUNTRY_META[matched] && !target && geo) {
    const polygon = state.countriesGeo.find((item) => normalizeCountry(item.properties.name) === normalizeCountry(matched));
    if (polygon) { const [lng, lat] = geo.geoCentroid(polygon); target = { lat, lng }; }
  }
  state.countryCoords = COUNTRY_META[matched] ? null : target;
  if (!target && COUNTRY_META[matched]) target = { lat: COUNTRY_META[matched].lat, lng: COUNTRY_META[matched].lng };
  state.anchor = anchor || target;
  if (changed) resetPlaybackForContext();
  if (open) state.panelsOpen = true;
  leaderDrawn = false;
  renderAll({ animate: changed || open });
  if (target) flyToPlace(target.lat, target.lng, reducedMotion ? 0 : 1.2);
  if (earth) earth.setActiveMarker(COUNTRY_META[matched] ? matched : null);
  if (announce && changed && !state.panelsOpen) showToast(`Now in ${displayCountry()}`);
}

function selectDecade(decade) {
  if (decade === state.decade) return;
  state.decade = decade;
  resetPlaybackForContext();
  renderAll({ animate: false });
}

// ---------------------------------------------------------------- playback
function loadTrack(index) {
  const track = state.tracks[index]; if (!track) return;
  state.trackIndex = index; state.roomIndex = index; state.currentTime = 0; state.duration = 0; state.isPlaying = false;
  $('player').dataset.status = ''; // so the status line is rewritten for this track's source
  playback.load(track);
  $('playerTitle').textContent = track.title;
  $('playerArtist').textContent = `${track.artist} · ${track.year}`;
  const art = safeURL(track.artwork);
  $('albumArt').style.backgroundImage = art ? `url("${art}")` : '';
  renderTracks(); renderRoom(); updatePlayerUI();
}
function playTrack(index = state.trackIndex) {
  const target = index < 0 ? state.roomIndex : index;
  if (!state.tracks[target]) return;
  if (target !== state.trackIndex) loadTrack(target);
  startWaveform();
  playback.play();
}
function pauseTrack() { playback.pause(); }
function nextTrack(step = 1) { if (!state.tracks.length) return; const next = state.trackIndex < 0 ? 0 : (state.trackIndex + step + state.tracks.length) % state.tracks.length; playTrack(next); }
// play a song from another place or decade (comparison, search): the app moves there first
function playElsewhere(country, decade, songIndex) {
  if (country !== state.country) selectCountry(country, { open: false, announce: false });
  if (decade !== state.decade) selectDecade(decade);
  const track = state.tracks[songIndex];
  if (!track) return;
  if (state.trackIndex === songIndex && state.isPlaying) pauseTrack(); else playTrack(songIndex);
}

const STATUS_TEXT = { idle: 'Apple Music preview', loading: 'Loading…', buffering: 'Buffering…', playing: 'Playing · 30-second preview', paused: 'Paused · 30-second preview', error: 'Couldn’t load this preview. Press play to retry.' };
let lastPlayIcon = '';
function updatePlayerUI() {
  const player = $('player');
  const playIcon = state.isPlaying ? 'pause' : 'play';
  if (playIcon !== lastPlayIcon) { // only touch the icons when play state flips, not on every timeupdate
    $('playButton').querySelector('use').setAttribute('href', `${ICONS}#${playIcon}`);
    $('playButton').setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');
    $('listenButton').querySelector('use').setAttribute('href', `${ICONS}#${playIcon}`);
    $('listenButton').querySelector('span').textContent = state.isPlaying ? 'Pause' : 'Play';
    lastPlayIcon = playIcon;
  }
  $('currentTime').textContent = formatTime(state.currentTime);
  $('duration').textContent = formatTime(state.duration);
  const fill = state.duration ? (state.currentTime / state.duration) * 100 : 0;
  const progress = $('progress');
  if (document.activeElement !== progress || !progress.matches(':active')) progress.value = fill;
  progress.style.setProperty('--fill', `${fill}%`);
  player.classList.toggle('has-track', state.trackIndex >= 0);
  if (player.dataset.status !== state.audioStatus) {
    player.dataset.status = state.audioStatus;
    const source = state.tracks[state.trackIndex]?.source;
    const text = STATUS_TEXT[state.audioStatus] || '';
    $('playerStatus').textContent = source ? text.replace('30-second preview', 'archive recording').replace('Apple Music preview', source) : text;
  }
}
function syncVolumeFill() { const volume = $('volume'); volume.style.setProperty('--fill', `${Number(volume.value) * 100}%`); }

// ---------------------------------------------------------------- waveform: drawn from the sound actually playing
let waveCtx = null, analyser = null, waveData = null, waveFrame = 0;
function startWaveform() {
  if (!waveCtx && (window.AudioContext || window.webkitAudioContext)) {
    try {
      waveCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = waveCtx.createMediaElementSource(audio);
      analyser = waveCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser); analyser.connect(waveCtx.destination);
      waveData = new Uint8Array(analyser.frequencyBinCount);
    } catch (error) { console.warn('Waveform unavailable:', error); waveCtx = null; }
  }
  waveCtx?.resume?.();
  if (!waveFrame) waveFrame = requestAnimationFrame(drawWave);
}
function drawWave() {
  waveFrame = 0;
  const canvas = $('waveform');
  const size = canvas.clientWidth;
  if (!size) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(size * dpr)) { canvas.width = canvas.height = Math.round(size * dpr); }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  const c = size / 2, inner = size * 0.36, bars = 96;
  if (analyser && state.isPlaying && !reducedMotion) analyser.getByteFrequencyData(waveData);
  g.strokeStyle = 'rgba(233, 225, 210, 0.42)';
  g.lineWidth = 1.4;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < bars; i++) {
    const value = state.isPlaying && waveData ? waveData[Math.floor((i < bars / 2 ? i : bars - i) * 0.9)] / 255 : 0;
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
    const length = 3 + value * size * 0.11;
    g.moveTo(c + Math.cos(angle) * inner, c + Math.sin(angle) * inner);
    g.lineTo(c + Math.cos(angle) * (inner + length), c + Math.sin(angle) * (inner + length));
  }
  g.stroke();
  if (state.isPlaying) waveFrame = requestAnimationFrame(drawWave);
}

// ---------------------------------------------------------------- views
const SECTION_FOR_VIEW = { eras: 'decadeArchive', explore: 'exploreContent', compare: 'compare' };
function setView(view) {
  state.activeView = view;
  setNavActive(view);
  $('searchPanel').hidden = view !== 'search';
  $('savedPanel').hidden = view !== 'saved';
  if (view === 'search') { $('searchInput').value = ''; renderSearch(''); requestAnimationFrame(() => $('searchInput').focus()); }
  if (view === 'saved') { renderSaved(); requestAnimationFrame(() => $('closeSaved').focus()); }
}
function scrollToSection(id) { const el = $(id); el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }); if (el.tabIndex >= 0 || el.hasAttribute('tabindex')) el.focus({ preventScroll: true }); }
function scrollToContext() { scrollToSection('exploreContent'); }
// "top" of the app is the end of the opening runway; the very top of the page is the opening itself
function appTop() { return window.periodifyThreshold?.appTop() ?? 0; }
function scrollToTop() { window.scrollTo({ top: appTop(), behavior: reducedMotion ? 'auto' : 'smooth' }); }
function scrollToOpening() { window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }); }

function openDiscovery(country, decade) {
  state.decade = decade;
  setView('home');
  selectCountry(country, { announce: false });
  scrollToTop();
}

function renderSaved() {
  const content = $('savedContent');
  if (!state.saved.length) { content.innerHTML = '<p class="saved-content-empty">No discoveries saved yet.<span>When a place and decade stay with you, save them from the listening room.</span></p>'; return; }
  content.innerHTML = DOMPurify.sanitize(`<div class="saved-list">${state.saved.map((item) => `<div class="saved-item"><div><strong>${escapeHTML(displayCountry(item.country))} · ${item.decade}s</strong><small>${escapeHTML(item.genres)}</small></div><button data-open-saved="${escapeHTML(item.key)}"><span>Open</span>${icon('arrow-right')}</button></div>`).join('')}</div>`);
  content.querySelectorAll('[data-open-saved]').forEach((button) => button.addEventListener('click', () => {
    const item = state.saved.find((saved) => saved.key === button.dataset.openSaved);
    if (item) openDiscovery(item.country, item.decade);
  }));
}

function toggleSave() {
  const key = `${state.country}-${state.decade}`;
  const index = state.saved.findIndex((item) => item.key === key);
  if (index >= 0) { state.saved.splice(index, 1); showToast('Discovery removed'); }
  else { const meta = metaFor(); state.saved.push({ key, country: state.country, decade: state.decade, genres: meta.genres.length ? meta.genres.join(' · ') : 'Notes pending' }); showToast('Discovery saved'); }
  saveSaved(); renderSavedButton();
}

function renderSearch(query) {
  const normalized = query.trim().toLowerCase();
  const results = [];
  if (normalized) {
    Object.entries(COUNTRY_META).forEach(([country, meta]) => {
      const haystack = [country, meta.display || '', meta.short || '', meta.region || '', ...meta.artists, ...meta.genres].join(' ').toLowerCase();
      if (haystack.includes(normalized)) results.push({ type: 'country', label: meta.display || country, sub: `${meta.region} · ${meta.genres.join(', ')}`, value: country });
    });
    Object.entries(state.songs).forEach(([country, decades]) => Object.entries(decades).forEach(([decade, songs]) => songs.forEach((song, index) => {
      if (`${song.title} ${song.artist}`.toLowerCase().includes(normalized)) results.push({ type: 'song', label: `${song.title} — ${song.artist}`, sub: `${displayCountry(country)} · ${song.year}`, value: `${country}|${decade}|${index}` });
    })));
    DECADES.forEach((decade) => { if (`${decade}s`.includes(normalized)) results.push({ type: 'decade', label: `The ${decade}s`, sub: DECADE_CONTEXT[decade], value: decade }); });
  }
  const box = $('searchResults');
  box.innerHTML = DOMPurify.sanitize(!normalized ? '<p class="search-hint">Search by country, artist, song, genre or decade. Try “Japan”, “Lata” or “1970”.</p>'
    : results.length ? results.slice(0, 10).map((result) => `<button class="search-result" data-search-type="${result.type}" data-search-value="${escapeHTML(result.value)}"><span><strong>${escapeHTML(result.label)}</strong><small>${escapeHTML(result.sub)}</small></span>${icon('arrow-right')}</button>`).join('')
      : '<p class="search-hint">Nothing in this part of the archive yet.</p>');
  box.querySelectorAll('[data-search-type]').forEach((button) => button.addEventListener('click', () => {
    const { searchType: type, searchValue: value } = button.dataset;
    setView('home');
    if (type === 'country') { selectCountry(value); scrollToTop(); }
    else if (type === 'decade') { selectDecade(Number(value)); scrollToSection('decadeArchive'); }
    else { const [country, decade, index] = value.split('|'); playElsewhere(country, Number(decade), Number(index)); scrollToContext(); }
  }));
}

// ---------------------------------------------------------------- events
function bindEvents() {
  $('homeButton').addEventListener('click', () => { setView('home'); scrollToOpening(); });
  $('aboutButton').addEventListener('click', () => $('aboutDialog').showModal());
  $('closeAbout').addEventListener('click', () => $('aboutDialog').close());
  $('aboutDialog').addEventListener('click', (event) => { if (event.target === $('aboutDialog')) $('aboutDialog').close(); });
  document.querySelectorAll('.nav-item').forEach((item) => item.addEventListener('click', () => {
    const view = item.dataset.view;
    if (SECTION_FOR_VIEW[view]) { setView('home'); setNavActive(view); scrollToSection(SECTION_FOR_VIEW[view]); return; }
    setView(view);
    if (view === 'home') scrollToTop();
  }));
  $('atlasPlaces').addEventListener('click', (event) => {
    const button = event.target.closest('[data-place]'); if (!button) return;
    selectCountry(button.dataset.place);
    // where the list sits below the Earth, bring the Earth and its notes back into view
    if (stackedAtlas.matches) $('globeWrap').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
  $('closePanels').addEventListener('click', closePanels);
  $('changeEra').addEventListener('click', () => { setNavActive('eras'); scrollToSection('decadeArchive'); });
  $('closeSaved').addEventListener('click', () => setView('home'));
  $('closeSearch').addEventListener('click', () => setView('home'));
  $('searchInput').addEventListener('input', (event) => renderSearch(event.target.value));
  $('listenButton').addEventListener('click', () => (state.isPlaying ? pauseTrack() : playTrack()));
  $('readContext').addEventListener('click', () => { setNavActive('explore'); scrollToContext(); });
  $('roomPlay').addEventListener('click', () => { const playingRoom = state.isPlaying && state.trackIndex === state.roomIndex; if (playingRoom) pauseTrack(); else playTrack(state.roomIndex); });
  $('saveDiscovery').addEventListener('click', toggleSave);
  $('trackList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-track]'); if (!button) return;
    const index = Number(button.dataset.track);
    if (index === state.trackIndex && state.isPlaying) pauseTrack(); else playTrack(index);
  });
  $('compareGrid').addEventListener('change', (event) => {
    const el = event.target;
    if (el.dataset.compareCountry !== undefined) state.compare[Number(el.dataset.compareCountry)].country = el.value;
    if (el.dataset.compareDecade !== undefined) state.compare[Number(el.dataset.compareDecade)].decade = Number(el.value);
    renderCompare();
  });
  $('compareGrid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-compare-play]'); if (!button) return;
    const [slot, index] = button.dataset.comparePlay.split(':').map(Number);
    const side = state.compare[slot];
    playElsewhere(side.country, side.decade, index);
  });
  $('playButton').addEventListener('click', () => (state.isPlaying ? pauseTrack() : playTrack()));
  $('previousTrack').addEventListener('click', () => nextTrack(-1));
  $('nextTrack').addEventListener('click', () => nextTrack(1));
  $('progress').addEventListener('input', (event) => { event.target.style.setProperty('--fill', `${event.target.value}%`); playback.seek(Number(event.target.value) / 100); });
  $('volume').addEventListener('input', (event) => { state.volume = Number(event.target.value); playback.setVolume(state.volume); syncVolumeFill(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { if ($('aboutDialog').open) return; if (state.activeView === 'search' || state.activeView === 'saved') setView('home'); else if (state.panelsOpen) closePanels(); }
    const tag = document.activeElement?.tagName;
    if (event.key === ' ' && state.trackIndex >= 0 && !['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'SUMMARY', 'A'].includes(tag) && !$('aboutDialog').open) { event.preventDefault(); state.isPlaying ? pauseTrack() : playTrack(); }
  });
  window.addEventListener('resize', () => { if (state.panelsOpen) drawLeader(); });
  // highlight the section on screen in the nav
  if ('IntersectionObserver' in window) {
    const sections = [['home', document.querySelector('.atlas')], ['eras', $('decadeArchive')], ['explore', $('exploreContent')], ['compare', $('compare')]];
    // a section is current while it crosses the middle of the screen, however tall it is
    const observer = new IntersectionObserver((entries) => {
      if (state.activeView === 'search' || state.activeView === 'saved') return;
      const visible = entries.find((entry) => entry.isIntersecting);
      if (visible) setNavActive(sections.find(([, el]) => el === visible.target)[0]);
    }, { rootMargin: '-50% 0px -50% 0px' });
    sections.forEach(([, el]) => observer.observe(el));
  }
}
function setNavActive(view) {
  state.activeView = view;
  document.querySelectorAll('.nav-item').forEach((item) => {
    const active = item.dataset.view === view;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  });
}

async function loadArchive() {
  const get = (url) => fetch(url).then((response) => (response.ok ? response.json() : null)).catch(() => null);
  const [songs, notes] = await Promise.all([get('./data/songs.json'), get('./data/notes.json')]);
  if (songs?.songs) { state.songs = songs.songs; state.songsMeta = songs.meta; }
  if (notes?.notes) state.notes = notes.notes;
  renderArchiveStats();
  renderAll();
  renderCompare();
}

buildCarousel();
bindEvents();
playback.setVolume(state.volume);
syncVolumeFill();
renderArchiveStats();
renderAll();
renderCompare();
updatePlayerUI();
drawWave();
loadArchive();
initGlobe();
