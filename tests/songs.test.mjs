import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, INTRO_BARS, windowSeconds, questionCount, speedLabel } from '../js/songs.js';
import { BANKS, LESSONS } from '../js/questions.js';
import { PRESETS, PITCHED, HITS } from '../js/samples.js';
import { existsSync } from 'node:fs';

// Instrumentos de una sola voz: Tone.js truena si dos notas suyas caen en el mismo instante
// o si se programan fuera de orden ("Start time must be strictly greater than previous start time").
const MONO = ['lead', 'synth', 'saw', 'pluck', 'pluckLead', 'bass', 'sub', 'kick', 'conga', 'snare', 'clap', 'guiro', 'hat', 'ohat', 'crash', 'tick'];
const POLY = ['strings', 'accordion', 'arp', 'brass', 'stab', 'keys'];
const NOISE = new Set(['snare', 'clap', 'guiro', 'hat', 'ohat', 'crash']); // firma: (duración, tiempo, volumen)
const NOTE = /^[A-G][#b]?-?\d$/;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
function midi(n) {
  const m = n.match(/^([A-G][#b]?)(-?\d)$/);
  assert.ok(m, `nota inválida: ${n}`);
  const name = FLAT[m[1]] || m[1];
  return NAMES.indexOf(name) + 12 * (Number(m[2]) + 1);
}
const up = (n, s) => {
  const v = midi(n) + s;
  return NAMES[v % 12] + (Math.floor(v / 12) - 1);
};

// Imita scheduleBar + playMelody de music.js y anota cada nota.
function recordBar(song, b, L, sour) {
  const calls = [];
  const spb = 60 / song.bpm;
  const time = 100 + b * 4 * spb;
  const inst = (name) => ({
    triggerAttackRelease(...args) {
      const [notes, , t] = NOISE.has(name) ? [null, ...args] : args;
      for (const n of [notes].flat()) if (n != null) assert.match(n, NOTE, `${song.id}: nota inválida ${n} en ${name}`);
      assert.ok(Number.isFinite(t), `${song.id}: ${name} sin tiempo`);
      calls.push({ name, beat: (t - time) / spb });
    },
    set() {},
    detune: { setValueAtTime() {} },
  });
  const I = Object.fromEntries([...MONO, ...POLY].map((n) => [n, inst(n)]));
  const o = { b, time, spb, at: (beat) => time + beat * spb, ch: song.chords[b % song.chords.length], L, sour, intro: b < INTRO_BARS, I, up, duck() {} };
  song.groove(o);
  if (!o.intro && (L >= 1 || sour)) {
    const lead = song.lead || 'lead';
    for (const [beat, note] of song.melody[b % song.melody.length]) {
      if (lead === 'accordion') I.accordion.triggerAttackRelease([note], 0.1, o.at(beat), 0.8);
      else I[lead].triggerAttackRelease(note, 0.1, o.at(beat), 0.8);
    }
  }
  return calls;
}

test('cada canción está completa', () => {
  const ids = new Set();
  for (const s of SONGS) {
    assert.ok(!ids.has(s.id), `id repetido: ${s.id}`);
    ids.add(s.id);
    assert.ok(s.title && s.genre, `${s.id} sin título o género`);
    assert.ok([2, 4].includes(s.windowBars), `${s.id}: windowBars debe ser 2 o 4`);
    assert.ok(s.bpm >= 60 && s.bpm <= 140, `${s.id}: tempo raro ${s.bpm}`);
    assert.ok([8, 16].includes(s.chords.length), `${s.id}: 8 o 16 compases de acordes`);
    assert.equal(s.melody.length, s.chords.length, `${s.id}: tantos compases de melodía como de acordes`);
    assert.ok(!s.double || POLY.includes(s.double.inst), `${s.id}: lo que dobla la melodía necesita varias voces`);
    assert.equal(typeof s.groove, 'function');
    for (const c of s.chords) {
      assert.ok(c.pad.length >= 3, `${s.id}: acorde con menos de 3 notas`);
      for (const n of [...c.pad, c.bass]) assert.match(n, NOTE);
    }
    for (const bar of s.melody) {
      let prev = -1;
      for (const [beat, note, dur] of bar) {
        assert.match(note, NOTE);
        assert.ok(beat > prev && beat < 4, `${s.id}: melodía fuera de orden o fuera del compás`);
        assert.ok(dur > 0);
        prev = beat;
      }
    }
    assert.ok(!s.hitVoice || POLY.includes(s.hitVoice), `${s.id}: el golpe de acierto necesita un instrumento de varias voces`);
    const minutes = (questionCount(s) * windowSeconds(s)) / 60;
    assert.ok(minutes >= 2.3 && minutes <= 3.3, `${s.id}: la canción dura ${minutes.toFixed(1)} min de preguntas`);
  }
});

test('hay canciones tranquilas, medias y rápidas', () => {
  const labels = new Set(SONGS.map(speedLabel));
  for (const l of ['Tranquila', 'Media', 'Rápida']) assert.ok(labels.has(l), `falta una canción ${l}`);
  for (const s of SONGS) assert.ok(windowSeconds(s) >= 3 && windowSeconds(s) <= 8, `${s.id}: ${windowSeconds(s)} s por pregunta`);
});

test('los temas coinciden con los bancos de preguntas', () => {
  assert.deepEqual(LESSONS.map((l) => String(l.level)), Object.keys(BANKS));
});

test('ningún instrumento de una sola voz recibe dos notas en el mismo instante', () => {
  for (const s of SONGS) {
    for (const sour of [false, true]) {
      for (let L = 0; L <= 3; L++) {
        for (let b = 0; b < 20; b++) {
          const calls = recordBar(s, b, L, sour);
          const last = {};
          for (const c of calls) {
            assert.ok(c.beat >= -1e-9 && c.beat < 4, `${s.id} compás ${b}: ${c.name} fuera del compás (${c.beat})`);
            if (!MONO.includes(c.name)) continue;
            assert.ok(last[c.name] === undefined || c.beat > last[c.name] + 1e-6, `${s.id} (capas ${L}, ${sour ? 'desafinada' : 'afinada'}, compás ${b}): ${c.name} en ${c.beat} después de ${last[c.name]}`);
            last[c.name] = c.beat;
          }
        }
      }
    }
  }
});

test('cada canción tiene banda, con la melodía al centro y músicos que existen', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../js/band.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('const KINDS = {'), src.indexOf('// ---------- un músico'));
  const kinds = new Set([...body.matchAll(/^ {2}(\w+): \{$/gm)].map((m) => m[1]));
  assert.ok(kinds.size >= 10, 'no encontré los tipos de músico en band.js');
  for (const s of SONGS) {
    if (s.solo) assert.equal(s.band.length, 1, `${s.id}: solo es un músico`);
    else assert.ok(Array.isArray(s.band) && s.band.length >= 4 && s.band.length <= 9, `${s.id}: banda de 4 a 9 músicos`);
    assert.equal(s.band[0].layer, 1, `${s.id}: el primero de la banda toca la melodía (capa 1)`);
    for (const m of s.band) {
      assert.ok(kinds.has(m.kind), `${s.id}: no existe el músico "${m.kind}"`);
      assert.ok([0, 1, 2, 3].includes(m.layer), `${s.id}: capa inválida`);
    }
  }
});

test('los instrumentos grabados existen y respetan la firma de cada papel', () => {
  for (const s of SONGS) {
    for (const [role, v] of Object.entries(s.voices || {})) {
      const name = Array.isArray(v) ? v[0] : v;
      const p = PRESETS[name];
      assert.ok(p, `${s.id}: no existe el instrumento "${name}"`);
      assert.ok([...MONO, ...POLY].includes(role), `${s.id}: el papel "${role}" no tiene sintetizador de respaldo`);
      // (duración, tiempo, vol) solo lo entienden los golpes; las notas, los afinados (o golpes que eligen por nota)
      if (NOISE.has(role)) assert.ok(p.hits, `${s.id}: ${role} necesita un instrumento de golpes`);
      else if (!['kick', 'conga'].includes(role)) assert.ok(p.bank, `${s.id}: ${role} necesita un instrumento afinado`);
    }
  }
});

test('cada muestra de los bancos está en samples/', () => {
  const root = new URL('../samples/', import.meta.url);
  for (const [bank, notes] of Object.entries(PITCHED)) {
    for (const f of Array.isArray(notes) ? notes : Object.values(notes)) assert.ok(existsSync(new URL(`${bank}/${f}.ogg`, root)), `falta samples/${bank}/${f}.ogg`);
  }
  for (const [bank, sets] of Object.entries(HITS)) {
    for (const f of Object.values(sets).flat()) assert.ok(existsSync(new URL(`${bank}/${f}.ogg`, root)), `falta samples/${bank}/${f}.ogg`);
  }
  for (const [name, p] of Object.entries(PRESETS)) assert.ok(PITCHED[p.bank] || HITS[p.hits], `${name}: banco inexistente`);
});
