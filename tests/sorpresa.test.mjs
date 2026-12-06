// La canción sorpresa y el botón "Visita Adfay" (js/sorpresa.js). Las reglas musicales de la canción
// (duración, vueltas, instrumentos de una voz...) las revisa songs.test.mjs, que recorre todas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SONGS, windowSeconds, questionCount } from '../js/songs.js';
import { SORPRESA_SONG, SORPRESA_KEY, VISIT_URL, isUnlocked, unlock, playable, pendingCelebration, markShown } from '../js/sorpresa.js';
import { coverSVG } from '../js/covers.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// localStorage de mentiras (cuenta cuántas veces se escribe)
function fakeStorage(init = {}) {
  const data = { ...init };
  return {
    writes: 0,
    getItem: (k) => (k in data ? data[k] : null),
    setItem(k, v) {
      this.writes += 1;
      data[k] = String(v);
    },
    data,
  };
}
const params = (q = '') => new URLSearchParams(q);

test('hay una sola canción sorpresa, al final de la lista, y es la de sorpresa.js', () => {
  const surprises = SONGS.filter((s) => s.surprise);
  assert.equal(surprises.length, 1);
  assert.equal(surprises[0].id, SORPRESA_SONG);
  assert.equal(SONGS.at(-1), surprises[0], 'la sorpresa va al final (pista extra)');
});

test('la sorpresa es nueva: no repite la melodía, los acordes ni el título de otra canción', () => {
  const s = SONGS.find((x) => x.surprise);
  const notes = (song) => JSON.stringify(song.melody.map((bar) => bar.map(([b, n]) => [b, n])));
  for (const o of SONGS.filter((x) => x !== s)) {
    assert.notEqual(s.title, o.title);
    assert.notEqual(notes(s), notes(o), `melodía igual a ${o.id}`);
    assert.notDeepEqual(s.chords, o.chords, `acordes iguales a ${o.id}`);
  }
  assert.equal(s.lift ?? 2, 2, 'sube de tono en el último tercio, como las demás originales');
});

test('la sorpresa dura lo mismo que las demás (entre 2.3 y 3.3 minutos de preguntas)', () => {
  const s = SONGS.find((x) => x.surprise);
  const min = (questionCount(s) * windowSeconds(s)) / 60;
  assert.ok(min >= 2.3 && min <= 3.3, `${min.toFixed(2)} min`);
});

test('el gancho deletrea ADFAY en Morse (punto = semicorchea, raya = corchea)', () => {
  const s = SONGS.find((x) => x.surprise);
  const MORSE = { '.-': 'A', '-..': 'D', '..-.': 'F', '-.--': 'Y' };
  for (const start of [8, 12]) {
    // las notas de los dos compases en pulsos corridos: [inicio, duración]
    const ev = [...s.melody[start].map(([b, , d]) => [b, d]), ...s.melody[start + 1].map(([b, , d]) => [b + 4, d])];
    let word = '';
    let letter = '';
    ev.forEach(([b, d], i) => {
      // se oye corta (punto) o larga (raya); si la siguiente tarda más que su casilla, acabó la letra
      const sym = d >= 0.4 ? '-' : '.';
      const slot = sym === '-' ? 0.5 : 0.25;
      const next = i + 1 < ev.length ? ev[i + 1][0] : Infinity;
      letter += sym;
      if (next - b > slot + 1e-9) {
        word += MORSE[letter] || '?';
        letter = '';
      }
    });
    assert.equal(word, 'ADFAY', `compases ${start} y ${start + 1}`);
  }
});

test('la sorpresa tiene portada, y el disco con candado también', () => {
  const blank = coverSVG('no-existe');
  for (const s of SONGS) assert.notEqual(coverSVG(s.id), blank, `${s.id} sin portada`);
  assert.notEqual(coverSVG('sorpresa'), blank);
});

test('la sorpresa tiene su ropa, su baile y su antro', () => {
  const band = read('js/band.js');
  const club = read('js/club.js');
  assert.match(band, new RegExp(`^ {2}${SORPRESA_SONG}: \\{ shirts:`, 'm'));
  assert.match(band, new RegExp(`${SORPRESA_SONG}: 'electro'`));
  assert.match(club, new RegExp(`^ {2}${SORPRESA_SONG}: \\{ palette:`, 'm'));
});

test('con candado hasta que se desbloquea; ?sorpresa=1 la muestra sin guardar nada', () => {
  const st = fakeStorage();
  assert.equal(isUnlocked(st, params()), false);
  assert.equal(isUnlocked(st, params('?sorpresa=1')), true);
  assert.equal(isUnlocked(st, params('?sorpresa=0')), false);
  assert.equal(st.writes, 0, '?sorpresa=1 no guarda');
  assert.equal(isUnlocked(null, params()), false);
});

test('el desbloqueo se guarda y se cobra una sola vez', () => {
  const st = fakeStorage();
  assert.equal(unlock(st, new Date('2026-12-06T12:00:00Z')), true, 'el primer clic celebra');
  assert.equal(st.writes, 1);
  assert.equal(isUnlocked(st, params()), true);
  assert.deepEqual(JSON.parse(st.data[SORPRESA_KEY]), { at: '2026-12-06T12:00:00.000Z', shown: false });
  for (let i = 0; i < 3; i++) assert.equal(unlock(st), false, 'los demás clics solo abren Adfay');
  assert.equal(st.writes, 1, 'no se vuelve a guardar');
});

test('si no se alcanzó a ver la celebración, queda pendiente una sola vez', () => {
  const st = fakeStorage();
  assert.equal(pendingCelebration(st), false);
  unlock(st);
  assert.equal(pendingCelebration(st), true);
  markShown(st);
  assert.equal(pendingCelebration(st), false);
  const writes = st.writes;
  markShown(st);
  assert.equal(st.writes, writes, 'ya vista: no vuelve a escribir');
  assert.equal(unlock(st), false);
  // lo que guardaba una versión sin "shown" cuenta como ya vista
  assert.equal(pendingCelebration(fakeStorage({ [SORPRESA_KEY]: '{"at":"x"}' })), false);
});

test('sin almacenamiento (modo privado estricto) se desbloquea igual para esta visita', () => {
  const broken = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  assert.equal(isUnlocked(broken, params()), false);
  assert.equal(unlock(broken), true);
  assert.equal(pendingCelebration(broken), false);
  assert.doesNotThrow(() => markShown(broken));
});

test('las que se pueden tocar: la sorpresa solo ya desbloqueada', () => {
  const s = SONGS.find((x) => x.surprise);
  assert.ok(!playable(SONGS, false).includes(s));
  assert.equal(playable(SONGS, false).length, SONGS.length - 1);
  assert.ok(playable(SONGS, true).includes(s));
});

test('el botón es un enlace a Adfay que abre otra pestaña, con aria-label y las marcas de la campaña', () => {
  const url = new URL(VISIT_URL);
  assert.equal(url.origin, 'https://adfay.io');
  assert.equal(url.searchParams.get('utm_source'), 'batuta');
  assert.equal(url.searchParams.get('utm_medium'), 'juego');
  assert.equal(url.searchParams.get('utm_campaign'), 'visita');
  const html = read('index.html');
  const a = html.match(/<a id="visitBtn"[^>]*>/);
  assert.ok(a, 'falta el enlace #visitBtn en index.html');
  const href = a[0].match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.equal(href, VISIT_URL);
  assert.match(a[0], /target="_blank"/);
  assert.match(a[0], /rel="noopener"/);
  assert.match(a[0], /aria-label="[^"]+"/);
});
