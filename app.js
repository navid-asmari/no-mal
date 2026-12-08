'use strict';
// Routes: #/  ->  artist list
//         #/<artist-id>  ->  artist page (first song opens)
//         #/<artist-id>/<song-id>  ->  a specific song
const $ = id => document.getElementById(id);
const homeView = $('home-view');
const artistView = $('artist-view');
const grid = $('artist-grid');
const list = $('song-list');
const view = $('song-view');
const search = $('search');
const status = $('status');
const subtitle = $('subtitle');

let artists = [];
let current = null;      // current artist
let selectedId = null;   // current song id
let requestNumber = 0;

const enc = encodeURIComponent;
// Right-to-left scripts: Arabic, Hebrew, Persian, Urdu
const RTL_LANGS = ['ar', 'he', 'fa', 'ur'];
const isRtl = lang => RTL_LANGS.includes((lang || '').split('-')[0]);

function message(text, error = false) {
  view.replaceChildren();
  const p = document.createElement('p');
  p.className = error ? 'error' : 'muted';
  p.textContent = text;
  view.append(p);
}

function renderHome() {
  grid.replaceChildren();
  for (const artist of artists) {
    const a = document.createElement('a');
    a.className = 'artist-card';
    a.href = '#/' + enc(artist.id);
    const name = document.createElement('h2');
    name.textContent = artist.name;
    const meta = document.createElement('p');
    const n = artist.songs.length;
    meta.textContent = artist.language + ' · ' + (n ? n + (n === 1 ? ' song' : ' songs') : 'coming soon');
    a.append(name, meta);
    grid.append(a);
  }
}

function renderList() {
  list.replaceChildren();
  const query = search.value.trim().toLocaleLowerCase();
  for (const song of current.songs) {
    if (!song.title.toLocaleLowerCase().includes(query)) continue;
    const a = document.createElement('a');
    a.className = 'song-link' + (song.id === selectedId ? ' active' : '');
    a.href = '#/' + enc(current.id) + '/' + enc(song.id);
    a.textContent = song.title;
    list.append(a);
  }
  if (!list.children.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = current.songs.length ? 'No matching songs.' : 'No songs yet.';
    list.append(p);
  }
}

function lyricsOnly(text) {
  // TXT format: title, artist credit ("by …"), blank line, lyrics.
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length >= 3 && /^by\s+/i.test(lines[1].trim())) {
    return lines.slice(3).join('\n').trim();
  }
  return lines.slice(1).join('\n').trim();
}

function alignedLyrics(origText, enText, artist) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lyrics-panel';
  const grid = document.createElement('div');
  grid.className = 'lyrics-grid';
  for (const [label, lang] of [[artist.language, artist.lang], ['English', 'en']]) {
    const heading = document.createElement('h3');
    heading.textContent = label;
    heading.className = 'lyrics-column-heading';
    if (lang) heading.lang = lang;
    if (isRtl(lang)) heading.dir = 'rtl';
    grid.append(heading);
  }
  const oLines = lyricsOnly(origText).split('\n');
  const eLines = lyricsOnly(enText).split('\n');
  for (let i = 0; i < Math.max(oLines.length, eLines.length); i++) {
    for (const [line, lang] of [[oLines[i] || '', artist.lang], [eLines[i] || '', 'en']]) {
      const cell = document.createElement('div');
      cell.className = 'lyric-line' + (!line.trim() ? ' stanza-gap' : '');
      if (lang) cell.lang = lang;
      if (isRtl(lang)) cell.dir = 'rtl';
      cell.textContent = line || ' ';
      grid.append(cell);
    }
  }
  wrapper.append(grid);
  return wrapper;
}

async function showSong(song) {
  selectedId = song.id;
  renderList();
  const id = ++requestNumber;
  const artist = current;
  const base = 'artists/' + enc(artist.id) + '/songs/';
  message('Loading lyrics…');
  try {
    const [oRes, eRes] = await Promise.all([fetch(base + enc(song.original)), fetch(base + enc(song.en))]);
    if (!oRes.ok || !eRes.ok) throw new Error('One or more lyric files could not be loaded.');
    const [orig, en] = await Promise.all([oRes.text(), eRes.text()]);
    if (id !== requestNumber) return;
    const heading = document.createElement('header');
    heading.className = 'song-heading';
    const h2 = document.createElement('h2');
    h2.textContent = song.title;
    const by = document.createElement('p');
    by.textContent = 'by ' + artist.name;
    heading.append(h2, by);
    view.replaceChildren(heading, alignedLyrics(orig, en, artist));
    document.title = song.title + ' — ' + artist.name + ' — Nomal!';
  } catch (error) {
    if (id === requestNumber) message(error.message, true);
  }
}

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const artist = artists.find(a => a.id === parts[0]);

  if (!artist) {
    current = null;
    homeView.hidden = false;
    artistView.hidden = true;
    subtitle.textContent = 'Song lyrics with English translations';
    document.title = 'Nomal! — Song Lyrics';
    renderHome();
    return;
  }

  homeView.hidden = true;
  artistView.hidden = false;
  subtitle.textContent = artist.name + ' — ' + artist.language + ' lyrics and English translations';
  if (current !== artist) {
    current = artist;
    selectedId = null;
    search.value = '';
  }
  const song = artist.songs.find(s => s.id === parts[1]) || artist.songs[0];
  if (song) {
    if (song.id !== selectedId || view.querySelector('.error')) showSong(song);
    else renderList();
  } else {
    selectedId = null;
    renderList();
    document.title = artist.name + ' — Nomal!';
    message('No songs yet — coming soon.');
  }
}

search.addEventListener('input', () => current && renderList());
window.addEventListener('hashchange', route);

(async function initialize() {
  try {
    const response = await fetch('artists/index.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Cannot load artists/index.json.');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Invalid artist index.');
    artists = data.filter(a => typeof a.id === 'string' && Array.isArray(a.songs));
    status.hidden = true;
    route();
  } catch (error) {
    status.className = 'error';
    status.textContent = error.message + ' Preview through a local web server, not file://.';
  }
})();
