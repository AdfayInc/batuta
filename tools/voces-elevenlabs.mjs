// Genera con ElevenLabs todas las voces del juego y las guarda en voces/.
//
// Tu clave nunca se escribe en ningún archivo: el script la lee de la variable ELEVENLABS_API_KEY.
// Para no dejarla en el historial de la terminal, pégala así:
//
//   read -rs ELEVENLABS_API_KEY && export ELEVENLABS_API_KEY     (pega la clave y Enter; no se ve)
//
// 1. Ve qué voz le toca a cada quien y qué se va a generar, sin gastar nada:
//      node tools/voces-elevenlabs.mjs --lista
// 2. Genera:
//      node tools/voces-elevenlabs.mjs
//
// Voces: el músico enojón usa la voz que se llame "Josué" en tus voces de ElevenLabs.
// A los demás se les elige una voz sola, distinta para cada uno. Para cambiar alguna, pon su
// nombre o su ID (node tools/voces-elevenlabs.mjs --voces te los lista):
//      export VOZ_REGANO=Josué    (el músico enojón de la escalerita)
//      export VOZ_MAESTRO=...     (el maestro: la clase, los ejemplos)
//      export VOZ_BANDA=...       (gritos de la banda)
//      export VOZ_CONSERJE=...    (el limpiavidrios)
//      export VOZ_TODOS=...       (una sola voz para todos los que no tengan la suya)
//
// Opciones:
//   --solo regano       solo un grupo (regano, banda, maestro, conserje, clase, ej)
//   --sin-ejemplos      no genera los ejemplos de los temas (ahorra muchos caracteres)
//   --rehacer           vuelve a generar aunque el archivo ya exista
//   ELEVENLABS_MODEL    modelo (por defecto eleven_multilingual_v2)
//
// Los archivos que ya existen se saltan, así que si se corta puedes volver a correrlo.
// Recarga el juego en el navegador y usa las grabaciones solo.

import { existsSync, writeFileSync } from 'node:fs';
globalThis.window = globalThis.window || {};
const { LINES, speakerOf, speakable, spokenText } = await import('../js/voice.js');
const { LESSONS } = await import('../js/questions.js');

const API = 'https://api.elevenlabs.io/v1';
const OUT = new URL('../voces/', import.meta.url);
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : null;
};
const KEY = process.env.ELEVENLABS_API_KEY;
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';

// Qué tan actuada sale cada voz: menos estabilidad = más expresiva.
const STYLE = {
  regano: { stability: 0.3, similarity_boost: 0.75, style: 0.6, use_speaker_boost: true },
  banda: { stability: 0.35, similarity_boost: 0.75, style: 0.5, use_speaker_boost: true },
  maestro: { stability: 0.6, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true },
  conserje: { stability: 0.45, similarity_boost: 0.75, style: 0.4, use_speaker_boost: true },
};
// Lo que pediste para cada personaje (nombre o ID). Los que quedan vacíos se eligen solos.
const DEFAULT_VOICE = { regano: 'Josué', maestro: 'Brian', conserje: 'Benjamin', banda: 'Charlie' }; // las que suenan hoy en voces/
const WHO = ['regano', 'maestro', 'conserje', 'banda'];
const wanted = (who) => process.env[`VOZ_${who.toUpperCase()}`] || DEFAULT_VOICE[who] || process.env.VOZ_TODOS || null;
const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const chosen = {}; // who -> { id, name }
const voiceFor = (who) => chosen[who]?.id || null;

// Todo lo que se puede grabar: las frases fijas y los ejemplos de los temas (los lee el maestro).
const jobs = Object.entries(LINES).map(([id, l]) => ({ id, who: speakerOf(id), group: speakerOf(id), text: spokenText(l), lang: l.lang }));
// la clase: el maestro explica cada regla en español (el mismo texto del pizarrón)
for (const lesson of LESSONS) {
  (lesson.rules || []).forEach((r, ri) => jobs.push({ id: `clase-${lesson.level}-${ri + 1}`, who: 'maestro', group: 'clase', text: r.text, lang: 'es' }));
}
if (!flag('--sin-ejemplos')) {
  for (const lesson of LESSONS) {
    (lesson.rules || []).forEach((r, ri) =>
      r.examples.forEach(([en], ei) => jobs.push({ id: `ej-${lesson.level}-${ri + 1}-${ei + 1}`, who: 'maestro', group: 'ej', text: en })),
    );
  }
}
const only = opt('--solo');
const todo = jobs.filter((j) => (!only || j.group === only || j.who === only) && (flag('--rehacer') || !existsSync(new URL(`${j.id}.mp3`, OUT))));

async function api(path, init = {}) {
  const res = await fetch(API + path, { ...init, headers: { 'xi-api-key': KEY, ...(init.headers || {}) } });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`ElevenLabs respondió ${res.status}: ${body.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

// Busca en tus voces la que pediste (por nombre, sin importar acentos ni mayúsculas, o por ID).
function findVoice(voices, want) {
  const w = norm(want);
  return (
    voices.find((v) => v.voice_id === want) ||
    voices.find((v) => norm(v.name) === w) ||
    voices.find((v) => norm(v.name).startsWith(w)) ||
    voices.find((v) => norm(v.name).includes(w)) ||
    null
  );
}

// Elige la voz de cada personaje: la que pediste, o una de tus voces que no use nadie más
// (para el maestro y el limpiavidrios prefiere voces de hombre, como los muñecos).
function assignVoices(voices) {
  const used = new Set();
  const problems = [];
  for (const who of WHO) {
    const want = wanted(who);
    if (!want) continue;
    const v = findVoice(voices, want);
    if (v) {
      chosen[who] = { id: v.voice_id, name: v.name };
      used.add(v.voice_id);
    } else problems.push({ who, want });
  }
  for (const who of WHO) {
    if (chosen[who] || problems.some((p) => p.who === who)) continue;
    const free = voices.filter((v) => !used.has(v.voice_id));
    const male = (v) => norm(v.labels?.gender || '') === 'male';
    const pick = (who !== 'banda' && free.find(male)) || free[0] || voices.find((v) => v.voice_id !== chosen.regano?.id) || voices[0];
    if (pick) {
      chosen[who] = { id: pick.voice_id, name: pick.name, auto: true };
      used.add(pick.voice_id);
    }
  }
  return problems;
}

if (!KEY) {
  if (flag('--lista')) {
    for (const j of todo) console.log(`${j.id.padEnd(22)} ${speakable(j.text, j.lang)}`);
    console.log(`\n${todo.length} archivos por generar, unos ${todo.reduce((n, j) => n + speakable(j.text, j.lang).length, 0)} caracteres de tu cuota.`);
    console.log('(Con la clave puesta, --lista también dice qué voz le toca a cada quien.)');
    process.exit(0);
  }
  console.error('Falta la clave. Pégala sin que se vea con:\n  read -rs ELEVENLABS_API_KEY && export ELEVENLABS_API_KEY');
  process.exit(1);
}

const { voices } = await (await api('/voices')).json();
if (flag('--voces')) {
  for (const v of voices) console.log(`${v.voice_id}  ${v.name}${v.labels ? '  (' + Object.values(v.labels).join(', ') + ')' : ''}`);
  console.log('\nPara usar una, pon su nombre o su ID, por ejemplo:  export VOZ_MAESTRO=<id>');
  process.exit(0);
}

const problems = assignVoices(voices);
if (problems.length) {
  for (const { who, want } of problems) console.error(`No encontré la voz «${want}» (para ${who}) en tus voces de ElevenLabs.`);
  console.error(
    'Si es de la Voice Library, ábrela en elevenlabs.io y agrégala a tus voces ("Add to my voices"), o pon su ID:\n' +
      `  export VOZ_${problems[0].who.toUpperCase()}=<id>\nTus voces:  node tools/voces-elevenlabs.mjs --voces`,
  );
  process.exit(1);
}
console.log('Voces:');
for (const who of WHO) if (chosen[who]) console.log(`  ${who.padEnd(9)} ${chosen[who].name}${chosen[who].auto ? '  (elegida sola)' : ''}`);
console.log('');

if (flag('--lista')) {
  const chars = todo.reduce((n, j) => n + speakable(j.text, j.lang).length, 0);
  for (const j of todo) console.log(`${j.id.padEnd(22)} ${(chosen[j.who]?.name || '').padEnd(16)} ${speakable(j.text, j.lang)}`);
  console.log(`\n${todo.length} archivos por generar, unos ${chars} caracteres de tu cuota.`);
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let made = 0;
for (const j of todo) {
  const body = JSON.stringify({ text: speakable(j.text, j.lang), model_id: MODEL, voice_settings: STYLE[j.who] || STYLE.maestro });
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await api(`/text-to-speech/${voiceFor(j.who)}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body,
      });
      writeFileSync(new URL(`${j.id}.mp3`, OUT), Buffer.from(await res.arrayBuffer()));
      made += 1;
      console.log(`✓ ${j.id}.mp3  ${j.text}`);
      break;
    } catch (err) {
      // 429 = demasiado rápido: espera y reintenta. Otro error (clave, cuota, voz): se detiene.
      if (err.status === 429 && attempt < 5) {
        console.log(`  (espera, ElevenLabs pide ir más despacio)`);
        await sleep(4000 * attempt);
        continue;
      }
      console.error(`✗ ${j.id}: ${err.message}`);
      console.error(`Se generaron ${made} de ${todo.length}. Corrige y vuelve a correrlo: se salta los que ya existen.`);
      process.exit(1);
    }
  }
  await sleep(250);
}
console.log(`\nListo: ${made} archivos en voces/. Recarga el juego.`);
