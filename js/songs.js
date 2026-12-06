// Canciones originales, compuestas para Batuta al estilo de distintos géneros.
// Cada una es un ciclo de 8 compases de 4/4 que se repite.
//   chords[i]  = { pad: acorde, bass: nota grave } del compás i
//   melody[i]  = notas del compás i: [pulso de inicio, nota, duración en pulsos]
//   groove(o)  = la base rítmica de un compás (ver Orchestra.scheduleBar para "o")
//   windowBars = compases que tienes para cada pregunta
//   lead       = instrumento de la melodía; harmony = añade terceras con racha
//   scale      = clases de nota de la escala (0 = do), para las terceras
//   hitVoice   = instrumento del golpe de acierto
//   voices     = qué instrumento grabado toca cada papel (ver PRESETS en samples.js);
//                lo que no aparece aquí suena con sintetizador
//   fx         = color de la canción: tape (cinta lenta), lowpass (Hz), reverb (0..1), echo (eco de sonidero)
//   synths     = qué sintetizador propio toca cada papel (ver SYNTHS en synths.js): la voz con autotune, el 808...
//   double     = { inst, oct, vel }: con racha, ese instrumento dobla la melodía (music.js)
//   lift       = semitonos que sube la canción en su último tercio (2 si no se dice; 0 = no sube)
//   chords y melody pueden ser de 8 o de 16 compases (las piezas clásicas usan 16)

export const INTRO_BARS = 2;
export const OUTRO_BARS = 2;

const A_MINOR = [9, 11, 0, 2, 4, 5, 7, 8]; // con sol natural y sol sostenido
const D_MINOR = [2, 4, 5, 7, 9, 10, 0, 1];
const G_MINOR = [7, 9, 10, 0, 2, 3, 5, 6]; // con fa natural y fa sostenido
const G_MAJOR = [7, 9, 11, 0, 2, 4, 6];
const CS_MINOR = [1, 3, 4, 6, 8, 9, 11, 0]; // do sostenido menor, con si sostenido

// Mano izquierda del piano en corcheas: 'A3|C4 E4|-|...' (ocho por compás, '-' = silencio).
const lh = (str) => str.split('|').map((x) => (x === '-' ? null : x.split(' ')));

// Compás de 12/8 escrito en corcheas: [corchea, nota, corcheas] -> [pulso, nota, pulsos].
// Cada pulso del motor es una negra con puntillo; una corchea es 1/3 de pulso.
const t8 = (bars) => bars.map((bar) => bar.map(([e, n, d]) => [e / 3, n, d / 3]));

// ---------- piezas de ritmo compartidas ----------
const pad = (o, vel = 0.6) => o.I.strings.triggerAttackRelease(o.ch.pad, o.spb * 4 * 0.97, o.at(0), o.intro ? vel * 0.75 : vel);

function arp8(o, order = [0, 1, 2, 3, 4, 5, 4, 3], vel = 0.5, inst = 'arp') {
  const tones = [...o.ch.pad, ...o.ch.pad.map((n) => o.up(n, 12))];
  order.forEach((idx, i) => o.I[inst].triggerAttackRelease(tones[idx], o.spb * 0.45, o.at(i / 2), vel));
}

function hats(o, step = 0.5, accent = 0.45, soft = 0.25) {
  for (let t = 0; t < 4; t += step) o.I.hat.triggerAttackRelease(0.03, o.at(t), t % 1 ? accent : soft);
}

// ---------- vida: frases de 8 compases ----------
// El último compás de cada frase lleva un remate que anuncia la que sigue (al entrar, music.js
// pone el platillo). En las vueltas impares algunas partes cambian un poco.
const isFill = (o) => !o.intro && o.L >= 1 && o.b % 8 === 7;
const oddTurn = (o) => Math.floor(o.b / 8) % 2 === 1;

// Redoble en semicorcheas desde el pulso 'from' hasta el final del compás, creciendo.
// Con notes, para instrumentos que piden nota (timbal, bongó); sin notes, para los de golpe (caja).
function roll(o, inst, from = 3, v0 = 0.3, v1 = 0.75, notes = null) {
  const n = Math.round((4 - from) * 4);
  for (let i = 0; i < n; i++) {
    const v = v0 + ((v1 - v0) * i) / Math.max(1, n - 1);
    if (notes) o.I[inst].triggerAttackRelease(notes[i % notes.length], o.spb * 0.2, o.at(from + i / 4), v);
    else o.I[inst].triggerAttackRelease(0.08, o.at(from + i / 4), v);
  }
}

// ---------- canciones ----------
export const SONGS = [
  {
    // Bachata original al estilo de los 90 y 2000. Vuelta de 16 compases: ocho de "derecho" (el
    // requinto canta y se contesta) y ocho de "mambo" (riff del requinto sobre la cadencia
    // la-sol-fa-mi). Sin racha, esa segunda mitad se queda en "majao", más tranquila.
    // Ritmos de cada instrumento por sección según iASO Records, "Bachata Breakdown En Vivo".
    id: 'bachata',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [
      { kind: 'guitar', layer: 1, lead: true, small: true, plays: ['pluckLead', 'stab'] }, // requinto (y sus notas dobles)
      { kind: 'guitar', layer: 0, plays: ['pluck', 'keys', 'arp'] }, // segunda: bajos y rasgueos apagados
      { kind: 'bongos', layer: 0 },
      { kind: 'guitar', layer: 0, bass: true },
      { kind: 'guira', layer: 0 },
      { kind: 'guitar', layer: 2, lead: true, small: true, plays: ['synth'] }, // segundo requinto: arpegio y octavas
      { kind: 'pareja', layer: 3 }, // con todo, una pareja baila
    ],
    gain: 1, // dB, medido con el render offline para igualar volúmenes (picos de +2 dB: uno menos)
    title: 'Bachata de luna',
    genre: 'Bachata',
    bpm: 128,
    windowBars: 4,
    lead: 'pluckLead',
    hitVoice: 'arp',
    voices: {
      pluckLead: 'requintoEl',
      stab: 'requintoDoble',
      synth: 'requinto2',
      pluck: 'segundaBajo',
      keys: 'segundaApagada',
      arp: 'guitarChord',
      strings: ['guitarChord', -4], // solo el acorde final
      bass: 'ebass',
      conga: 'bongoMartillo',
      kick: 'bongoMartillo', // solo el golpe final (hembra abierta), en vez del bombo de sintetizador
      guiro: 'guiraBachata',
      snare: 'snare',
      crash: ['crash', -6],
    },
    scale: A_MINOR,
    // line = el bajo del derecho en 1, 2-y, 3 y 4 (el último lleva al acorde que sigue)
    chords: [
      // derecho
      { pad: ['A3', 'C4', 'E4'], bass: 'A1', line: ['A1', 'A1', 'E2', 'C2'] },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1', line: ['F1', 'F1', 'C2', 'A1'] },
      { pad: ['A3', 'D4', 'F4'], bass: 'D2', line: ['D2', 'D2', 'A1', 'B1'] },
      { pad: ['G#3', 'B3', 'D4', 'E4'], bass: 'E2', line: ['E2', 'E2', 'B1', 'G#1'] },
      { pad: ['A3', 'C4', 'E4'], bass: 'A1', line: ['A1', 'A1', 'C2', 'E2'] },
      { pad: ['G3', 'C#4', 'E4'], bass: 'A1', line: ['A1', 'A1', 'E2', 'C#2'] },
      { pad: ['A3', 'D4', 'F4'], bass: 'D2', line: ['D2', 'D2', 'F2', 'A1'] },
      { pad: ['G#3', 'B3', 'D4', 'E4'], bass: 'E2', line: ['E2', 'E2', 'B1', 'G#1'] },
      // mambo: la, sol, fa, mi, dos veces
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['G3', 'B3', 'D4'], bass: 'G1' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G#3', 'B3', 'D4', 'E4'], bass: 'E1' },
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['G3', 'B3', 'D4'], bass: 'G1' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G#3', 'B3', 'D4', 'E4'], bass: 'E1' },
    ],
    // [pulso, nota, duración, nota de abajo]: con la cuarta, el requinto toca nota doble (tercera o sexta)
    melody: [
      // derecho: frase que canta y respuesta en semicorcheas
      [[0, 'E5', 0.75, 'C5'], [0.75, 'D5', 0.25], [1, 'C5', 0.5], [1.5, 'D5', 1], [2.5, 'E5', 0.5], [3, 'A5', 0.5], [3.5, 'G5', 0.5]],
      [[0, 'F5', 1.5, 'A4'], [1.5, 'E5', 0.5], [2, 'C5', 0.25], [2.25, 'F5', 0.25], [2.5, 'A5', 0.25], [2.75, 'F5', 0.25], [3, 'C5', 0.25], [3.25, 'A4', 0.25], [3.5, 'C5', 0.5, 'A4']],
      [[0, 'F5', 0.75, 'D5'], [0.75, 'E5', 0.25], [1, 'D5', 0.5], [1.5, 'E5', 1], [2.5, 'F5', 0.5], [3, 'A5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'B4', 0.75, 'G#4'], [0.75, 'D5', 0.25], [1, 'E5', 1], [2, 'D5', 0.25, 'B4'], [2.25, 'C5', 0.25, 'A4'], [2.5, 'B4', 0.25, 'G#4'], [2.75, 'A4', 0.25, 'F4'], [3, 'G#4', 0.5, 'E4'], [3.5, 'B4', 0.5]],
      [[0, 'A5', 0.75, 'C5'], [0.75, 'G5', 0.25], [1, 'E5', 0.5], [1.5, 'G5', 1], [2.5, 'F5', 0.5], [3, 'E5', 0.5], [3.5, 'C5', 0.5]],
      [[0, 'C#5', 0.75, 'E4'], [0.75, 'E5', 0.25], [1, 'G5', 0.5, 'A#4'], [1.5, 'E5', 0.5, 'G4'], [2, 'A5', 0.25], [2.25, 'G5', 0.25], [2.5, 'E5', 0.25], [2.75, 'C#5', 0.25], [3, 'E5', 0.5, 'C#5'], [3.5, 'F5', 1.5, 'D5']],
      [[1, 'D5', 0.5], [1.5, 'E5', 0.5], [2, 'F5', 0.5, 'D5'], [2.5, 'A5', 0.5, 'F5'], [3, 'G5', 0.5, 'E5'], [3.5, 'F5', 0.25], [3.75, 'E5', 0.25]],
      // remate: arpegio disminuido arriba y abajo, y golpe de toda la banda en el 4
      [[0, 'E5', 0.25, 'G#4'], [0.25, 'B4', 0.25], [0.5, 'D5', 0.25], [0.75, 'F5', 0.25], [1, 'G#5', 0.25], [1.25, 'B5', 0.75], [2, 'G#5', 0.25], [2.25, 'F5', 0.25], [2.5, 'D5', 0.25], [2.75, 'B4', 0.25], [3, 'E5', 0.75, 'G#4']],
      // mambo: el riff sube en arpegio y pica notas dobles a contratiempo; baja con la cadencia
      [[0, 'A4', 0.25], [0.25, 'C5', 0.25], [0.5, 'E5', 0.25], [0.75, 'A5', 0.75, 'C5'], [1.5, 'G5', 0.5, 'E5'], [2, 'E5', 0.25], [2.25, 'C5', 0.25], [2.5, 'E5', 0.5, 'C5'], [3, 'C5', 0.5, 'A4'], [3.5, 'B4', 0.25], [3.75, 'A4', 0.25]],
      [[0, 'G4', 0.25], [0.25, 'B4', 0.25], [0.5, 'D5', 0.25], [0.75, 'G5', 0.75, 'B4'], [1.5, 'F5', 0.5, 'D5'], [2, 'D5', 0.25], [2.25, 'B4', 0.25], [2.5, 'D5', 0.5, 'B4'], [3, 'B4', 0.5, 'G4'], [3.5, 'A4', 0.25], [3.75, 'G4', 0.25]],
      [[0, 'A4', 0.25], [0.25, 'C5', 0.25], [0.5, 'F5', 0.25], [0.75, 'A5', 0.75, 'C5'], [1.5, 'E5', 0.5, 'C5'], [2, 'C5', 0.25], [2.25, 'A4', 0.25], [2.5, 'C5', 0.5, 'A4'], [3, 'A4', 0.5, 'F4'], [3.5, 'B4', 0.25], [3.75, 'A4', 0.25]],
      [[0, 'G#4', 0.25], [0.25, 'B4', 0.25], [0.5, 'D5', 0.25], [0.75, 'E5', 0.75, 'G#4'], [1.5, 'D5', 0.5, 'B4'], [2, 'B4', 0.25], [2.25, 'G#4', 0.25], [2.5, 'B4', 0.5, 'G#4'], [3, 'D5', 0.25], [3.25, 'E5', 0.25], [3.5, 'F5', 0.25], [3.75, 'G#5', 0.25]],
      // la respuesta, arriba: arpegios hacia abajo
      [[0, 'A5', 0.25], [0.25, 'E5', 0.25], [0.5, 'C5', 0.25], [0.75, 'E5', 0.75, 'C5'], [1.5, 'A5', 0.5, 'C5'], [2, 'G5', 0.25], [2.25, 'E5', 0.25], [2.5, 'C5', 0.5, 'A4'], [3, 'E5', 0.5, 'C5'], [3.5, 'D5', 0.25], [3.75, 'F5', 0.25]],
      [[0, 'G5', 0.25], [0.25, 'D5', 0.25], [0.5, 'B4', 0.25], [0.75, 'D5', 0.75, 'B4'], [1.5, 'G5', 0.5, 'B4'], [2, 'F5', 0.25], [2.25, 'D5', 0.25], [2.5, 'B4', 0.5, 'G4'], [3, 'D5', 0.5, 'B4'], [3.5, 'C5', 0.25], [3.75, 'E5', 0.25]],
      [[0, 'F5', 0.25], [0.25, 'C5', 0.25], [0.5, 'A4', 0.25], [0.75, 'C5', 0.75, 'A4'], [1.5, 'F5', 0.5, 'A4'], [2, 'D5', 0.25], [2.25, 'C5', 0.25], [2.5, 'A4', 0.5, 'F4'], [3, 'C5', 0.5, 'A4'], [3.5, 'F5', 0.25], [3.75, 'A5', 0.25]],
      // cierre del mambo: golpe de la banda a contratiempo (3-y) y entrada al derecho
      [[0, 'B5', 0.5, 'D5'], [0.5, 'G#5', 0.25], [0.75, 'F5', 0.25], [1, 'D5', 0.25], [1.25, 'B4', 0.25], [1.5, 'G#4', 0.25], [1.75, 'B4', 0.25], [2, 'D5', 0.5, 'B4'], [2.5, 'E5', 0.75, 'G#4'], [3.5, 'B4', 0.25, 'G#4'], [3.75, 'D5', 0.25, 'B4']],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const k = o.b % 16;
      const sec = k < 8 ? 'derecho' : L >= 2 ? 'mambo' : 'majao';
      // remate: en el último compás de cada mitad la banda pega junta (en el 4 antes del mambo,
      // en el 3-y antes del derecho) y el bongó y la güira repican hacia el compás que sigue
      const end = !o.intro && k % 8 === 7;
      const hit = !end ? 4 : k === 7 ? 3 : 2.5;
      const live = ([b]) => b < hit;
      const R = ch.bass;
      const next = this.chords[(k + 1) % 16].bass;

      // bajo: derecho en 1, 2-y, 3, 4; majao en 1, 2, 2-y (largo), 4, 4-y; mambo picado con anticipación en el 4-y
      const bass =
        sec === 'derecho'
          ? [[0, ch.line[0], 1.4], [1.5, ch.line[1], 0.45], [2, ch.line[2], 0.9], [3, ch.line[3], 0.9]]
          : sec === 'majao'
            ? [[0, R, 0.9], [1, R, 0.45], [1.5, up(R, 7), 1.4], [3, R, 0.45], [3.5, next, 0.45]]
            : [[0, R, 0.35], [1, up(R, 7), 0.35], [2, R, 0.35], [3, up(R, 7), 0.35], [3.5, next, 0.45]];
      bass.filter(live).forEach(([b, n, d]) => I.bass.triggerAttackRelease(n, spb * Math.min(d, hit - b), at(b), b % 1 ? 0.7 : 0.85));
      if (end) I.bass.triggerAttackRelease(R, spb * 0.5, at(hit), 0.95);
      if (k === 15) I.bass.triggerAttackRelease(next, spb * 0.45, at(3.5), 0.75);

      // segunda: bajos sueltos (pluck) y rasgueos cortos apagados con la muñeca (keys)
      const strum = (b, d, v, upStroke = true) => I.keys.triggerAttackRelease(upStroke ? [...ch.pad].reverse() : ch.pad, spb * d, at(b), v);
      let lows;
      let strums;
      if (sec === 'derecho') {
        lows = [[0, ch.line[0]], [2, ch.line[2]], [3, ch.line[3]]].map(([b, n]) => [b, up(n, 12)]);
        strums = [[0.5, 0.18, 0.5], [1, 0.18, 0.42, false], [1.5, 0.18, 0.5], [2.5, 0.18, 0.5], [3.5, 0.18, 0.48]];
      } else if (sec === 'majao') {
        // sin bajo en el 1 ni rasgueo en el 2; los del 1-y y el 4-y suenan largos
        lows = [[2, up(R, 19)], [3, up(R, 12)]];
        strums = [[0.5, 0.45, 0.5], [1.5, 0.18, 0.45], [2.5, 0.18, 0.45], [3.5, 0.45, 0.5]];
        if (k % 2) strums.unshift([0.25, 0.12, 0.3]);
      } else {
        // mambo: sin bajos, solo contratiempos y alguna semicorchea
        lows = [];
        strums = [[0.5, 0.18, 0.5], [k % 2 ? 2.75 : 1.25, 0.12, 0.35], [1.5, 0.45, 0.55], [2.5, 0.18, 0.5], [3.5, 0.45, 0.55]].sort((a, b) => a[0] - b[0]);
      }
      lows.filter(live).forEach(([b, n]) => I.pluck.triggerAttackRelease(n, spb * 0.9, at(b), b === 0 ? 0.75 : 0.6));
      strums.filter(live).forEach(([b, d, v, u]) => strum(b, d, v, u));
      if (end) strum(hit, 1, 0.7, false);

      // requinto: la nota de abajo de sus notas dobles (no cuando la melodía sale desafinada)
      if (!o.intro && L >= 1 && !o.sour) for (const [b, , d, low] of this.melody[k]) if (low) I.stab.triggerAttackRelease(low, spb * d * 0.92, at(b), 0.6);

      // segundo requinto: en el derecho, el arpegio clásico (grave, medio, agudo, en 3+3+2);
      // con todo, en el mambo dobla el riff una octava abajo
      if (sec === 'derecho' && L >= 2) {
        const [lo, mid, hi] = [ch.pad[0], ch.pad[1], ch.pad[ch.pad.length - 1]];
        [lo, mid, hi, lo, mid, hi, lo, hi].forEach((n, i) => {
          if (i / 2 < hit) I.synth.triggerAttackRelease(n, spb * 0.5, at(i / 2), i % 3 === 0 ? 0.42 : 0.32);
        });
      }
      if (sec === 'mambo' && L >= 3 && !o.sour) for (const [b, n, d] of this.melody[k]) I.synth.triggerAttackRelease(up(n, -12), spb * d * 0.9, at(b), 0.4);

      // bongó: C5 = macho abierto, A4 = macho apagado (yemas y pulgar), E4 = hembra abierta
      const [H, M, B] = ['C5', 'A4', 'E4'];
      let bongo;
      if (sec === 'derecho') {
        // martillo: agudos en 1 y 3, la hembra pesada en el 4, lo demás suave
        bongo = [[0, H, 0.62], [0.5, M, 0.28], [1, M, 0.45], [1.5, M, 0.28], [2, H, 0.7], [2.5, M, 0.28], [3, B, 0.85], [3.5, M, 0.32]];
        if (k % 2) bongo.push([3.75, M, 0.3]);
      } else if (sec === 'majao') {
        bongo = [[0, H, 0.55], [1, H, 0.55], [2, H, 0.55], [3, B, 0.85]];
      } else if (k % 2 === 0) {
        // mambo, parecido al merengue: el 1 fuerte arriba, la hembra en el 4
        bongo = [[0, H, 0.85], [0.5, M, 0.35], [0.75, M, 0.3], [1, H, 0.55], [1.5, M, 0.35], [2, H, 0.7], [2.5, M, 0.35], [3, B, 0.9], [3.5, H, 0.5]];
      } else {
        // y un redoble en la hembra del 4 al 1
        bongo = [[0, H, 0.85], [0.5, M, 0.35], [1, H, 0.55], [1.5, H, 0.6], [2, M, 0.4], [2.5, H, 0.6], [3, B, 0.85], [3.25, B, 0.5], [3.5, B, 0.6], [3.75, B, 0.72]];
      }
      bongo.filter(live).forEach(([b, n, v]) => I.conga.triggerAttackRelease(n, 0.1, at(b), v));
      if (end) {
        I.conga.triggerAttackRelease(B, 0.1, at(hit), 0.95);
        const tail = k === 7 ? [[3.25, M, 0.45], [3.5, H, 0.6], [3.75, H, 0.8]] : [[3.5, H, 0.55], [3.75, H, 0.75]];
        tail.forEach(([b, n, v]) => I.conga.triggerAttackRelease(n, 0.1, at(b), v));
      }

      // güira: corcheas parejas en el derecho, raspados largos en el majao, "chá-chiqui" de merengue en el mambo
      const [S, Lg] = [0.05, spb * 0.45]; // golpe corto y raspado largo, en segundos
      let guira;
      if (sec === 'derecho') {
        guira = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, S, b % 1 ? 0.38 : 0.5]);
        if (L >= 3) guira.push([1.75, S, 0.28]);
        if (k % 2) guira.push([3.75, S, 0.3]);
        guira.sort((a, b) => a[0] - b[0]);
      } else if (sec === 'majao') {
        guira = [0, 1, 2, 3].map((b) => [b, Lg, 0.5]);
      } else {
        guira = [[0, Lg, 0.55], [1, S, 0.42], [1.5, S, 0.48], [2, Lg, 0.55], [3, S, 0.42], [3.5, S, 0.48]];
      }
      guira.filter(live).forEach(([b, d, v]) => I.guiro.triggerAttackRelease(d, at(b), v));
      if (end) {
        I.guiro.triggerAttackRelease(Lg, at(hit), 0.7);
        (k === 7 ? [3.25, 3.5, 3.75] : [3.5, 3.75]).forEach((b, i) => I.guiro.triggerAttackRelease(S, at(b), 0.35 + 0.12 * i));
      }
    },
  },
  {
    id: 'amanecer',
    dress: 'tux',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [{ kind: 'flute', layer: 1 }, { kind: 'violin', layer: 0, plays: ['strings', 'stab'] }, { kind: 'violin', layer: 0, plays: ['strings', 'stab'] }, { kind: 'cello', layer: 0 }, { kind: 'ubass', layer: 0 }, { kind: 'harp', layer: 2 }, { kind: 'timpani', layer: 0 }, { kind: 'piano', layer: 1 }, { kind: 'shaker', layer: 3 }],
    title: 'Amanecer',
    genre: 'Balada orquestal',
    bpm: 72,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'keys', // el piano (el corno se estiraba 6 o 7 semitonos)
    voices: { lead: 'flute', strings: 'strings', bass: 'cbass', kick: 'timpani', arp: 'harp', hat: 'shaker', snare: 'snare', crash: 'sus', keys: 'pianoSoft', stab: ['violinSolo', -7] },
    double: { inst: 'stab', oct: -12, vel: 0.45 }, // un violín solo (las cuerdas en sección tardan en entrar)
    chords: [
      { pad: ['E3', 'G3', 'C4'], bass: 'C2' },
      { pad: ['D3', 'G3', 'B3'], bass: 'B1' },
      { pad: ['E3', 'A3', 'C4'], bass: 'A1' },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['E3', 'G3', 'C4'], bass: 'C2' },
      { pad: ['D3', 'G3', 'B3'], bass: 'G1' },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['D3', 'G3', 'B3'], bass: 'G1' },
    ],
    melody: [
      [[0, 'E5', 1.5], [1.5, 'D5', 0.5], [2, 'C5', 1], [3, 'G4', 1]],
      [[0, 'D5', 1.5], [1.5, 'E5', 0.5], [2, 'D5', 2]],
      [[0, 'C5', 1.5], [1.5, 'B4', 0.5], [2, 'A4', 1], [3, 'C5', 1]],
      [[0, 'A4', 1], [1, 'C5', 1], [2, 'F5', 2]],
      [[0, 'E5', 1.5], [1.5, 'D5', 0.5], [2, 'C5', 1], [3, 'E5', 1]],
      [[0, 'G5', 2], [2, 'D5', 1], [3, 'B4', 1]],
      [[0, 'C5', 1], [1, 'A4', 1], [2, 'F5', 1], [3, 'E5', 1]],
      [[0, 'D5', 3], [3, 'B4', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      pad(o);
      I.bass.triggerAttackRelease(ch.bass, spb * 1.8, at(0), 0.8);
      I.bass.triggerAttackRelease(up(ch.bass, 7), spb * 1.8, at(2), 0.6);
      I.kick.triggerAttackRelease('G1', spb, at(0), 0.35);
      // piano: el acorde arpegiado en el 1 y suave, una octava arriba, en el 3
      if (L >= 1) {
        [up(ch.bass, 12), ...ch.pad].forEach((n, i) => I.keys.triggerAttackRelease(n, spb * 1.9, at(i * 0.12), 0.45 - i * 0.04));
        I.keys.triggerAttackRelease(ch.pad.map((n) => up(n, 12)), spb * 1.8, at(2), 0.3);
      }
      if (L >= 2) arp8(o);
      if (L >= 3) {
        I.kick.triggerAttackRelease('D2', spb, at(2), 0.3);
        hats(o, 0.5, 0.25, 0.12);
      }
      // remate: redoble de timbal hacia la siguiente frase
      if (isFill(o)) roll(o, 'kick', 3, 0.2, 0.55, [ch.bass]);
    },
  },
  {
    // Reggaetón de ahora: una voz con autotune duro canta la melodía en sílabas sin palabras ("woh",
    // "yeh", "ah"), el 808 sigue al dembow y se desliza al acorde que viene, bombo en cada pulso,
    // palmas y caja en el "pum-pa... pum-pa", el aro y el shaker en semicorcheas (el "tiki"),
    // un colchón de atmósfera y una marimba que contesta.
    id: 'dembow',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    // (el del keytar canta: la voz y su coro; el DJ lleva la batería, el 808, el aro y el shaker)
    band: [{ kind: 'keytar', layer: 1, plays: ['synth', 'keys'] }, { kind: 'dj', layer: 0, plays: ['kick', 'clap', 'hat', 'ohat', 'snare', 'sub', 'conga', 'guiro'] }, { kind: 'keyboard', layer: 0, style: 'pad' }, { kind: 'dancer', layer: 3 }, { kind: 'dancer', layer: 3 }, { kind: 'keyboard', layer: 2, style: 'arp' }],
    gain: -5, // dB, medido con tools/measure.mjs para igualar volúmenes
    title: 'Dembow de medianoche',
    genre: 'Reggaetón',
    bpm: 94,
    windowBars: 2,
    lead: 'synth',
    hitVoice: 'keys', // el acierto: el coro canta el acorde
    voices: { kick: 'kSeco', clap: ['c808', 2], hat: ['h808', 10], snare: ['s808', 3], crash: 'cy808', conga: 'r808', guiro: ['shaker', 3] },
    synths: { synth: 'vozAuto', keys: 'vozCoro', sub: 'sub808', strings: 'padNube', pluck: 'marimba' },
    // con racha, el coro dobla la voz una octava abajo
    double: { inst: 'keys', oct: -12, vel: 0.5 },
    scale: D_MINOR,
    chords: [
      { pad: ['D4', 'F4', 'A4'], bass: 'D2' },
      { pad: ['D4', 'F4', 'A#4'], bass: 'A#1' },
      { pad: ['C4', 'F4', 'A4'], bass: 'F2' },
      { pad: ['C4', 'E4', 'G4'], bass: 'C2' },
      { pad: ['D4', 'F4', 'A4'], bass: 'D2' },
      { pad: ['D4', 'F4', 'A#4'], bass: 'A#1' },
      { pad: ['C4', 'F4', 'A4'], bass: 'F2' },
      { pad: ['C4', 'E4', 'G4'], bass: 'C2' },
    ],
    melody: [
      [[0, 'A4', 0.5], [0.75, 'A4', 0.25], [1, 'F4', 0.5], [1.5, 'A4', 0.5], [2, 'D5', 0.75], [2.75, 'C5', 0.25], [3, 'A4', 1]],
      [[0, 'F4', 0.5], [0.75, 'F4', 0.25], [1, 'D4', 0.5], [1.5, 'F4', 0.5], [2, 'A#4', 0.75], [2.75, 'A4', 0.25], [3, 'F4', 1]],
      [[0, 'C5', 0.5], [0.75, 'C5', 0.25], [1, 'A4', 0.5], [1.5, 'C5', 0.5], [2, 'F5', 0.75], [2.75, 'E5', 0.25], [3, 'C5', 1]],
      [[0, 'E5', 0.5], [0.75, 'D5', 0.25], [1, 'C5', 0.5], [1.5, 'G4', 0.5], [2, 'E4', 1], [3, 'G4', 1]],
      [[0, 'D5', 0.75], [0.75, 'E5', 0.25], [1, 'F5', 0.5], [1.5, 'E5', 0.5], [2, 'D5', 0.5], [2.5, 'A4', 0.5], [3, 'D5', 1]],
      [[0, 'D5', 0.75], [0.75, 'C5', 0.25], [1, 'A#4', 0.5], [1.5, 'A4', 0.5], [2, 'F4', 1], [3, 'A4', 1]],
      [[0, 'C5', 0.5], [0.5, 'A4', 0.5], [1, 'C5', 0.5], [1.5, 'F5', 0.5], [2, 'E5', 0.5], [2.5, 'C5', 0.5], [3, 'A4', 1]],
      [[0, 'G4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 1], [2, 'D5', 1], [3, 'E5', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const fill = isFill(o);
      // bombo en cada pulso; al final de la frase se calla en el 4 y entra el redoble de caja
      for (let k = 0; k < (fill ? 3 : 4); k++) I.kick.triggerAttackRelease('D1', spb, at(k), 0.85);
      // el dembow: palmas (y con racha, la caja encima) en el "a" del 1, el "y" del 2, el "a" del 3 y el "y" del 4
      const dem = [[0.75, 0.75], [1.5, 0.85], [2.75, 0.75], [3.5, 0.85]];
      dem.forEach(([b, v]) => I.clap.triggerAttackRelease(0.06, at(b), v));
      if (L >= 1) dem.filter(([b]) => !fill || b < 3).forEach(([b, v]) => I.snare.triggerAttackRelease(0.1, at(b), v * 0.7));
      if (fill) roll(o, 'snare', 3, 0.35, 0.8);
      // el "tiki": el aro en semicorcheas a contratiempo; en las vueltas impares remata antes del 1
      if (L >= 1) {
        const tiki = [[0.25, 0.45], [1, 0.3], [1.25, 0.55], [2.25, 0.45], [3, 0.3], [3.25, 0.55]];
        if (oddTurn(o) && !fill) tiki.push([3.75, 0.5]);
        tiki.forEach(([b, v]) => I.conga.triggerAttackRelease('C5', 0.05, at(b), v));
      }
      // 808: sigue al dembow; en los compases impares la última nota se queda pegada y se desliza
      // al acorde que sigue (con racha, cae desde una octava arriba)
      const R = ch.bass;
      const next = this.chords[(o.b + 1) % this.chords.length].bass;
      [[0, 0.7], [0.75, 0.7], [1.5, 0.45], [2, 0.7], [2.75, 0.7]].forEach(([b, d]) => I.sub.triggerAttackRelease(R, d * spb, at(b), 0.9));
      if (o.b % 2 === 1 && next !== R) I.sub.triggerAttackRelease(L >= 2 ? up(R, 12) : R, 0.5 * spb, at(3.5), 0.85);
      else I.sub.triggerAttackRelease(R, 0.4 * spb, at(3.5), 0.85);
      pad(o, 0.4);
      // hats: corcheas; con todo, semicorcheas con un redoble en tresillos a mitad de la frase
      if (L >= 3) {
        const trip = o.pos === 3;
        for (let i = 0; i < (trip ? 12 : 16); i++) I.hat.triggerAttackRelease(0.03, at(i / 4), i % 2 ? 0.4 : 0.22);
        if (trip) for (let i = 0; i < 6; i++) I.hat.triggerAttackRelease(0.03, at(3 + i / 6), 0.25 + i * 0.05);
      } else if (L >= 1) hats(o, 0.5, 0.45, 0.25);
      // shaker en semicorcheas
      if (L >= 2) for (let i = 0; i < 16; i++) I.guiro.triggerAttackRelease(0.05, at(i / 4), i % 2 ? 0.42 : 0.28);
      // marimba: contesta con las notas del acorde en el ritmo del dembow
      if (L >= 2) {
        const tones = [ch.pad[0], ch.pad[1], ch.pad[2], o.up(ch.pad[1], 12)];
        [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((b, i) => I.pluck.triggerAttackRelease(tones[i % 4], spb * 0.4, at(b), 0.6));
      }
    },
  },
  {
    // Cumbia de salón, como las de acordeón con metales (Los Corraleros de Majagual, la Sonora
    // Dinamita): el acordeón canta en do mayor (con racha, en terceras), los metales le contestan
    // al final de cada frase, el teclado hace el "chucu-chucu" a contratiempo, el bajo va "dum.. da
    // DUM.. da", y la percusión de cumbia: güiro, congas, maracas y tambora.
    id: 'cumbia',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [
      { kind: 'accordion', layer: 1 },
      { kind: 'keyboard', layer: 0, style: 'offbeat' },
      { kind: 'guitar', layer: 0, bass: true },
      { kind: 'guira', layer: 0, wood: true, rate: 1 },
      { kind: 'tambora', layer: 0, plays: ['kick', 'snare'] },
      { kind: 'congas', layer: 1, plays: ['conga'] },
      { kind: 'trumpet', layer: 2 },
      { kind: 'shaker', layer: 2 },
      { kind: 'pareja', layer: 2 }, // a ratos, una pareja baila
    ],
    gain: 1, // dB, medido con un render offline (tools/mix.mjs): RMS -17.7 con 1 capa, -16.0 con todas
    title: 'Cumbia del salón',
    genre: 'Cumbia',
    bpm: 96,
    windowBars: 2,
    lead: 'accordion',
    harmony: true, // con racha, el acordeón toca en terceras
    hitVoice: 'accordion',
    voices: { accordion: 'accordion', arp: ['piano', -1], bass: 'ebass', kick: 'tambora', guiro: ['guiro', 5], conga: 'tumbao', hat: 'shaker', brass: 'brassStab', snare: 'timbal', crash: 'crash' },
    // con racha, la trompeta dobla al acordeón
    double: { inst: 'brass', oct: 0, vel: 0.3 },
    scale: [0, 2, 4, 5, 7, 9, 11], // do mayor
    // mona = lo que tocan los metales (con racha) cuando el acordeón descansa: [pulso, notas, duración]
    chords: [
      // frase A
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G3', 'B3', 'F4'], bass: 'G1', mona: [[2.5, ['B4', 'D5'], 0.4], [3, ['B4', 'D5'], 0.4], [3.5, ['D5', 'F5'], 0.5]] },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['G3', 'B3', 'F4'], bass: 'G1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2', mona: [[1.5, ['E4', 'G4', 'C5'], 0.3], [2, ['E4', 'G4', 'C5'], 0.5]] },
      // frase B
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['A3', 'D4', 'F4'], bass: 'D2' },
      { pad: ['G3', 'B3', 'F4'], bass: 'G1', mona: [[3, ['B4', 'D5', 'F5'], 0.3], [3.5, ['B4', 'D5', 'F5'], 0.45]] },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G3', 'B3', 'F4'], bass: 'G1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2', mona: [[1.5, ['G4', 'C5'], 0.4], [2, ['G4', 'C5'], 0.4], [2.5, ['A4', 'D5'], 0.4], [3, ['G4', 'E5'], 0.9]] },
    ],
    melody: [
      [[0, 'E5', 0.5], [0.5, 'G5', 0.5], [1, 'G5', 0.5], [1.5, 'E5', 1], [2.5, 'C5', 0.5], [3, 'D5', 0.5], [3.5, 'E5', 0.5]],
      [[0, 'D5', 0.5], [0.5, 'C5', 0.5], [1, 'C5', 1], [2, 'G4', 0.5], [2.5, 'A4', 0.5], [3, 'C5', 1]],
      [[0, 'F5', 0.5], [0.5, 'A5', 0.5], [1, 'A5', 0.5], [1.5, 'F5', 1], [2.5, 'C5', 0.5], [3, 'D5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'F5', 0.5], [0.5, 'E5', 0.5], [1, 'D5', 1.5]],
      [[0, 'E5', 0.5], [0.5, 'G5', 0.5], [1, 'G5', 0.5], [1.5, 'E5', 1], [2.5, 'C6', 0.5], [3, 'B5', 0.5], [3.5, 'A5', 0.5]],
      [[0, 'A5', 0.5], [0.5, 'E5', 0.5], [1, 'E5', 1], [2, 'C5', 0.5], [2.5, 'D5', 0.5], [3, 'E5', 1]],
      [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'F5', 0.5], [1.5, 'D5', 1], [2.5, 'B4', 0.5], [3, 'D5', 0.5], [3.5, 'B4', 0.5]],
      // fin de la frase A: el pase del acordeón sube a la frase B
      [[0, 'C5', 1.5], [2.5, 'G4', 0.25], [2.75, 'A4', 0.25], [3, 'B4', 0.25], [3.25, 'C5', 0.25], [3.5, 'D5', 0.25], [3.75, 'E5', 0.25]],
      [[0, 'F5', 1], [1, 'A5', 0.5], [1.5, 'C6', 1], [2.5, 'A5', 0.5], [3, 'G5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'E5', 1], [1, 'G5', 0.5], [1.5, 'C6', 1], [2.5, 'G5', 0.5], [3, 'E5', 0.5], [3.5, 'C5', 0.5]],
      [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'A5', 0.5], [1.5, 'F5', 0.5], [2, 'D5', 0.5], [2.5, 'F5', 0.5], [3, 'A5', 1]],
      [[0, 'B5', 0.125], [0.125, 'C6', 0.125], [0.25, 'B5', 0.125], [0.375, 'C6', 0.125], [0.5, 'B5', 1], [1.5, 'G5', 0.5], [2, 'F5', 1]],
      [[0, 'E5', 0.5], [0.5, 'E5', 0.5], [1, 'G5', 0.5], [1.5, 'E5', 0.5], [2, 'C5', 0.5], [2.5, 'E5', 0.5], [3, 'G5', 1]],
      [[0, 'A5', 0.5], [0.5, 'A5', 0.5], [1, 'C6', 0.5], [1.5, 'A5', 0.5], [2, 'F5', 0.5], [2.5, 'A5', 0.5], [3, 'C6', 1]],
      // pase de bajada hacia la dominante
      [[0, 'B5', 0.25], [0.25, 'A5', 0.25], [0.5, 'G5', 0.25], [0.75, 'F5', 0.25], [1, 'D5', 0.5], [1.5, 'F5', 0.5], [2, 'B4', 1], [3, 'D5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'E5', 0.5], [0.5, 'D5', 0.5], [1, 'C5', 1.5]],
    ],
    // nota que camina al siguiente acorde: medio tono abajo de su tónica (si está en la escala; si no,
    // un tono abajo). Si el acorde no cambia, la quinta.
    walk(o, next) {
      const R = o.ch.bass;
      if (next.bass === R) return o.up(R, 7);
      const pc = (n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
      const half = o.up(next.bass, -1);
      return this.scale.includes((pc(half) + 12) % 12) ? half : o.up(next.bass, -2);
    },
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const fill = isFill(o);
      const next = this.chords[(o.b + 1) % this.chords.length];
      // teclado "chucu-chucu": el acorde corto en cada contratiempo
      [0.5, 1.5, 2.5, 3.5].forEach((b) => I.arp.triggerAttackRelease(ch.pad, spb * 0.28, at(b), b % 2 > 1 ? 0.46 : 0.4));
      // bajo: "dum.. da DUM.. da" (tónica, quinta) y una nota que camina al siguiente acorde
      const R = ch.bass;
      const walk = this.walk(o, next);
      [[0, R, 1.3], [1.5, R, 0.4], [2, up(R, 7), 1.3], [3.5, walk, 0.4]].forEach(([b, n, d]) => I.bass.triggerAttackRelease(n, d * spb, at(b), 0.85));
      // tambora en el 1 y el 3
      I.kick.triggerAttackRelease('C2', spb, at(0), 0.62);
      I.kick.triggerAttackRelease('C2', spb, at(2), 0.48);
      // güiro: "chaa-chi-ki" en cada pulso (un raspado largo y dos cortos)
      for (let k = 0; k < 4; k++) {
        I.guiro.triggerAttackRelease(spb * 0.45, at(k), k % 2 ? 0.58 : 0.5);
        I.guiro.triggerAttackRelease(0.04, at(k + 0.5), 0.3);
        I.guiro.triggerAttackRelease(0.04, at(k + 0.75), 0.36);
      }
      // congas de cumbia en corcheas: bajo, slap, bajo, abierto (dos veces); al final de la frase, repique
      // (notas = golpes del preset 'tumbao': C3 talón, E4 slap, G4 abierto, C4 tumba, C5 quinto)
      if (L >= 1) {
        const open = L >= 2 && oddTurn(o) ? 'C4' : 'G4';
        [[0, 'C3', 0.4], [0.5, 'E4', 0.5], [1, 'C3', 0.35], [1.5, 'G4', 0.55], [2, 'C3', 0.4], [2.5, 'E4', 0.5], [3, 'C3', 0.35], [3.5, open, 0.6]]
          .filter(([b]) => !fill || b < 3)
          .forEach(([b, s, v]) => I.conga.triggerAttackRelease(s, 0.1, at(b), v));
        if (fill) [[3, 'C5'], [3.25, 'C5'], [3.5, 'G4'], [3.75, 'C4']].forEach(([b, s], i) => I.conga.triggerAttackRelease(s, 0.1, at(b), 0.5 + i * 0.08));
      }
      if (L >= 2) {
        // maracas en corcheas, más fuertes a contratiempo
        for (let i = 0; i < 8; i++) I.hat.triggerAttackRelease(0.05, at(i / 2), i % 2 ? 0.5 : 0.3);
        // metales: la moña cuando el acordeón descansa
        if (ch.mona) ch.mona.forEach(([b, notes, d]) => I.brass.triggerAttackRelease(notes, d * spb, at(b), 0.62));
      }
      // con todo: el timbal adelanta el 1 de cada compás par
      if (L >= 3 && !fill && o.b % 2 === 1) I.snare.triggerAttackRelease(0.1, at(3.5), 0.85);
      // remate de timbal al final de la frase
      if (fill) roll(o, 'snare', 3, 0.3, 0.7);
    },
  },
  {
    // Cumbia rebajada al estilo de Monterrey: la "colombiana" de acordeón (Celso Piña, los sonidos
    // de la colonia Independencia) tocada como el casete rebajado del Sonido Dueñez.
    // El acordeón canta con sus adornos (mordentes, trinos y pases) y los bajos le contestan;
    // el bajo pesa en el 1 y el 3; guacharaca, tumbadora en tumbao y un teclado que apenas se oye.
    // Las muestras del acordeón se grabaron 3 semitonos más arriba y se tocaron más lentas (como el casete).
    id: 'rebajada',
    dress: 'tux',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [
      { kind: 'accordion', layer: 1 }, // pitos (la melodía) y bajos (las respuestas)
      { kind: 'guitar', layer: 0, bass: true },
      { kind: 'guira', layer: 0, wood: true, rate: 1 }, // guacharaca
      { kind: 'congas', layer: 0, plays: ['conga'] },
      { kind: 'tambora', layer: 0, plays: ['kick', 'snare'] },
      { kind: 'keyboard', layer: 1, style: 'pad', plays: ['strings'] },
      { kind: 'dj', layer: 3, plays: ['clap'] },
      { kind: 'pareja', layer: 2 }, // a ratos, una pareja baila la rebajada
    ],
    gain: 1, // dB, medido con un render offline (tools/mix.mjs): RMS -17.2 con 1 capa, -15.5 con todas
    title: 'Rebajada de medianoche',
    genre: 'Cumbia rebajada',
    bpm: 74,
    windowBars: 2,
    lead: 'accordion',
    harmony: true, // con racha, el acordeón toca en terceras
    hitVoice: 'accordion',
    voices: { accordion: 'acordeonLento', bass: 'ebassWarm', guiro: 'guacharaca', conga: 'tumbao', kick: 'tambora', snare: 'timbal', clap: ['claps', -4], strings: 'padCalido', crash: 'sus' },
    // como un casete tocado más lento: opaco, ondulando y con eco de salón
    fx: { tape: true, lowpass: 3200, reverb: 0.34 },
    lift: 0, // la rebajada se queda abajo
    // con racha, el registro grave del acordeón (la lengüeta de una octava abajo) dobla la melodía
    double: { inst: 'accordion', oct: -12, vel: 0.2 },
    scale: G_MINOR,
    // bajos = lo que contesta la mano izquierda del acordeón [pulso, nota, duración]
    chords: [
      // frase A: sol menor, la melodía en medio
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1', bajos: [[2.5, 'G2', 0.5], [3, 'A2', 0.5], [3.5, 'B2', 0.5]] },
      { pad: ['G3', 'C4', 'Eb4'], bass: 'C2' },
      { pad: ['F#3', 'A3', 'C4'], bass: 'D2' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['G3', 'Bb3', 'Eb4'], bass: 'Eb2' },
      { pad: ['F#3', 'A3', 'C4'], bass: 'D2' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1', bajos: [[1, 'G2', 0.5], [1.5, 'D3', 0.5], [2, 'Bb2', 0.5]] },
      // frase B: sube a si bemol mayor, en terceras y con trinos
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1' },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['F#3', 'A3', 'C4'], bass: 'D2' },
      { pad: ['G3', 'C4', 'Eb4'], bass: 'C2' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['F#3', 'A3', 'C4'], bass: 'D2' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1', bajos: [[3, 'D3', 0.25], [3.25, 'C3', 0.25], [3.5, 'A2', 0.25], [3.75, 'F#2', 0.25]] },
    ],
    // la presentación: los bajos del acordeón solos, antes de que entre la melodía
    presentacion: [
      [[0, 'G2', 1], [1.5, 'D3', 0.5], [2, 'G2', 0.5], [2.5, 'A2', 0.5], [3, 'Bb2', 0.5], [3.5, 'C3', 0.5]],
      [[0, 'D3', 1], [1, 'C3', 0.5], [1.5, 'Bb2', 0.5], [2, 'A2', 0.5], [2.5, 'G2', 0.5], [3, 'F#2', 0.5], [3.5, 'A2', 0.5]],
    ],
    melody: [
      [[0, 'G4', 0.5], [0.5, 'Bb4', 0.5], [1, 'D5', 0.125], [1.125, 'Eb5', 0.125], [1.25, 'D5', 0.75], [2, 'D5', 0.5], [2.5, 'Eb5', 0.5], [3, 'D5', 1]],
      [[0, 'C5', 0.5], [0.5, 'Bb4', 0.5], [1, 'A4', 0.5], [1.5, 'Bb4', 1]],
      [[0, 'Eb5', 1], [1, 'D5', 0.5], [1.5, 'C5', 0.5], [2, 'G5', 1], [3, 'Eb5', 0.5], [3.5, 'C5', 0.5]],
      [[0, 'D5', 0.25], [0.25, 'Eb5', 0.25], [0.5, 'D5', 0.25], [0.75, 'C5', 0.25], [1, 'A4', 1], [2, 'F#4', 0.5], [2.5, 'A4', 0.5], [3, 'C5', 0.5], [3.5, 'Bb4', 0.25], [3.75, 'A4', 0.25]],
      [[0, 'G4', 0.5], [0.5, 'Bb4', 0.5], [1, 'D5', 1], [2, 'G5', 0.5], [2.5, 'F5', 0.5], [3, 'D5', 1]],
      [[0, 'Eb5', 0.5], [0.5, 'D5', 0.5], [1, 'Eb5', 0.5], [1.5, 'G5', 1], [2.5, 'F5', 0.5], [3, 'Eb5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'C5', 0.125], [0.125, 'D5', 0.125], [0.25, 'C5', 0.125], [0.375, 'D5', 0.125], [0.5, 'C5', 0.5], [1, 'A4', 0.5], [1.5, 'F#4', 0.5], [2, 'A4', 0.5], [2.5, 'C5', 0.5], [3, 'Bb4', 0.5], [3.5, 'A4', 0.5]],
      // fin de la frase A: un pase de semicorcheas que sube a la frase B
      [[0, 'G4', 1], [2.5, 'G4', 0.25], [2.75, 'A4', 0.25], [3, 'Bb4', 0.25], [3.25, 'C5', 0.25], [3.5, 'D5', 0.25], [3.75, 'Eb5', 0.25]],
      [[0, 'F5', 0.125], [0.125, 'G5', 0.125], [0.25, 'F5', 0.125], [0.375, 'G5', 0.125], [0.5, 'F5', 1], [1.5, 'D5', 0.5], [2, 'F5', 0.5], [2.5, 'G5', 0.5], [3, 'F5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'C5', 0.5], [0.5, 'F5', 0.5], [1, 'A5', 1], [2, 'G5', 0.5], [2.5, 'F5', 0.5], [3, 'Eb5', 0.5], [3.5, 'C5', 0.5]],
      [[0, 'D5', 0.5], [0.5, 'G5', 0.5], [1, 'Bb5', 0.5], [1.5, 'A5', 0.5], [2, 'G5', 1], [3, 'D5', 1]],
      [[0, 'F#5', 0.125], [0.125, 'G5', 0.125], [0.25, 'F#5', 0.125], [0.375, 'G5', 0.125], [0.5, 'F#5', 1], [1.5, 'A5', 0.5], [2, 'C6', 1], [3, 'A5', 0.5], [3.5, 'F#5', 0.5]],
      [[0, 'G5', 1], [1, 'Eb5', 0.5], [1.5, 'G5', 0.5], [2, 'C6', 1], [3, 'Bb5', 0.5], [3.5, 'G5', 0.5]],
      [[0, 'Bb5', 0.5], [0.5, 'A5', 0.5], [1, 'G5', 0.5], [1.5, 'D5', 1.5], [3, 'G5', 0.5], [3.5, 'F5', 0.5]],
      // pase de bajada (la "caída") hacia la dominante
      [[0, 'D5', 0.25], [0.25, 'C5', 0.25], [0.5, 'Bb4', 0.25], [0.75, 'A4', 0.25], [1, 'F#4', 0.25], [1.25, 'A4', 0.25], [1.5, 'C5', 0.25], [1.75, 'D5', 0.25], [2, 'F#5', 1], [3, 'A5', 0.5], [3.5, 'F#5', 0.5]],
      [[0, 'G5', 1], [1, 'D5', 0.5], [1.5, 'Bb4', 0.5], [2, 'G4', 1]],
    ],
    // nota que camina al siguiente acorde: medio tono abajo de su tónica (si está en la escala; si no,
    // un tono abajo). Si el acorde no cambia, la quinta.
    walk(o, next) {
      const R = o.ch.bass;
      if (next.bass === R) return o.up(R, 7);
      const pc = (n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
      const half = o.up(next.bass, -1);
      return this.scale.includes((pc(half) + 12) % 12) ? half : o.up(next.bass, -2);
    },
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const fill = isFill(o);
      const n = this.chords.length;
      const next = this.chords[(o.b + 1) % n];
      // bajo cálido y pesado: tónica larga en el 1, quinta en el 3 y una nota que camina al siguiente acorde
      // (medio tono abajo de su tónica; si el acorde no cambia, la quinta)
      const R = ch.bass;
      const walk = this.walk(o, next);
      const line = [[0, R, 1.4], [2, up(R, 7), 0.9], [3.5, walk, 0.45]];
      if (L >= 3) line.splice(1, 0, [1.5, R, 0.4]); // con todo, un toque más en el "y" del 2
      line.forEach(([b, note, d]) => I.bass.triggerAttackRelease(note, d * spb, at(b), 0.85));
      // tambora: honda en el 1, seca en el 3
      I.kick.triggerAttackRelease('G1', spb, at(0), 0.7);
      I.kick.triggerAttackRelease('G1', spb, at(2), 0.42);
      // guacharaca: "chaa-chi-ki" en cada pulso (un raspado largo y dos cortos), más fuerte en el 2 y el 4
      for (let k = 0; k < 4; k++) {
        I.guiro.triggerAttackRelease(spb * 0.42, at(k), k % 2 ? 0.62 : 0.5);
        I.guiro.triggerAttackRelease(0.05, at(k + 0.5), 0.28);
        I.guiro.triggerAttackRelease(0.05, at(k + 0.75), 0.36);
      }
      // tumbadora en tumbao: talón, punta, slap, punta, talón, punta, abierto, abierto
      // (notas = golpes del preset 'tumbao': C3 talón, D3 punta, E4 slap, G4 abierto, C4 tumba, C5 quinto)
      const tumbao = [[0, 'C3', 0.4], [0.5, 'D3', 0.25], [1, 'E4', L >= 1 ? 0.62 : 0.45], [1.5, 'D3', 0.25], [2, 'C3', 0.4], [2.5, 'D3', 0.25], [3, 'G4', 0.6], [3.5, L >= 2 && oddTurn(o) ? 'C4' : 'G4', 0.55]];
      tumbao.filter(([b]) => !fill || b < 3).forEach(([b, s, v]) => I.conga.triggerAttackRelease(s, 0.1, at(b), v));
      if (fill) [[3, 'C5'], [3.25, 'G4'], [3.5, 'C5'], [3.75, 'C4']].forEach(([b, s], i) => I.conga.triggerAttackRelease(s, 0.1, at(b), 0.5 + i * 0.08));
      // acordeón: en la presentación, los bajos solos; después, los bajos contestan a la melodía
      const bajos = o.intro ? this.presentacion[o.b] : L >= 1 && ch.bajos;
      if (bajos) bajos.forEach(([b, note, d]) => I.accordion.triggerAttackRelease(note, d * spb * 0.9, at(b), 0.62));
      // teclado: un colchón suave que entra cuando cambia el acorde y dura lo que dura el acorde
      const k = o.b % n;
      const same = (i) => this.chords[i % n].pad.join() === ch.pad.join();
      if (L >= 1 && (L >= 3 || !same(k + n - 1))) {
        let len = 1;
        while (len < 4 && same(k + len)) len += 1;
        if (L >= 3) len = 1;
        I.strings.triggerAttackRelease(ch.pad, spb * 4 * len * 0.96, at(0), 0.34);
      }
      // con todo, el sonidero marca el 2 y el 4 con palmas
      if (L >= 3) {
        I.clap.triggerAttackRelease(0.06, at(1), 0.4);
        I.clap.triggerAttackRelease(0.06, at(3), 0.4);
      }
      // remate de timbal hacia la siguiente frase
      if (fill) roll(o, 'snare', 3.5, 0.28, 0.5);
    },
  },
  {
    // Cumbia sonidera, como la de los grupos de teclado (Los Ángeles Azules, Grupo Cañaveral):
    // un teclado canta la melodía con un sintetizador brillante y otro le contesta con un piano
    // eléctrico de campanita; el coro hace "aah" en el estribillo; güiro sin parar, congas,
    // timbal y campana; el bajo eléctrico rueda (negra y dos corcheas); y al final de cada frase
    // el sonidero avienta el eco.
    // La armonía es la cadencia que baja (re menor, do, si bemol, la) y un estribillo en sol menor.
    id: 'sonidera',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [
      { kind: 'keytar', layer: 1 },
      { kind: 'keyboard', layer: 0, style: 'offbeat', plays: ['arp', 'keys'] },
      { kind: 'guitar', layer: 0, bass: true },
      { kind: 'guira', layer: 0, wood: true, rate: 2 },
      { kind: 'congas', layer: 1, plays: ['conga'] },
      { kind: 'bongos', layer: 2, plays: ['snare', 'hat'] }, // timbal y campana
      { kind: 'dj', layer: 0, plays: ['kick', 'clap'] },
      { kind: 'dancer', layer: 2, plays: ['strings'] }, // el coro
      { kind: 'pareja', layer: 3 }, // con todo, una pareja en la pista
    ],
    gain: 2, // dB, medido con un render offline (tools/mix.mjs): RMS -16.1 con 1 capa, -15.7 con todas
    title: 'Sonidera de la colonia',
    genre: 'Cumbia sonidera',
    bpm: 98,
    windowBars: 2,
    lead: 'synth',
    hitVoice: 'keys',
    voices: { synth: 'teclado', keys: 'campanita', arp: ['piano', -2], strings: 'coro', bass: 'ebass', kick: 'tambora', guiro: ['guiro', 4], conga: 'tumbao', snare: 'timbal', hat: 'campana', clap: ['claps', -3], crash: 'crash' },
    // eco del sonidero: poquito siempre, y aventado al final de cada frase (ver echo en el groove)
    fx: { echo: 0.12, reverb: 0.26 },
    // con racha, el piano eléctrico dobla al teclado
    double: { inst: 'keys', oct: 0, vel: 0.26 },
    scale: D_MINOR,
    // echo = pulso de la nota larga donde el sonidero avienta el eco
    chords: [
      // frase A: la cadencia que baja, dos compases por acorde
      { pad: ['A3', 'D4', 'F4'], bass: 'D2' },
      { pad: ['A3', 'D4', 'F4'], bass: 'D2', echo: 2 },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2', echo: 2 },
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1' },
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1', echo: 2 },
      { pad: ['G3', 'C#4', 'E4'], bass: 'A1' },
      { pad: ['G3', 'C#4', 'E4'], bass: 'A1', echo: 2 },
      // frase B: el estribillo, con el coro
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2', echo: 2 },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['F3', 'A3', 'D4'], bass: 'D2', echo: 2 },
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1' },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G1' },
      { pad: ['G3', 'C#4', 'E4'], bass: 'A1' },
      { pad: ['A3', 'D4', 'F4'], bass: 'D2', echo: 0 },
    ],
    melody: [
      [[0, 'A4', 0.5], [0.5, 'D5', 0.5], [1, 'F5', 0.5], [1.5, 'E5', 0.5], [2, 'F5', 1], [3, 'D5', 0.5], [3.5, 'E5', 0.5]],
      [[0, 'F5', 0.5], [0.5, 'E5', 0.5], [1, 'D5', 1], [2, 'A4', 1.5]],
      [[0, 'G4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 0.5], [1.5, 'D5', 0.5], [2, 'E5', 1], [3, 'C5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'E5', 0.5], [0.5, 'D5', 0.5], [1, 'C5', 1], [2, 'G4', 1.5]],
      [[0, 'F4', 0.5], [0.5, 'Bb4', 0.5], [1, 'D5', 0.5], [1.5, 'C5', 0.5], [2, 'D5', 1], [3, 'Bb4', 0.5], [3.5, 'C5', 0.5]],
      [[0, 'D5', 0.5], [0.5, 'C5', 0.5], [1, 'Bb4', 1], [2, 'F4', 1.5]],
      [[0, 'E5', 0.5], [0.5, 'C#5', 0.5], [1, 'A4', 0.5], [1.5, 'C#5', 0.5], [2, 'E5', 1], [3, 'G5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'E5', 1.5], [1.5, 'D5', 0.5], [2, 'C#5', 1.5]],
      // estribillo
      [[0, 'D5', 0.5], [0.5, 'G5', 0.5], [1, 'G5', 0.5], [1.5, 'F5', 0.5], [2, 'G5', 1], [3, 'A5', 0.5], [3.5, 'Bb5', 0.5]],
      [[0, 'A5', 0.5], [0.5, 'G5', 0.5], [1, 'E5', 1], [2, 'C5', 1.5]],
      [[0, 'C5', 0.5], [0.5, 'F5', 0.5], [1, 'F5', 0.5], [1.5, 'E5', 0.5], [2, 'F5', 1], [3, 'G5', 0.5], [3.5, 'A5', 0.5]],
      [[0, 'F5', 0.5], [0.5, 'E5', 0.5], [1, 'D5', 1], [2, 'A4', 1.5]],
      [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'Bb5', 0.5], [1.5, 'A5', 0.5], [2, 'F5', 0.5], [2.5, 'G5', 0.5], [3, 'F5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'G5', 1], [1, 'F5', 0.5], [1.5, 'D5', 0.5], [2, 'Bb4', 1], [3, 'D5', 0.5], [3.5, 'E5', 0.5]],
      [[0, 'E5', 0.5], [0.5, 'G5', 0.5], [1, 'A5', 1], [2, 'G5', 0.5], [2.5, 'E5', 0.5], [3, 'C#5', 0.5], [3.5, 'E5', 0.5]],
      [[0, 'D5', 2]],
    ],
    // nota que camina al siguiente acorde: medio tono abajo de su tónica (si está en la escala; si no,
    // un tono abajo). Si el acorde no cambia, la octava.
    walk(o, next) {
      const R = o.ch.bass;
      if (next.bass === R) return o.up(R, 12);
      const pc = (n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
      const half = o.up(next.bass, -1);
      return this.scale.includes((pc(half) + 12) % 12) ? half : o.up(next.bass, -2);
    },
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const fill = isFill(o);
      const k = o.b % this.chords.length;
      const next = this.chords[(o.b + 1) % this.chords.length];
      // teclado a contratiempo ("chucu-chucu"), corto
      [0.5, 1.5, 2.5, 3.5].forEach((b) => I.arp.triggerAttackRelease(ch.pad, spb * 0.24, at(b), 0.38));
      // bajo eléctrico rodando: negra y dos corcheas (tónica; quinta y octava; quinta; tónica y la que camina)
      const R = ch.bass;
      [[0, R, 0.8], [1, up(R, 7), 0.42], [1.5, up(R, 12), 0.42], [2, up(R, 7), 0.8], [3, R, 0.42], [3.5, this.walk(o, next), 0.42]]
        .forEach(([b, n, d], i) => I.bass.triggerAttackRelease(n, d * spb, at(b), i % 2 ? 0.72 : 0.88));
      // bombo en el 1 y el 3
      I.kick.triggerAttackRelease('D2', spb, at(0), 0.66);
      I.kick.triggerAttackRelease('D2', spb, at(2), 0.5);
      // güiro sin parar: raspado largo en cada pulso y dos cortos
      for (let b = 0; b < 4; b++) {
        I.guiro.triggerAttackRelease(spb * 0.45, at(b), b % 2 ? 0.56 : 0.5);
        I.guiro.triggerAttackRelease(0.04, at(b + 0.5), 0.3);
        I.guiro.triggerAttackRelease(0.04, at(b + 0.75), 0.36);
      }
      // congas: tumbao cumbiero (talón, punta, slap, abierto, talón, punta, abierto, abierto)
      if (L >= 1) {
        const last = oddTurn(o) ? 'C4' : 'G4';
        [[0, 'C3', 0.4], [0.5, 'D3', 0.25], [1, 'E4', 0.6], [1.5, 'G4', 0.45], [2, 'C3', 0.4], [2.5, 'D3', 0.25], [3, 'G4', 0.6], [3.5, last, 0.55]]
          .filter(([b]) => !fill || b < 3)
          .forEach(([b, s, v]) => I.conga.triggerAttackRelease(s, 0.1, at(b), v));
      }
      if (L >= 2) {
        // campana en negras (abierta en el 1 y el 3); con todo, también el "y" del 4
        [0, 1, 2, 3].forEach((b) => I.hat.triggerAttackRelease(0.1, at(b), b % 2 ? 0.4 : 0.62));
        if (L >= 3 && !fill) I.hat.triggerAttackRelease(0.1, at(3.5), 0.5);
        // timbal: un golpe de aro en el "y" del 4, cada dos compases
        if (!fill && o.b % 2 === 1) I.snare.triggerAttackRelease(0.1, at(3.5), 0.85);
        // el segundo teclado contesta cuando la melodía se queda en una nota larga
        if (ch.echo === 2) {
          const t = [up(ch.pad[0], 12), up(ch.pad[1], 12), up(ch.pad[2], 12), up(ch.pad[0], 24)];
          [[2.5, t[0], 0.25], [2.75, t[1], 0.25], [3, t[2], 0.5], [3.5, t[3], 0.5]].forEach(([b, n, d]) => I.keys.triggerAttackRelease(n, d * spb, at(b), 0.32));
        }
      }
      // el coro: "aah" en el estribillo (con todo, en toda la vuelta)
      if ((L >= 2 && k >= 8) || L >= 3) I.strings.triggerAttackRelease(ch.pad, spb * 3.9, at(0), 0.4);
      // con todo, palmas en el 2 y el 4
      if (L >= 3) {
        I.clap.triggerAttackRelease(0.06, at(1), 0.42);
        I.clap.triggerAttackRelease(0.06, at(3), 0.42);
      }
      // remate: repique de congas y timbal al final de la frase
      if (fill) {
        if (L >= 1) [[3, 'C5'], [3.25, 'G4'], [3.5, 'C5'], [3.75, 'C4']].forEach(([b, s], i) => I.conga.triggerAttackRelease(s, 0.1, at(b), 0.5 + i * 0.08));
        roll(o, 'snare', 3, 0.3, 0.72);
      }
      // el sonidero avienta el eco sobre la nota larga del final de cada frase
      if (!o.intro && L >= 1 && ch.echo != null) o.echo?.(at(ch.echo), 0.75, spb * 1.5);
    },
  },
  {
    // Huapango romántico con banda sinaloense (original de Batuta; solo imita el estilo).
    // Cada compás del motor son dos de 6/8: el primero en 6/8 (dos pulsos de tres corcheas) y el
    // segundo "a la sesquiáltera", como 3/4 (tres negras). La tambora y la tuba lo marcan:
    // bum . . bum . . | bum . chis . chis .
    // La racha suma capas: tuba y tambora; el clarinete con la melodía; charchetas, trompetas
    // (doblando al clarinete), trombones y segundo clarinete en terceras; y con todo, respuestas
    // de los metales, la tuba que camina en corcheas, adornos del clarinete y remates de tarola.
    id: 'malecon',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [
      { kind: 'clarinet', layer: 1, plays: ['lead'] }, // primer clarinete: la melodía
      { kind: 'tuba', layer: 0, plays: ['bass'] },
      { kind: 'tambora', layer: 0, plays: ['kick', 'ohat', 'crash'] }, // la tambora con su platillo encima
      { kind: 'trumpet', layer: 2, plays: ['stab'] }, // trompetas: doblan la melodía, respuestas y pegues
      { kind: 'trombone', layer: 2, plays: ['brass', 'strings'] }, // trombones: colchón, pegues y respuestas
      { kind: 'clarinet', layer: 2, plays: ['synth'] }, // segundo clarinete, en terceras
      { kind: 'trumpet', layer: 2, plays: ['keys'] }, // la charcheta (armonía a contratiempo)
      { kind: 'drums', layer: 3, plays: ['snare'] }, // la tarola: redobles y remates
      { kind: 'pareja', layer: 2 }, // una pareja baila el huapango
    ],
    gain: -4, // dB, medido con un render sin ventana (Tone.Offline) para igualar a las demás
    title: 'Amor de malecón',
    genre: 'Banda sinaloense',
    bpm: 104, // negras con puntillo (corcheas a 312)
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'stab', // el acierto: un pegue de las trompetas
    voices: {
      lead: 'clarinete',
      synth: 'clarinete2',
      bass: 'tuba',
      keys: 'charcheta',
      brass: 'trombon',
      strings: 'trombonLargo', // (también el acorde largo del final)
      stab: 'trompetas',
      kick: 'tamboraSin',
      ohat: 'platillo',
      snare: 'tarola',
      crash: 'crash',
    },
    double: { inst: 'stab', oct: 0, vel: 0.3 }, // con racha, las trompetas doblan al clarinete
    // lift: 2 (el de siempre): el último tramo sube un tono, de si bemol a do
    scale: [10, 0, 2, 3, 5, 7, 9], // si bemol mayor
    // Además de pad (para el acierto y el final) y bass, cada compás trae, en corcheas (0 a 11):
    //   q = la quinta de la tuba (corchea 3); walk = la tuba en la mitad de 3/4 (corcheas 6, 8 y 10),
    //   que camina hacia el bajo del compás siguiente; run = la tuba "arremangada" en corcheas (capa 3);
    //   ar / ar2 = las charchetas (en la mitad de 6/8 y en la de 3/4); tb / tb2 = el colchón de trombones;
    //   resp = respuestas de los metales [corchea, notas, corcheas, papel]; rem = el remate (pegues);
    //   floreo = el adorno del segundo clarinete antes del remate (seisillo de semicorcheas).
    chords: [
      // ----- verso -----
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1', q: 'F2', walk: ['Bb1', 'C2', 'D2'], ar: ['F3', 'Bb3', 'D4'], tb: ['D3', 'F3'] },
      { pad: ['G3', 'Bb3', 'Eb4'], bass: 'Eb2', q: 'Bb1', walk: ['Eb2', 'F2', 'G2'], ar: ['G3', 'Bb3', 'Eb4'], tb: ['Eb3', 'G3'] },
      { pad: ['A3', 'C4', 'Eb4'], bass: 'F2', q: 'C2', walk: ['F2', 'Eb2', 'C2'], ar: ['F3', 'A3', 'C4'], tb: ['F3', 'A3'] },
      {
        pad: ['F3', 'Bb3', 'D4'],
        bass: 'Bb1',
        q: 'F2',
        walk: ['Bb1', 'D2', 'F2'],
        run: ['Bb1', 'C2', 'D2', 'Eb2', 'F2', 'F#2'],
        ar: ['F3', 'Bb3', 'D4'],
        tb: ['D3', 'F3'],
        // las trompetas contestan mientras el clarinete respira
        resp: [[6, ['D5', 'F5'], 1, 'stab'], [7, ['Eb5', 'G5'], 1, 'stab'], [8, ['F5', 'Bb5'], 2, 'stab'], [10, ['D5', 'F5'], 1, 'stab'], [11, ['C5', 'Eb5'], 1, 'stab']],
      },
      { pad: ['G3', 'Bb3', 'D4'], bass: 'G2', q: 'D2', walk: ['G2', 'F2', 'D2'], ar: ['G3', 'Bb3', 'D4'], tb: ['D3', 'G3'] },
      { pad: ['G3', 'C4', 'Eb4'], bass: 'C2', q: 'G1', walk: ['C2', 'Eb2', 'G2'], ar: ['G3', 'C4', 'Eb4'], tb: ['Eb3', 'G3'] },
      { pad: ['A3', 'C4', 'Eb4'], bass: 'F2', q: 'C2', walk: ['F2', 'A2', 'C2'], ar: ['F3', 'A3', 'C4'], tb: ['F3', 'A3'] },
      {
        pad: ['A3', 'C4', 'Eb4'],
        bass: 'F2',
        q: 'C2',
        walk: ['F2', 'C2', 'D2'],
        ar: ['F3', 'A3', 'C4'],
        tb: ['Eb3', 'A3'],
        rem: { tp: ['A4', 'C5', 'Eb5'], tb: ['F3', 'A3', 'Eb4'] },
        floreo: ['C5', 'D5', 'Eb5', 'F5', 'G5', 'A5'], // sube al remate
      },
      // ----- coro -----
      { pad: ['G3', 'Bb3', 'Eb4'], bass: 'Eb2', q: 'Bb1', walk: ['Eb2', 'G2', 'F2'], ar: ['G3', 'Bb3', 'Eb4'], tb: ['Eb3', 'G3'] },
      { pad: ['F3', 'Bb3', 'D4'], bass: 'Bb1', q: 'F2', walk: ['Bb1', 'F2', 'D2'], ar: ['F3', 'Bb3', 'D4'], tb: ['D3', 'F3'] },
      { pad: ['G3', 'C4', 'Eb4'], bass: 'C2', q: 'G1', walk: ['F2', 'Eb2', 'C2'], ar: ['G3', 'C4', 'Eb4'], ar2: ['F3', 'A3', 'C4'], tb: ['Eb3', 'G3'], tb2: ['Eb3', 'A3'] },
      {
        pad: ['F3', 'Bb3', 'D4'],
        bass: 'Bb1',
        q: 'F2',
        walk: ['Bb1', 'C2', 'D2'],
        ar: ['F3', 'Bb3', 'D4'],
        ar2: ['F3', 'Ab3', 'D4'],
        tb: ['D3', 'F3'],
        tb2: ['D3', 'Ab3'],
        // ahora contestan los trombones, subiendo en terceras hacia el mi bemol
        resp: [[6, ['D3', 'F3'], 1, 'brass'], [7, ['Eb3', 'G3'], 1, 'brass'], [8, ['F3', 'Ab3'], 1, 'brass'], [9, ['G3', 'Bb3'], 1, 'brass'], [10, ['Ab3', 'C4'], 2, 'brass']],
      },
      { pad: ['G3', 'Bb3', 'Eb4'], bass: 'Eb2', q: 'Bb1', walk: ['Eb2', 'G2', 'F2'], ar: ['G3', 'Bb3', 'Eb4'], tb: ['Eb3', 'G3'] },
      {
        pad: ['F3', 'Bb3', 'D4'],
        bass: 'Bb1',
        q: 'F2',
        walk: ['G2', 'F2', 'D2'],
        run: ['G2', 'F2', 'D2', 'C2', 'Bb1', 'B1'],
        ar: ['F3', 'Bb3', 'D4'],
        ar2: ['G3', 'Bb3', 'D4'],
        tb: ['D3', 'F3'],
        tb2: ['D3', 'G3'],
      },
      { pad: ['G3', 'C4', 'Eb4'], bass: 'C2', q: 'G1', walk: ['F2', 'Eb2', 'C2'], ar: ['G3', 'C4', 'Eb4'], ar2: ['F3', 'A3', 'C4'], tb: ['Eb3', 'G3'], tb2: ['Eb3', 'A3'] },
      {
        pad: ['F3', 'Bb3', 'D4'],
        bass: 'Bb1',
        q: 'F2',
        walk: ['Bb1', 'D2', 'C2'],
        ar: ['F3', 'Bb3', 'D4'],
        tb: ['D3', 'F3'],
        rem: { tp: ['Bb4', 'D5', 'F5'], tb: ['F3', 'Bb3', 'D4'] },
        floreo: ['F5', 'Eb5', 'D5', 'C5', 'Bb4', 'A4'], // baja al remate
      },
    ],
    // El primer clarinete. Melodía original; en la mitad de 6/8 frases de negra con puntillo,
    // en la de 3/4 negras (la sesquiáltera del huapango). Los mordentes (Bb-C-Bb) son adornos.
    melody: t8([
      // verso
      [[0, 'F4', 1], [1, 'Bb4', 1], [2, 'D5', 1], [3, 'F5', 3], [6, 'D5', 2], [8, 'C5', 2], [10, 'D5', 2]],
      [[0, 'Eb5', 3], [3, 'G4', 2], [5, 'Bb4', 1], [6, 'Eb5', 2], [8, 'G5', 2], [10, 'F5', 1], [11, 'Eb5', 1]],
      [[0, 'D5', 1], [1, 'C5', 2], [3, 'A4', 2], [5, 'C5', 1], [6, 'Eb5', 3], [9, 'D5', 1], [10, 'C5', 2]],
      [[0, 'D5', 2], [2, 'C5', 1], [3, 'Bb4', 0.5], [3.5, 'C5', 0.5], [4, 'Bb4', 2]],
      [[0, 'D5', 3], [3, 'G5', 3], [6, 'F5', 2], [8, 'D5', 2], [10, 'Bb4', 2]],
      [[0, 'C5', 3], [3, 'Eb5', 3], [6, 'C5', 2], [8, 'G4', 2], [10, 'A4', 2]],
      [[0, 'A4', 1], [1, 'C5', 1], [2, 'Eb5', 1], [3, 'F5', 3], [6, 'Eb5', 2], [8, 'D5', 1], [9, 'C5', 1], [10, 'A4', 2]],
      [[0, 'F5', 2], [2, 'Eb5', 1], [3, 'C5', 3]],
      // coro
      [[0, 'Eb5', 1], [1, 'F5', 1], [2, 'G5', 4], [6, 'F5', 2], [8, 'Eb5', 2], [10, 'Bb4', 2]],
      [[0, 'D5', 3], [3, 'F5', 3], [6, 'D5', 2], [8, 'Bb4', 2], [10, 'C5', 1], [11, 'D5', 1]],
      [[0, 'G5', 2], [2, 'Eb5', 1], [3, 'C5', 3], [6, 'A4', 2], [8, 'C5', 2], [10, 'Eb5', 2]],
      [[0, 'D5', 1], [1, 'C5', 1], [2, 'D5', 4], [10, 'C5', 1], [11, 'D5', 1]],
      [[0, 'Eb5', 3], [3, 'G5', 3], [6, 'Bb5', 3], [9, 'G5', 1], [10, 'F5', 2]],
      [[0, 'F5', 2], [2, 'D5', 1], [3, 'F5', 3], [6, 'Bb4', 2], [8, 'D5', 2], [10, 'G5', 2]],
      [[0, 'Eb5', 3], [3, 'C5', 2], [5, 'Eb5', 1], [6, 'C5', 2], [8, 'A4', 1], [9, 'Bb4', 1], [10, 'C5', 1], [11, 'A4', 1]],
      [[0, 'Bb4', 5]],
    ]),
    groove(o) {
      const { I, at, ch, spb, L, b } = o;
      const e8 = (e) => at(e / 3); // la corchea e del compás (0 a 11)
      const len = (e) => (spb * e) / 3; // e corcheas, en segundos
      const fill = isFill(o); // último compás de la frase: remate
      const rem = fill && L >= 2 && ch.rem; // al remate le entran los metales desde la capa 2
      const resp = L >= 3 ? ch.resp : null;
      const coro = b % this.chords.length >= 8;
  
      // tuba: tónica y quinta en el 6/8; en el 3/4 camina hacia el compás que sigue
      // (con todo, en algunos compases corre en corcheas); en el remate, pega con la banda
      const tuba = [[0, ch.bass, 2.6], [3, ch.q, 2.6]];
      if (fill) tuba.push([6, ch.bass, 1], [8, ch.bass, 1], [10, ch.bass, 1.8]);
      else if (L >= 3 && ch.run) ch.run.forEach((n, k) => tuba.push([6 + k, n, 0.9]));
      else ch.walk.forEach((n, k) => tuba.push([6 + 2 * k, n, 1.8]));
      tuba.forEach(([e, n, d]) => I.bass.triggerAttackRelease(n, len(d), e8(e), e === 0 ? 0.9 : 0.75));
  
      // tambora: bum . . bum . . | bum . . . . . ; su platillo hace el "chis" de la mitad de 3/4
      const bombo = fill ? [[0, 0.85], [3, 0.5], [6, 0.8], [8, 0.8], [10, 0.95]] : [[0, 0.85], [3, 0.5], [6, 0.75]];
      bombo.forEach(([e, v]) => I.kick.triggerAttackRelease('C2', len(e === 10 ? 4 : 1), e8(e), v));
      const plat = fill ? [[6, 0.55, 1], [8, 0.55, 1], [10, 0.7, 6]] : [...(L >= 2 ? [[3, 0.3, 1]] : []), [8, 0.4, 1], [10, 0.45, 1]];
      plat.forEach(([e, v, d]) => I.ohat.triggerAttackRelease(len(d), e8(e), v));
  
      // charchetas: el acorde a contratiempo (pa-pa en el 6/8, en el 2 y el 3 del 3/4)
      if (L >= 2) {
        const a2 = ch.ar2 || ch.ar;
        [[1, 0.32], [2, 0.4], [4, 0.32], [5, 0.4]].forEach(([e, v]) => I.keys.triggerAttackRelease(ch.ar, len(0.8), e8(e), v));
        const hits = fill ? [[6, 0.5], [8, 0.5], [10, 0.6]] : [[8, 0.42], [10, 0.42]];
        hits.forEach(([e, v]) => I.keys.triggerAttackRelease(a2, len(0.8), e8(e), v));
      }
  
      // trombones: el colchón (en el coro desde la capa 2; en el verso, con todo)
      if (!fill && (L >= 3 || (L >= 2 && coro))) {
        I.strings.triggerAttackRelease(ch.tb, len(5.6), e8(0), 0.3);
        if (!resp) I.strings.triggerAttackRelease(ch.tb2 || ch.tb, len(5.6), e8(6), 0.28);
      }
  
      // remate: ta, ta, ¡tan! (trompetas y trombones con la tuba, la tambora y la tarola)
      if (rem) {
        [[6, 0.7, 1], [8, 0.7, 1], [10, 0.85, 3]].forEach(([e, v, d]) => {
          I.stab.triggerAttackRelease(rem.tp, len(d * 0.8), e8(e), v);
          I.brass.triggerAttackRelease(rem.tb, len(d * 0.8), e8(e), v);
        });
      }
  
      // con todo: las respuestas de los metales mientras el clarinete respira
      if (resp) resp.forEach(([e, notes, d, inst]) => I[inst].triggerAttackRelease(notes, len(d * 0.85), e8(e), 0.55));
  
      // segundo clarinete: terceras abajo de la melodía (o la nota del acorde que sigue, si la
      // tercera roza el acorde); con todo, antes del remate hace un floreo en semicorcheas
      if (L >= 2 && !o.sour && !o.intro) {
        const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const midi = (n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (Number(n.slice(-1)) + 1);
        const name = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
        const tones = (half) => new Set((half ? [...(ch.ar2 || ch.ar), ...(ch.tb2 || ch.tb), ch.walk[0]] : [...ch.ar, ...ch.tb, ch.bass]).map((n) => midi(n) % 12));
        const second = (n, pcs) => {
          const m = midi(n);
          const third = [3, 4].map((d) => m - d).find((x) => this.scale.includes(x % 12)) ?? m - 3;
          const rubs = !pcs.has(third % 12) && [...pcs].some((p) => [1, 11].includes((third - p + 12) % 12));
          if (!rubs) return name(third);
          for (let d = 3; d <= 9; d++) if (pcs.has((m - d) % 12)) return name(m - d);
          return name(third);
        };
        const flo = L >= 3 && fill && ch.floreo;
        for (const [beat, n, d] of this.melody[b % this.melody.length]) {
          if (flo && beat >= 1 - 1e-6) break;
          I.synth.triggerAttackRelease(second(n, tones(beat >= 2)), spb * d * 0.9, at(beat), 0.5);
        }
        if (flo) flo.forEach((n, k) => I.synth.triggerAttackRelease(n, spb / 6, at(1 + k / 6), 0.45 + 0.05 * k));
      }
  
      // tarola (con todo): aro suave con el platillo, redoble corto al cerrar cada media frase,
      // y en el remate un redoble de seisillo que desemboca en los pegues
      if (L >= 3) {
        if (fill) {
          for (let k = 0; k < 6; k++) I.snare.triggerAttackRelease(0.06, at(1 + k / 6), 0.35 + 0.08 * k);
          [[6, 0.8], [8, 0.8], [10, 0.95]].forEach(([e, v]) => I.snare.triggerAttackRelease(0.1, e8(e), v));
        } else {
          I.snare.triggerAttackRelease(0.05, e8(8), 0.25);
          if (b % 4 === 3) for (let k = 0; k < 6; k++) I.snare.triggerAttackRelease(0.06, at(3 + k / 6), 0.3 + 0.06 * k);
          else I.snare.triggerAttackRelease(0.05, e8(10), 0.25);
        }
      }
    },
  },
  {
    id: 'paseo',
    dress: 'tux',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [{ kind: 'flute', layer: 1 }, { kind: 'violin', layer: 0, plays: ['strings', 'stab'] }, { kind: 'violin', layer: 0, plays: ['strings', 'stab'] }, { kind: 'cello', layer: 0 }, { kind: 'ubass', layer: 0 }, { kind: 'harp', layer: 2 }, { kind: 'trumpet', layer: 2 }, { kind: 'piano', layer: 1 }, { kind: 'drums', layer: 3 }],
    title: 'Paseo',
    genre: 'Pop orquestal',
    bpm: 100,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'brass',
    voices: { lead: 'flute', strings: 'strings', bass: ['pizz', -2], arp: 'harp', brass: 'brassStab', stab: ['violinSolo', -7], snare: 'snare', hat: 'hihat', crash: 'sus', keys: 'pianoSoft' },
    double: { inst: 'stab', oct: -12, vel: 0.45 }, // un violín solo
    chords: [
      { pad: ['E3', 'A3', 'C4'], bass: 'A1' },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['E3', 'G3', 'C4'], bass: 'C2' },
      { pad: ['D3', 'G3', 'B3'], bass: 'G1' },
      { pad: ['E3', 'A3', 'C4'], bass: 'A1' },
      { pad: ['F3', 'A3', 'C4'], bass: 'F1' },
      { pad: ['D3', 'G3', 'B3'], bass: 'G1' },
      { pad: ['E3', 'G#3', 'B3'], bass: 'E1' },
    ],
    melody: [
      [[0, 'A4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 1], [2, 'D5', 0.5], [2.5, 'C5', 0.5], [3, 'B4', 1]],
      [[0, 'C5', 1.5], [1.5, 'A4', 0.5], [2, 'F4', 1], [3, 'A4', 1]],
      [[0, 'G4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 1], [2, 'G5', 1], [3, 'E5', 1]],
      [[0, 'D5', 2], [2, 'B4', 1], [3, 'G4', 1]],
      [[0, 'A4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 1], [2, 'A5', 1], [3, 'G5', 1]],
      [[0, 'F5', 1.5], [1.5, 'E5', 0.5], [2, 'C5', 1], [3, 'A4', 1]],
      [[0, 'B4', 1], [1, 'D5', 1], [2, 'G5', 1], [3, 'F5', 1]],
      [[0, 'E5', 2], [2, 'G#4', 1], [3, 'B4', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L } = o;
      const fill = isFill(o);
      pad(o);
      for (let i = 0; i < 8; i++) I.bass.triggerAttackRelease(ch.bass, spb * 0.4, at(i / 2), i % 2 === 0 ? 0.85 : 0.6);
      I.kick.triggerAttackRelease('C1', spb, at(0), 0.6);
      I.kick.triggerAttackRelease('C1', spb, at(2), 0.55);
      // piano pop: el acorde en corcheas
      if (L >= 1) for (let i = 0; i < 8; i++) I.keys.triggerAttackRelease(ch.pad, spb * 0.42, at(i / 2), i % 2 ? 0.26 : 0.38);
      if (L >= 2) {
        arp8(o);
        const stab = ch.pad.map((n) => o.up(n, 12));
        [0, 1.5].forEach((b) => I.brass.triggerAttackRelease(stab, spb * 0.4, at(b), 0.7));
      }
      if (L >= 3) {
        I.snare.triggerAttackRelease(0.12, at(1), 0.55);
        if (fill) roll(o, 'snare', 3, 0.35, 0.75);
        else I.snare.triggerAttackRelease(0.12, at(3), 0.55);
        hats(o);
      }
    },
  },
  {
    id: 'tormenta',
    dress: 'tux',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    band: [{ kind: 'trumpet', layer: 1 }, { kind: 'violin', layer: 0, rate: 2 }, { kind: 'violin', layer: 0, rate: 2 }, { kind: 'cello', layer: 0 }, { kind: 'timpani', layer: 0, rate: 1 }, { kind: 'trombone', layer: 2 }, { kind: 'harp', layer: 2 }, { kind: 'piano', layer: 1 }, { kind: 'drums', layer: 3, plays: ['snare', 'hat', 'crash'] }],
    title: 'Tormenta',
    genre: 'Soundtrack épico',
    bpm: 132,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'brass',
    voices: { lead: 'trumpet', strings: 'strings', bass: 'cbassShort', kick: 'timpaniShort', arp: 'harp', brass: 'tromboneStab', snare: 'snare', hat: 'hihat', crash: 'sus', keys: 'piano' },
    double: { inst: 'brass', oct: -12, vel: 0.5 },
    chords: [
      { pad: ['D3', 'F3', 'A3'], bass: 'D2' },
      { pad: ['D3', 'F3', 'A#3'], bass: 'A#1' },
      { pad: ['E3', 'G3', 'C4'], bass: 'C2' },
      { pad: ['E3', 'A3', 'C#4'], bass: 'A1' },
      { pad: ['D3', 'F3', 'A3'], bass: 'D2' },
      { pad: ['D3', 'F3', 'A#3'], bass: 'A#1' },
      { pad: ['D3', 'G3', 'A#3'], bass: 'G1' },
      { pad: ['E3', 'A3', 'C#4'], bass: 'A1' },
    ],
    melody: [
      [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'A5', 0.5], [1.5, 'F5', 0.5], [2, 'D5', 0.5], [2.5, 'F5', 0.5], [3, 'A5', 1]],
      [[0, 'A#5', 0.5], [0.5, 'A5', 0.5], [1, 'F5', 0.5], [1.5, 'D5', 0.5], [2, 'F5', 1], [3, 'D5', 1]],
      [[0, 'C5', 0.5], [0.5, 'E5', 0.5], [1, 'G5', 0.5], [1.5, 'E5', 0.5], [2, 'C6', 1], [3, 'G5', 1]],
      [[0, 'A5', 1.5], [1.5, 'G5', 0.5], [2, 'E5', 1], [3, 'C#5', 1]],
      [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'A5', 0.5], [1.5, 'F5', 0.5], [2, 'D5', 0.5], [2.5, 'F5', 0.5], [3, 'A5', 1]],
      [[0, 'D6', 1], [1, 'A#5', 0.5], [1.5, 'A5', 0.5], [2, 'F5', 1], [3, 'D5', 1]],
      [[0, 'G5', 0.5], [0.5, 'A#5', 0.5], [1, 'D6', 1], [2, 'A#5', 0.5], [2.5, 'G5', 0.5], [3, 'D5', 1]],
      [[0, 'E5', 0.5], [0.5, 'C#5', 0.5], [1, 'A4', 1], [2, 'C#5', 1], [3, 'E5', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      pad(o);
      for (let i = 0; i < 8; i++) I.bass.triggerAttackRelease(i % 2 ? up(ch.bass, 12) : ch.bass, spb * 0.4, at(i / 2), i % 2 === 0 ? 0.85 : 0.6);
      const fill = isFill(o);
      // Los instrumentos de una sola voz se programan siempre en orden de tiempo.
      const kicks = (L >= 3 ? [0, 1, 2, 2.5, 3] : [0, 1, 2, 3]).filter((b) => !fill || b < 3);
      // timbales afinados en el bajo del acorde; al final de la frase, redoble
      kicks.forEach((b) => I.kick.triggerAttackRelease(ch.bass, spb * 0.5, at(b), b === 0 ? 0.65 : b === 2.5 ? 0.4 : 0.5));
      if (fill) roll(o, 'kick', 3, 0.4, 0.8, [ch.bass]);
      // piano: octavas graves en corcheas, como en una película de acción
      if (L >= 1) for (let i = 0; i < 8; i++) I.keys.triggerAttackRelease([up(ch.bass, 12), up(ch.bass, 24)], spb * 0.4, at(i / 2), i % 2 ? 0.3 : 0.45);
      if (L >= 2) {
        arp8(o);
        const stab = ch.pad.map((n) => up(n, 12));
        [0, 1.5, 3].forEach((b) => I.brass.triggerAttackRelease(stab, spb * 0.4, at(b), 0.7));
      }
      if (L >= 3) {
        I.snare.triggerAttackRelease(0.12, at(1), 0.6);
        if (fill) roll(o, 'snare', 3, 0.4, 0.8);
        else I.snare.triggerAttackRelease(0.12, at(3), 0.6);
        hats(o, 0.5, 0.5, 0.3);
      }
    },
  },
  {
    id: 'neon',
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    // (el del keytar lleva el lead y los "vocal chops"; el DJ, batería, bajo y el ruido que sube)
    band: [{ kind: 'keytar', layer: 1, plays: ['saw', 'keys'] }, { kind: 'dj', layer: 0, plays: ['kick', 'bass', 'ohat', 'clap', 'hat', 'snare', 'guiro'] }, { kind: 'keyboard', layer: 0, style: 'pad' }, { kind: 'keyboard', layer: 2, style: 'arp' }, { kind: 'dancer', layer: 3 }, { kind: 'dancer', layer: 3 }],
    gain: -0.5, // dB, medido con tools/measure.mjs para igualar volúmenes
    title: 'Neón',
    genre: 'Electrónica',
    bpm: 140,
    windowBars: 2,
    lead: 'saw',
    hitVoice: 'stab',
    voices: { kick: ['k909', -3], clap: 'c909', hat: ['h909', 3], ohat: ['o909', 4], snare: 's909', crash: 'cy909' },
    // big room: supersierras (lead, acordes que bombean con el bombo, pegue y arpegio), bajo rodante,
    // "vocal chops" con autotune y el ruido que sube al final de cada frase (papel guiro)
    synths: { saw: 'sawLead', strings: 'sawPad', stab: 'sawStab', arp: 'sawPluck', bass: 'bassRoll', keys: 'vozChop', guiro: 'whoosh' },
    // con racha, los "vocal chops" doblan la melodía una octava arriba
    double: { inst: 'keys', oct: 12, vel: 0.55 },
    chords: [
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['G3', 'B3', 'D4'], bass: 'G1' },
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['A3', 'C4', 'F4'], bass: 'F1' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['G#3', 'B3', 'E4'], bass: 'E1' },
    ],
    melody: [
      [[0, 'E4', 0.5], [0.5, 'A4', 0.5], [1, 'C5', 0.5], [1.5, 'B4', 0.5], [2, 'A4', 0.5], [2.5, 'E4', 0.5], [3, 'G4', 0.5], [3.5, 'A4', 0.5]],
      [[0, 'F4', 0.5], [0.5, 'A4', 0.5], [1, 'C5', 0.5], [1.5, 'A4', 0.5], [2, 'F4', 1], [3, 'E4', 0.5], [3.5, 'F4', 0.5]],
      [[0, 'G4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 0.5], [1.5, 'D5', 0.5], [2, 'C5', 0.5], [2.5, 'G4', 0.5], [3, 'E4', 1]],
      [[0, 'D4', 0.5], [0.5, 'G4', 0.5], [1, 'B4', 1], [2, 'A4', 0.5], [2.5, 'G4', 0.5], [3, 'D4', 1]],
      [[0, 'E4', 0.5], [0.5, 'A4', 0.5], [1, 'C5', 0.5], [1.5, 'B4', 0.5], [2, 'A4', 0.5], [2.5, 'C5', 0.5], [3, 'E5', 1]],
      [[0, 'F5', 1], [1, 'E5', 0.5], [1.5, 'C5', 0.5], [2, 'A4', 1], [3, 'C5', 1]],
      [[0, 'E5', 0.5], [0.5, 'D5', 0.5], [1, 'C5', 0.5], [1.5, 'G4', 0.5], [2, 'E4', 0.5], [2.5, 'G4', 0.5], [3, 'C5', 1]],
      [[0, 'B4', 1], [1, 'G#4', 0.5], [1.5, 'E4', 0.5], [2, 'B4', 1], [3, 'G#4', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const fill = isFill(o);
      // bombo en cada pulso; el pad y el bajo "respiran" con él (sidechain).
      // Al final de la frase el bombo se calla en el 4 y la caja sube en redoble.
      for (let k = 0; k < (fill ? 3 : 4); k++) {
        I.kick.triggerAttackRelease('C1', spb * 0.5, at(k), 0.95);
        o.duck(at(k));
      }
      if (fill) roll(o, 'snare', 2, 0.18, 0.75);
      // el ruido que sube los dos últimos compases de la frase, hasta el platillo de la siguiente
      if (!o.intro && L >= 1 && o.b % 8 === 6) I.guiro.triggerAttackRelease(spb * 8, at(0), 0.8);
      // bajo rodante: tres semicorcheas entre bombo y bombo
      const R = up(ch.bass, 12);
      for (let k = 0; k < 4; k++) [0.25, 0.5, 0.75].forEach((x) => I.bass.triggerAttackRelease(R, spb * 0.2, at(k + x), x === 0.5 ? 0.85 : 0.6));
      // hat abierto a contratiempo
      for (let k = 0; k < 4; k++) I.ohat.triggerAttackRelease(spb * 0.35, at(k + 0.5), 0.55);
      pad(o, 0.45);
      if (L >= 2) {
        // arpegio de semicorcheas
        const tones = [...ch.pad, ...ch.pad.map((n) => up(n, 12))];
        [0, 2, 4, 3, 1, 3, 5, 4, 0, 2, 4, 3, 5, 4, 3, 2].forEach((idx, i) => I.arp.triggerAttackRelease(up(tones[idx], 12), spb * 0.2, at(i / 4), i % 4 === 0 ? 0.5 : 0.32));
        // palmas en el 2 y el 4
        I.clap.triggerAttackRelease(0.08, at(1), 0.8);
        I.clap.triggerAttackRelease(0.08, at(3), 0.8);
      }
      if (L >= 3) {
        // con todo: caja encima de las palmas (menos en el remate, que trae su redoble) y hats en semicorcheas
        if (!fill) [1, 3].forEach((b) => I.snare.triggerAttackRelease(0.1, at(b), 0.5));
        hats(o, 0.25, 0.32, 0.18);
      }
    },
  },
  // ---------- piezas clásicas (dominio público; los arreglos son de Batuta) ----------
  {
    // Mozart, Sonata para piano K. 331, tercer movimiento: Rondo alla turca (1783).
    // Las notas vienen de la partitura (Alte Mozart-Ausgabe); dos compases de 2/4 por compás.
    // Vuelta de 16: tema (dos veces), la parte en do mayor y el tema con su cadencia.
    id: 'turca',
    dress: 'tux',
    gain: 2, // dB, medido con el e2e para igualar volúmenes
    // el piano toca la melodía desde el centro; con racha entran las cuerdas, y con todo la
    // banda "a la turca" (bombo y platillo) y la flauta doblando la melodía
    band: [
      { kind: 'piano', layer: 1, always: true, plays: ['lead', 'keys'], seat: [0.44, 0.84] },
      { kind: 'violin', layer: 2, plays: ['strings', 'stab'] },
      { kind: 'violin', layer: 2, plays: ['strings', 'stab'] },
      { kind: 'cello', layer: 0, plays: ['bass'] },
      { kind: 'flute', layer: 3, plays: ['synth'] },
      { kind: 'ubass', layer: 0 },
      { kind: 'drums', layer: 3, plays: ['kick', 'ohat', 'crash'] },
    ],
    title: 'Marcha turca',
    genre: 'Sonata de Mozart',
    bpm: 116,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'keys',
    lift: 0,
    voices: { lead: 'pianoLead', keys: 'pianoSoft', strings: 'strings', bass: 'pizz', kick: 'bdrum', stab: ['violinSolo', -7], ohat: 'cymShort', synth: 'flute', crash: 'crash', snare: 'snare' },
    double: { inst: 'stab', oct: -12, vel: 0.4 }, // un violín solo
    scale: A_MINOR,
    chords: [
      { pad: ['A3', 'C4', 'E4'], bass: 'A2', lh: lh('A3|C4 E4|C4 E4|C4 E4|A3|C4 E4|C4 E4|C4 E4') },
      { pad: ['A3', 'C4', 'E4'], bass: 'A2', lh: lh('A3|C4 E4|A3|C4 E4|A3|C4 E4|C4 E4|C4 E4') },
      {
        pad: ['G3', 'B3', 'E4'],
        bass: 'E2',
        lh: lh('E3|B3 E4|B3 E4|B3 E4|E3|B3 E4|B3 E4|B3 E4'),
        inner: [[0.5, 'F#5', 0.5], [1, 'E5', 0.5], [1.5, 'F#5', 0.25], [2.5, 'F#5', 0.5], [3, 'E5', 0.5], [3.5, 'F#5', 0.25]],
      },
      { pad: ['G3', 'B3', 'E4'], bass: 'E2', lh: lh('E3|B3 E4|B2|B3|E3|-|-|-'), inner: [[0.5, 'F#5', 0.5], [1, 'E5', 0.5], [1.5, 'D#5', 0.5]] },
      { pad: ['A3', 'C4', 'E4'], bass: 'A2', lh: lh('A3|C4 E4|C4 E4|C4 E4|A3|C4 E4|C4 E4|C4 E4') },
      { pad: ['A3', 'C4', 'E4'], bass: 'A2', lh: lh('A3|C4 E4|A3|C4 E4|A3|C4 E4|C4 E4|C4 E4') },
      {
        pad: ['G3', 'B3', 'E4'],
        bass: 'E2',
        lh: lh('E3|B3 E4|B3 E4|B3 E4|E3|B3 E4|B3 E4|B3 E4'),
        inner: [[0.5, 'F#5', 0.5], [1, 'E5', 0.5], [1.5, 'F#5', 0.25], [2.5, 'F#5', 0.5], [3, 'E5', 0.5], [3.5, 'F#5', 0.25]],
      },
      {
        pad: ['G3', 'B3', 'E4'],
        pad2: ['E3', 'G3', 'C4'],
        bass: 'E2',
        lh: lh('E3|B3 E4|B2|B3|E3|-|-|-'),
        inner: [[0.5, 'F#5', 0.5], [1, 'E5', 0.5], [1.5, 'D#5', 0.5], [3, 'C5', 0.5], [3.5, 'D5', 0.5]],
      },
      { pad: ['E3', 'G3', 'C4'], pad2: ['D3', 'G3', 'B3'], bass: 'C2', bass2: 'G1', lh: lh('C3|C4|E3|E4|G3|-|-|-'), inner: [[0, 'E5', 0.5], [0.5, 'E5', 0.5], [2, 'B4', 0.5], [2.5, 'G4', 0.5], [3, 'C5', 0.5], [3.5, 'D5', 0.5]] },
      { pad: ['E3', 'G3', 'C4'], pad2: ['D3', 'G3', 'B3'], bass: 'C2', bass2: 'G1', lh: lh('C3|C4|E3|E4|G3|-|-|-'), inner: [[0, 'E5', 0.5], [0.5, 'E5', 0.5], [2, 'B4', 1], [3, 'A4', 0.5], [3.5, 'B4', 0.5]] },
      { pad: ['A3', 'C4', 'E4'], pad2: ['G#3', 'B3', 'E4'], bass: 'A1', bass2: 'E2', lh: lh('A2|A3|C3|C4|E3|-|-|-'), inner: [[0, 'C5', 0.5], [0.5, 'C5', 0.5], [2, 'G#4', 0.5], [2.5, 'E4', 0.5], [3, 'A4', 0.5], [3.5, 'B4', 0.5]] },
      { pad: ['A3', 'C4', 'E4'], pad2: ['G#3', 'B3', 'E4'], bass: 'A1', bass2: 'E2', lh: lh('A2|A3|C3|C4|E3|-|-|-'), inner: [[0, 'C5', 0.5], [0.5, 'C5', 0.5], [2, 'G#4', 1]] },
      { pad: ['A3', 'C4', 'E4'], bass: 'A2', lh: lh('A3|C4 E4|C4 E4|C4 E4|A3|C4 E4|C4 E4|C4 E4') },
      { pad: ['A3', 'C4', 'E4'], pad2: ['F3', 'A3', 'D#4'], bass: 'A2', bass2: 'F2', lh: lh('A3|C4 E4|A3|C4 E4|F3|A3 D#4|A3 D#4|A3 D#4') },
      { pad: ['E3', 'A3', 'C4'], pad2: ['D3', 'F3', 'B3'], bass: 'E2', bass2: 'C2', lh: lh('E3|A3 E4|D3|F3 B3|C3|E3 A3|D3|F3 B3') },
      { pad: ['E3', 'A3', 'C4'], pad2: ['A3', 'C4', 'E4'], bass: 'E2', bass2: 'A1', lh: lh('E3 A3|E3 A3|E3 G#3|E3 G#3|A2 A3|-|-|-') },
    ],
    melody: [
      // tema
      [[0, 'C5', 0.5], [1, 'D5', 0.25], [1.25, 'C5', 0.25], [1.5, 'B4', 0.25], [1.75, 'C5', 0.25], [2, 'E5', 0.5], [3, 'F5', 0.25], [3.25, 'E5', 0.25], [3.5, 'D#5', 0.25], [3.75, 'E5', 0.25]],
      [[0, 'B5', 0.25], [0.25, 'A5', 0.25], [0.5, 'G#5', 0.25], [0.75, 'A5', 0.25], [1, 'B5', 0.25], [1.25, 'A5', 0.25], [1.5, 'G#5', 0.25], [1.75, 'A5', 0.25], [2, 'C6', 1], [3, 'A5', 0.5], [3.5, 'C6', 0.25], [3.75, 'G5', 0.125], [3.875, 'A5', 0.125]],
      [[0, 'B5', 0.5], [0.5, 'A5', 0.5], [1, 'G5', 0.5], [1.5, 'A5', 0.25], [1.75, 'G5', 0.125], [1.875, 'A5', 0.125], [2, 'B5', 0.5], [2.5, 'A5', 0.5], [3, 'G5', 0.5], [3.5, 'A5', 0.25], [3.75, 'G5', 0.125], [3.875, 'A5', 0.125]],
      [[0, 'B5', 0.5], [0.5, 'A5', 0.5], [1, 'G5', 0.5], [1.5, 'F#5', 0.5], [2, 'E5', 1], [3, 'B4', 0.25], [3.25, 'A4', 0.25], [3.5, 'G#4', 0.25], [3.75, 'A4', 0.25]],
      // tema otra vez, con el segundo final
      [[0, 'C5', 0.5], [1, 'D5', 0.25], [1.25, 'C5', 0.25], [1.5, 'B4', 0.25], [1.75, 'C5', 0.25], [2, 'E5', 0.5], [3, 'F5', 0.25], [3.25, 'E5', 0.25], [3.5, 'D#5', 0.25], [3.75, 'E5', 0.25]],
      [[0, 'B5', 0.25], [0.25, 'A5', 0.25], [0.5, 'G#5', 0.25], [0.75, 'A5', 0.25], [1, 'B5', 0.25], [1.25, 'A5', 0.25], [1.5, 'G#5', 0.25], [1.75, 'A5', 0.25], [2, 'C6', 1], [3, 'A5', 0.5], [3.5, 'C6', 0.25], [3.75, 'G5', 0.125], [3.875, 'A5', 0.125]],
      [[0, 'B5', 0.5], [0.5, 'A5', 0.5], [1, 'G5', 0.5], [1.5, 'A5', 0.25], [1.75, 'G5', 0.125], [1.875, 'A5', 0.125], [2, 'B5', 0.5], [2.5, 'A5', 0.5], [3, 'G5', 0.5], [3.5, 'A5', 0.25], [3.75, 'G5', 0.125], [3.875, 'A5', 0.125]],
      [[0, 'B5', 0.5], [0.5, 'A5', 0.5], [1, 'G5', 0.5], [1.5, 'F#5', 0.5], [2, 'E5', 1], [3, 'E5', 0.5], [3.5, 'F5', 0.5]],
      // la parte en do mayor
      [[0, 'G5', 0.5], [0.5, 'G5', 0.5], [1, 'A5', 0.25], [1.25, 'G5', 0.25], [1.5, 'F5', 0.25], [1.75, 'E5', 0.25], [2, 'D5', 1], [3, 'E5', 0.5], [3.5, 'F5', 0.5]],
      [[0, 'G5', 0.5], [0.5, 'G5', 0.5], [1, 'A5', 0.25], [1.25, 'G5', 0.25], [1.5, 'F5', 0.25], [1.75, 'E5', 0.25], [2, 'D5', 1], [3, 'C5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'E5', 0.5], [0.5, 'E5', 0.5], [1, 'F5', 0.25], [1.25, 'E5', 0.25], [1.5, 'D5', 0.25], [1.75, 'C5', 0.25], [2, 'B4', 1], [3, 'C5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'E5', 0.5], [0.5, 'E5', 0.5], [1, 'F5', 0.25], [1.25, 'E5', 0.25], [1.5, 'D5', 0.25], [1.75, 'C5', 0.25], [2, 'B4', 1], [3, 'B4', 0.25], [3.25, 'A4', 0.25], [3.5, 'G#4', 0.25], [3.75, 'A4', 0.25]],
      // el tema y su cadencia (con el trino)
      [[0, 'C5', 0.5], [1, 'D5', 0.25], [1.25, 'C5', 0.25], [1.5, 'B4', 0.25], [1.75, 'C5', 0.25], [2, 'E5', 0.5], [3, 'F5', 0.25], [3.25, 'E5', 0.25], [3.5, 'D#5', 0.25], [3.75, 'E5', 0.25]],
      [[0, 'B5', 0.25], [0.25, 'A5', 0.25], [0.5, 'G#5', 0.25], [0.75, 'A5', 0.25], [1, 'B5', 0.25], [1.25, 'A5', 0.25], [1.5, 'G#5', 0.25], [1.75, 'A5', 0.25], [2, 'C6', 1], [3, 'A5', 0.5], [3.5, 'B5', 0.5]],
      [[0, 'C6', 0.5], [0.5, 'B5', 0.5], [1, 'A5', 0.5], [1.5, 'G#5', 0.5], [2, 'A5', 0.5], [2.5, 'E5', 0.5], [3, 'F5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'C5', 1], [1, 'C5', 0.125], [1.125, 'B4', 0.125], [1.25, 'C5', 0.125], [1.375, 'B4', 0.125], [1.5, 'C5', 0.125], [1.625, 'B4', 0.125], [1.75, 'A4', 0.125], [1.875, 'B4', 0.125], [2, 'A4', 1], [3, 'B4', 0.25], [3.25, 'A4', 0.25], [3.5, 'G#4', 0.25], [3.75, 'A4', 0.25]],
    ],
    groove(o) {
      const { I, at, ch, spb, L } = o;
      // mano izquierda del piano: el bajo y los acordes en corcheas, como en la partitura
      ch.lh.forEach((ev, i) => {
        if (ev) I.keys.triggerAttackRelease(ev, spb * (ch.lh[i + 1] === null ? 0.9 : 0.42), at(i / 2), i % 4 === 0 ? 0.52 : 0.36);
      });
      // las voces de en medio de la mano derecha (terceras y sextas), con la melodía
      if (!o.intro && L >= 1 && ch.inner) ch.inner.forEach(([b, n, d]) => I.keys.triggerAttackRelease(n, spb * d * 0.9, at(b), 0.4));
      // chelo y contrabajo en pizzicato, en cada medio compás
      I.bass.triggerAttackRelease(ch.bass, spb * 0.5, at(0), 0.75);
      I.bass.triggerAttackRelease(ch.bass2 || ch.bass, spb * 0.5, at(2), 0.65);
      // con racha, las cuerdas sostienen la armonía
      if (L >= 2) {
        I.strings.triggerAttackRelease(ch.pad, spb * 1.9, at(0), 0.3);
        I.strings.triggerAttackRelease(ch.pad2 || ch.pad, spb * 1.9, at(2), 0.28);
      }
      // con todo: la banda "a la turca" (bombo y platillo) y la flauta doblando la melodía
      if (L >= 3) {
        const fill = isFill(o);
        I.kick.triggerAttackRelease('C2', spb * 0.5, at(0), 0.6);
        I.kick.triggerAttackRelease('C2', spb * 0.5, at(2), 0.55);
        if (fill) roll(o, 'kick', 3, 0.35, 0.7, ['C2']);
        I.ohat.triggerAttackRelease(0.2, at(1), 0.5);
        I.ohat.triggerAttackRelease(0.2, at(3), 0.5);
        if (!o.intro && !o.sour) for (const [b, n, d] of this.melody[o.b % this.melody.length]) I.synth.triggerAttackRelease(n, spb * d * 0.9, at(b), 0.45);
      }
    },
  },
  {
    // Mozart, Serenata K. 525 "Eine kleine Nachtmusik", primer movimiento (1787). Dominio público.
    // Voces reales de la partitura (Mutopia, MozartWA-KV525, y la edición de eine-kleine-nachtmusik-mvt1):
    // compases 1 a 6 y 9 a 18 (el 7 y el 8 repiten el 5 y el 6; el 6 lleva al 9 igual que el 8).
    // La melodía va a su altura original (sol5 a re6) en un violín solo; el segundo violín, la viola
    // y el chelo tocan sus partes; con racha entra el contrabajo y, con todo, un piano discreto.
    // Trinos y apoyaturas, simplificados a semicorcheas (con muestras, las fusas se embarran).
    id: 'serenata',
    dress: 'tux',
    gain: 3, // dB, medido con un render offline para igualar volúmenes (ver NOTES.md)
    band: [
      { kind: 'violin', layer: 1 }, // primer violín: la melodía
      { kind: 'violin', layer: 0, plays: ['strings'] }, // segundo violín
      { kind: 'violin', layer: 0, plays: ['arp'] }, // viola (se ve como violín)
      { kind: 'cello', layer: 0, plays: ['bass'] },
      { kind: 'ubass', layer: 2, plays: ['sub'] }, // contrabajo: una octava abajo del chelo
      { kind: 'piano', layer: 3, plays: ['keys'], seat: [0.13, 0.79] },
    ],
    title: 'Pequeña serenata nocturna',
    genre: 'Orquesta de Mozart',
    bpm: 104,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'strings',
    lift: 0,
    percussion: false, // orquesta de cuerdas: sin platillos ni caja
    voices: { lead: 'violinSolo', strings: 'violinShort', arp: 'viola', bass: 'celloSolo', sub: 'contrabajo', keys: 'pianoSoft' },
    scale: G_MAJOR,
    // pad: el acorde (golpe de acierto y final); uni: el arranque al unísono (sale de la melodía)
    // v2 = segundo violín, va = viola, vc = chelo, pn = piano: [pulso, nota(s), duración, cada]
    //   cada = la nota se repite en ese paso (corcheas o semicorcheas repetidas, como en la partitura)
    // p = la segunda idea, suave; sf = acento fuerte en el primer tiempo
    chords: [
      // compases 1 a 4: el arranque, todos al unísono (sol5, sol4, sol3 y sol2)
      { pad: ['G3', 'B3', 'D4'], bass: 'G2', uni: true, chord: ['D4', 'B4'] },
      { pad: ['G3', 'B3', 'D4'], bass: 'G2', uni: true },
      { pad: ['A3', 'C4', 'F#4'], bass: 'D2', uni: true },
      { pad: ['A3', 'C4', 'F#4'], bass: 'D2', uni: true },
      // compases 5 y 6: segundo violín en semicorcheas, viola y chelo en corcheas
      {
        pad: ['G3', 'B3', 'D4'],
        bass: 'G2',
        v2: [[0, ['B3', 'D4'], 4, 0.25]],
        va: [[0, 'G4', 4, 0.5]],
        vc: [[0, 'G3', 4, 0.5]],
        pn: [[0, ['G3', 'B3', 'D4'], 2], [2, ['G3', 'B3', 'D4'], 2]],
      },
      {
        pad: ['A3', 'C4', 'F#4'],
        bass: 'G2',
        v2: [[0, ['C4', 'D4'], 4, 0.25]],
        va: [[0, 'A4', 2.5, 0.5], [2.5, 'C5', 0.5], [3, 'F#4', 0.5], [3.5, 'A4', 0.5]],
        vc: [[0, 'G3', 4, 0.5]],
        pn: [[0, ['A3', 'C4', 'D4'], 2], [2, ['A3', 'C4', 'D4'], 2]],
      },
      // compases 9 y 10: el cierre del tema
      {
        pad: ['G3', 'B3', 'D4'],
        bass: 'G2',
        v2: [[0, ['B3', 'D4'], 1], [1, 'C5', 1, 0.5], [2, 'D5', 1, 0.5], [3, 'C5', 0.5], [3.5, 'B4', 0.25], [3.75, 'A4', 0.25]],
        va: [[0, 'D4', 4, 0.25]],
        vc: [[0, 'G3', 1, 0.5], [1, 'A3', 1, 0.5], [2, 'B3', 1, 0.5], [3, 'F#3', 1, 0.5]],
        pn: [[0, ['G3', 'B3', 'D4'], 1], [2, ['B3', 'D4', 'G4'], 1]], // (en el 3, sol con si en el bajo)
      },
      {
        pad: ['G3', 'B3', 'D4'],
        bass: 'G2',
        v2: [[0, 'G4', 1, 0.5], [1, 'F#4', 1, 0.5], [2, 'G4', 1]],
        va: [[0, 'D4', 2, 0.25], [2, 'D4', 1]],
        vc: [[0, 'G3', 1, 0.5], [1, 'A3', 1, 0.5], [2, 'B3', 1]],
        pn: [[0, ['G3', 'B3', 'D4'], 1], [2, ['B3', 'D4', 'G4'], 1]], // (en el 3, sol con si en el bajo)
      },
      // compases 11 a 18: la segunda idea, suave (en el 11 y el 15 solo tocan los violines)
      { pad: ['G3', 'B3', 'D4'], bass: 'G2', p: true, v2: [[0, 'B4', 2], [2, 'C5', 2]], pn: [[0, ['G3', 'B3', 'D4'], 2], [2, ['G3', 'C4', 'E4'], 2]] },
      {
        pad: ['A3', 'C4', 'F#4'],
        bass: 'D2',
        p: true,
        v2: [[0, 'A4', 1], [1, 'A4', 1], [2, 'G4', 1], [3, 'G4', 1]],
        va: [[0, 'F#3', 2], [2, 'G3', 2]],
        vc: [[0, 'D3', 2], [2, 'E3', 2]],
        pn: [[0, ['F#3', 'A3', 'C4'], 2], [2, ['G3', 'B3', 'E4'], 2]],
      },
      {
        pad: ['A3', 'C4', 'E4'],
        bass: 'C2',
        p: true,
        v2: [[0, 'E4', 1], [1, 'E4', 1], [2, 'C4', 1], [3, 'A3', 1]],
        va: [[0, 'C4', 1], [1, 'C4', 1], [2, 'A3', 1], [3, 'F#3', 1]],
        vc: [[0, 'C3', 1], [1, 'C3', 1], [2, 'D3', 1], [3, 'D3', 1]],
        pn: [[0, ['A3', 'C4', 'E4'], 2], [2, ['A3', 'C4', 'D4'], 1]],
      },
      {
        // (el re3 de la viola, en el primer tiempo, queda fuera del banco de violín: se calla)
        pad: ['G3', 'B3', 'D4'],
        bass: 'G2',
        p: true,
        v2: [[0, 'D4', 0.5], [1, 'F#4', 0.5], [2, 'G4', 0.5]],
        va: [[1, 'D4', 0.5], [2, 'D4', 1]],
        vc: [[0, 'B2', 0.5], [1, 'D3', 0.5], [2, 'G3', 1]],
        pn: [[0, ['G3', 'B3', 'D4'], 0.5], [1, ['A3', 'D4', 'F#4'], 0.5], [2, ['G3', 'B3', 'D4'], 1]],
      },
      { pad: ['G3', 'B3', 'D4'], bass: 'G2', p: true, v2: [[0, 'B4', 2], [2, 'C5', 2]], pn: [[0, ['G3', 'B3', 'D4'], 2], [2, ['G3', 'C4', 'E4'], 2]] },
      {
        pad: ['A3', 'D4', 'F#4'],
        bass: 'D2',
        p: true,
        v2: [[0, 'B4', 0.5], [0.5, 'A4', 0.5], [1, 'A4', 1, 0.5], [2, 'A4', 0.5], [2.5, 'G4', 0.5], [3, 'G4', 1, 0.5]],
        va: [[0, 'F#4', 2], [2, 'G4', 2]],
        vc: [[0, 'D3', 2], [2, 'E3', 2]],
        pn: [[0, ['A3', 'D4', 'F#4'], 2], [2.5, ['G3', 'B3', 'E4'], 1.5]], // (mi menor, cuando el do5 de la melodía ya bajó a si)
      },
      {
        pad: ['A3', 'C4', 'E4'],
        bass: 'C2',
        p: true,
        v2: [[0, 'E4', 1], [1, 'E4', 1, 0.5], [2, 'C4', 1], [3, 'C4', 1, 0.5]],
        va: [[0, 'C4', 1], [1, 'C4', 1, 0.5], [2, 'A3', 1], [3, 'A3', 1, 0.5]],
        vc: [[0, 'C3', 1], [1, 'C3', 1], [2, 'D3', 1], [3, 'D3', 1]],
        pn: [[1, ['A3', 'C4', 'E4'], 1], [2, ['A3', 'C4', 'D4'], 2]],
      },
      {
        pad: ['G3', 'B3', 'D4'],
        bass: 'G2',
        p: true,
        sf: true,
        v2: [[0, 'B3', 2.5], [2.5, 'A3', 0.25], [2.75, 'B3', 0.25], [3, 'C4', 0.5], [3.5, 'A3', 0.5]],
        va: [[0, 'G3', 4, 0.5]],
        vc: [[0, 'G3', 4, 0.5]],
        pn: [[0, ['G3', 'B3', 'D4'], 2.5]],
      },
    ],
    melody: [
      // el arranque
      [[0, 'G5', 1], [1.5, 'D5', 0.5], [2, 'G5', 1], [3.5, 'D5', 0.5]],
      [[0, 'G5', 0.5], [0.5, 'D5', 0.5], [1, 'G5', 0.5], [1.5, 'B5', 0.5], [2, 'D6', 1]],
      [[0, 'C6', 1], [1.5, 'A5', 0.5], [2, 'C6', 1], [3.5, 'A5', 0.5]],
      [[0, 'C6', 0.5], [0.5, 'A5', 0.5], [1, 'F#5', 0.5], [1.5, 'A5', 0.5], [2, 'D5', 1]],
      // compases 5 y 6 (el trino, en dos semicorcheas: la, sol)
      [[0, 'G5', 0.5], [1, 'G5', 1.5], [2.5, 'B5', 0.5], [3, 'A5', 0.5], [3.5, 'G5', 0.5]],
      [[0, 'A5', 0.25], [0.25, 'G5', 0.25], [0.5, 'F#5', 0.5], [1, 'F#5', 1.5], [2.5, 'A5', 0.5], [3, 'C6', 0.5], [3.5, 'F#5', 0.5]],
      // compases 9 y 10 (las apoyaturas, como semicorcheas a tiempo; corcheas en staccato)
      [[0, 'G5', 0.35], [0.5, 'G5', 0.35], [1, 'G5', 0.25], [1.25, 'F#5', 0.25], [1.5, 'E5', 0.25], [1.75, 'F#5', 0.25], [2, 'G5', 0.35], [2.5, 'G5', 0.35], [3, 'B5', 0.25], [3.25, 'A5', 0.25], [3.5, 'G5', 0.25], [3.75, 'A5', 0.25]],
      [[0, 'B5', 0.35], [0.5, 'B5', 0.35], [1, 'D6', 0.25], [1.25, 'C6', 0.25], [1.5, 'B5', 0.25], [1.75, 'C6', 0.25], [2, 'D6', 1]],
      // compases 11 a 18: la segunda idea
      [[0, 'D5', 2], [2, 'E5', 2]],
      [[0, 'C5', 1], [1, 'C5', 1], [2, 'B4', 1], [3, 'B4', 1]],
      [[0, 'A4', 1], [1, 'A4', 1], [2, 'G4', 0.5], [2.5, 'F#4', 0.5], [3, 'E4', 0.35], [3.5, 'F#4', 0.35]],
      [[0, 'G4', 0.5], [1, 'A4', 0.5], [2, 'B4', 0.5]],
      [[0, 'D5', 2], [2, 'E5', 2]],
      [[0, 'D5', 0.5], [0.5, 'C5', 0.5], [1, 'C5', 0.35], [1.5, 'C5', 0.35], [2, 'C5', 0.5], [2.5, 'B4', 0.5], [3, 'B4', 0.35], [3.5, 'B4', 0.35]],
      [[0, 'B4', 0.5], [0.5, 'A4', 0.5], [1, 'A4', 0.35], [1.5, 'A4', 0.35], [2, 'G4', 0.5], [2.5, 'F#4', 0.5], [3, 'E4', 0.5], [3.5, 'F#4', 0.5]],
      // compás 18 (el trino, como bordado: fa#, sol) y vuelta al principio
      [[0, 'G4', 2.5], [2.5, 'F#4', 0.25], [2.75, 'G4', 0.25], [3, 'A4', 0.5], [3.5, 'F#4', 0.5]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const f = ch.p ? 0.62 : 1; // forte en el tema, piano en la segunda idea
      // Toca una parte: [pulso, nota(s), duración, cada]. Las notas repetidas acentúan el pulso.
      const part = (inst, notes, vel, len = 0.9) => {
        for (const [b, n, d, each] of notes || []) {
          const steps = each ? Math.round(d / each) : 1;
          for (let i = 0; i < steps; i++) {
            const t = b + i * (each || 0);
            const v = vel * f * (t % 1 ? 0.82 : 1) * (ch.sf && t === 0 ? 1.6 : 1);
            inst.triggerAttackRelease(n, spb * (each ? each * 0.8 : d * len), at(t), Math.min(1, v));
          }
        }
      };
      if (ch.uni) {
        // El arranque: violines, viola y chelo al unísono, en octavas (con racha, también el contrabajo).
        // El segundo violín lleva la melodía solo cuando no la toca nadie (en la intro o sin racha):
        // dos violines con la misma muestra al mismo tiempo se cancelan y suenan huecos.
        const mel = this.melody[o.b % this.melody.length];
        const oct = (k) => mel.map(([b, n, d]) => [b, up(n, k), d]);
        if (ch.chord) I.strings.triggerAttackRelease(ch.chord, spb * 0.9, at(0), 0.55);
        if (o.intro || (L < 1 && !o.sour)) part(I.strings, mel, 0.62);
        part(I.arp, oct(-12), 0.62);
        part(I.bass, oct(-24), 0.7);
        if (L >= 2) part(I.sub, oct(-36), 0.6);
        // con todo, el piano dobla el unísono en dos octavas, muy suave
        if (L >= 3) part(I.keys, mel.map(([b, n, d]) => [b, [up(n, -24), up(n, -12)], d]), 0.32);
        return;
      }
      part(I.strings, ch.v2, 0.5); // segundo violín
      part(I.arp, ch.va, 0.5); // viola
      part(I.bass, ch.vc, 0.66); // chelo
      // con racha, el contrabajo dobla al chelo una octava abajo
      if (L >= 2) part(I.sub, (ch.vc || []).map(([b, n, d, e]) => [b, up(n, -12), d, e]), 0.6);
      // con todo, el piano: el acorde en los tiempos fuertes, discreto
      if (L >= 3) part(I.keys, ch.pn, 0.35, 0.95);
    },
  },
  {
    // Beethoven, Sonata para piano op. 27 n.º 2 "Claro de luna", primer movimiento (1801).
    // Compases 1 a 14 de la partitura y dos de dominante (sol sostenido) para volver al principio.
    // Un solo pianista: si se enoja y deja de tocar, se queda todo en silencio.
    id: 'luna',
    dress: 'tux',
    gain: 8, // dB, medido con un render offline para igualar volúmenes (con el piano de 19 notas)
    solo: true,
    band: [{ kind: 'piano', layer: 1, always: true, style: 'triplets', plays: ['lead', 'keys'] }],
    title: 'Claro de luna',
    genre: 'Piano solo de Beethoven',
    bpm: 63,
    windowBars: 2,
    lead: 'lead',
    hitVoice: 'keys',
    lift: 0,
    percussion: false,
    voices: { lead: 'pianoLead', keys: 'pianoSoft' },
    double: { inst: 'keys', oct: -12, vel: 0.28 },
    scale: CS_MINOR,
    // tri = los tresillos de cada pulso; low = el bajo en octavas [pulso, notas (la grave primero), duración]
    chords: [
      { pad: ['G#3', 'C#4', 'E4'], bass: 'C#2', tri: [['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4']], low: [[0, ['C#2', 'C#3'], 4]] },
      { pad: ['G#3', 'C#4', 'E4'], bass: 'B1', tri: [['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4']], low: [[0, ['B1', 'B2'], 4]] },
      { pad: ['A3', 'C#4', 'E4'], bass: 'A1', tri: [['A3', 'C#4', 'E4'], ['A3', 'C#4', 'E4'], ['A3', 'D4', 'F#4'], ['A3', 'D4', 'F#4']], low: [[0, ['A1', 'A2'], 2], [2, ['F#1', 'F#2'], 2]] },
      { pad: ['G#3', 'C4', 'F#4'], bass: 'G#1', tri: [['G#3', 'C4', 'F#4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'D#4'], ['F#3', 'C4', 'D#4']], low: [[0, ['G#1', 'G#2'], 2], [2, ['G#1', 'G#2'], 2]] },
      { pad: ['G#3', 'C#4', 'E4'], bass: 'C#2', tri: [['E3', 'G#3', 'C#4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4']], low: [[0, ['C#2', 'G#2', 'C#3'], 4]] },
      { pad: ['G#3', 'D#4', 'F#4'], bass: 'C2', tri: [['G#3', 'D#4', 'F#4'], ['G#3', 'D#4', 'F#4'], ['G#3', 'D#4', 'F#4'], ['G#3', 'D#4', 'F#4']], low: [[0, ['C2', 'G#2', 'C3'], 4]] },
      { pad: ['G#3', 'C#4', 'E4'], bass: 'C#2', tri: [['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'E4'], ['A3', 'C#4', 'F#4'], ['A3', 'C#4', 'F#4']], low: [[0, ['C#2', 'C#3'], 2], [2, ['F#1', 'F#2'], 2]] },
      { pad: ['G#3', 'B3', 'E4'], bass: 'B1', tri: [['G#3', 'B3', 'E4'], ['G#3', 'B3', 'E4'], ['A3', 'B3', 'D#4'], ['A3', 'B3', 'D#4']], low: [[0, ['B1', 'B2'], 2], [2, ['B1', 'B2'], 2]] },
      { pad: ['G#3', 'B3', 'E4'], bass: 'E2', tri: [['G#3', 'B3', 'E4'], ['G#3', 'B3', 'E4'], ['G#3', 'B3', 'E4'], ['G#3', 'B3', 'E4']], low: [[0, ['E2', 'E3'], 4]] },
      { pad: ['G3', 'B3', 'E4'], bass: 'E2', tri: [['G3', 'B3', 'E4'], ['G3', 'B3', 'E4'], ['G3', 'B3', 'E4'], ['G3', 'B3', 'E4']], low: [[0, ['E2', 'E3'], 4]] },
      { pad: ['G3', 'B3', 'F4'], bass: 'D2', tri: [['G3', 'B3', 'F4'], ['G3', 'B3', 'F4'], ['G3', 'B3', 'F4'], ['G3', 'B3', 'F4']], low: [[0, ['D2', 'D3'], 4]] },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2', tri: [['G3', 'C4', 'E4'], ['G3', 'C4', 'E4'], ['G3', 'C#4', 'E4'], ['F#3', 'C#4', 'E4']], low: [[0, ['C2', 'C3'], 1], [1, ['B1', 'B2'], 1], [2, ['A#1', 'A#2'], 2]] },
      { pad: ['F#3', 'B3', 'D4'], bass: 'B1', tri: [['F#3', 'B3', 'D4'], ['F#3', 'B3', 'D4'], ['G3', 'B3', 'C#4'], ['E3', 'B3', 'C#4']], low: [[0, ['B1', 'B2'], 2], [2, ['E2'], 1], [3, ['G2'], 1]] },
      { pad: ['F#3', 'B3', 'D4'], bass: 'F#2', tri: [['F#3', 'B3', 'D4'], ['F#3', 'B3', 'D4'], ['F#3', 'A#3', 'C#4'], ['F#3', 'A#3', 'C#4']], low: [[0, ['F#2'], 2], [2, ['F#1', 'F#2'], 2]] },
      { pad: ['G#3', 'C4', 'F#4'], bass: 'G#1', tri: [['G#3', 'C4', 'F#4'], ['G#3', 'C#4', 'E4'], ['G#3', 'C#4', 'D#4'], ['F#3', 'C4', 'D#4']], low: [[0, ['G#1', 'G#2'], 2], [2, ['G#1', 'G#2'], 2]] },
      { pad: ['G#3', 'C4', 'F#4'], bass: 'G#1', tri: [['G#3', 'C4', 'F#4'], ['G#3', 'C4', 'F#4'], ['F#3', 'C4', 'D#4'], ['F#3', 'C4', 'D#4']], low: [[0, ['G#1', 'G#2'], 4]] },
    ],
    melody: [
      [],
      [],
      [],
      [],
      [[3, 'G#4', 0.75], [3.75, 'G#4', 0.25]],
      [[0, 'G#4', 3], [3, 'G#4', 0.75], [3.75, 'G#4', 0.25]],
      [[0, 'G#4', 2], [2, 'A4', 2]],
      [[0, 'G#4', 2], [2, 'F#4', 1], [3, 'B4', 1]],
      [[0, 'E4', 1]],
      [[3, 'G4', 0.75], [3.75, 'G4', 0.25]],
      [[0, 'G4', 3], [3, 'G4', 0.75], [3.75, 'G4', 0.25]],
      [[0, 'G4', 3], [3, 'F#4', 1]],
      [[0, 'F#4', 2], [2, 'G4', 1], [3, 'E4', 1]],
      [[0, 'F#4', 2], [2, 'F#4', 2]],
      [[0, 'G#4', 3], [3, 'G#4', 0.75], [3.75, 'G#4', 0.25]],
      [[0, 'G#4', 2], [2, 'F#4', 1], [3, 'D#4', 1]],
    ],
    groove(o) {
      const { I, at, ch, spb, L } = o;
      // los tresillos, con pedal: cada nota suena casi todo el pulso
      ch.tri.forEach((g, beat) => g.forEach((n, j) => I.keys.triggerAttackRelease(n, spb * 0.95, at(beat + j / 3), j === 0 ? 0.34 : 0.27)));
      // el bajo en octavas; la octava de abajo (muy grave) entra con racha
      for (const [b, notes, d] of ch.low) {
        const use = L >= 2 || notes.length < 2 ? notes : notes.slice(1);
        I.keys.triggerAttackRelease(use, spb * d * 0.95, at(b), 0.4);
      }
    },
  },
  // ---------- pista extra: la canción sorpresa (se desbloquea al visitar Adfay; ver sorpresa.js) ----------
  {
    // Electrónica de 8 bits, original: el lead de onda cuadrada de las consolas de antes, un bajo que
    // brinca de octava, arpegios en semicorcheas, un colchón de cuadradas que bombea con el bombo y
    // la batería 909 encima. Vuelta de 16 compases: ocho de verso y ocho de gancho, en mi menor.
    // El gancho es un mensaje: su ritmo deletrea ADFAY en código Morse (punto = semicorchea,
    // raya = corchea, una semicorchea de silencio entre letras): .-  -..  ..-.  .-  -.--
    id: 'codigo',
    surprise: true, // con candado hasta que visitas Adfay
    dress: 'white',
    // la banda en pantalla: el primero toca la melodía y va al centro; layer = racha a la que entra
    // (el del keytar lleva el lead y las campanitas; el DJ, bombo, bajo, hats y el ruido que sube;
    // la baterista, palmas, caja y platillos)
    band: [
      { kind: 'keytar', layer: 1, plays: ['saw', 'keys'] },
      { kind: 'dj', layer: 0, plays: ['kick', 'bass', 'hat', 'ohat', 'guiro'] },
      { kind: 'keyboard', layer: 0, style: 'pad' },
      { kind: 'keyboard', layer: 2, style: 'arp', plays: ['arp', 'stab', 'pluck'] },
      { kind: 'drums', layer: 0, plays: ['clap', 'snare', 'crash'] },
      { kind: 'dancer', layer: 3 },
      { kind: 'dancer', layer: 3 },
    ],
    gain: 0.5, // dB, medido en vivo contra Neón: la mezcla y cada instrumento quedan a menos de 1 dB de los suyos
    title: 'Código magenta',
    genre: 'Electrónica de 8 bits',
    bpm: 120,
    windowBars: 2,
    lead: 'saw',
    hitVoice: 'stab',
    voices: { kick: ['k909', -3], clap: ['c909', -1], snare: 's909', hat: ['h909', 2], ohat: ['o909', 2], crash: 'cy909' },
    // los sintetizadores de 8 bits (synths.js): cuadradas y triangulares, como los canales de una consola
    synths: { saw: 'chipLead', strings: 'chipPad', stab: 'chipStab', arp: 'chipArp', bass: 'chipBass', keys: 'chipBell', pluck: 'chipBlip', guiro: 'whoosh' },
    // con racha, unas campanitas doblan la melodía una octava arriba
    double: { inst: 'keys', oct: 12, vel: 0.5 },
    chords: [
      // verso: mi menor, do, re, si; mi menor, do, la menor, si con séptima
      { pad: ['G3', 'B3', 'E4'], bass: 'E2' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['F#3', 'A3', 'D4'], bass: 'D2' },
      { pad: ['F#3', 'B3', 'D#4'], bass: 'B1' },
      { pad: ['G3', 'B3', 'E4'], bass: 'E2' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['A3', 'C4', 'E4'], bass: 'A1' },
      { pad: ['F#3', 'A3', 'B3', 'D#4'], bass: 'B1' },
      // gancho: do, re, sol, mi menor, dos veces; la segunda cierra en si (suspendido y luego mayor)
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['F#3', 'A3', 'D4'], bass: 'D2' },
      { pad: ['G3', 'B3', 'D4'], bass: 'G1' },
      { pad: ['G3', 'B3', 'E4'], bass: 'E2' },
      { pad: ['G3', 'C4', 'E4'], bass: 'C2' },
      { pad: ['F#3', 'A3', 'D4'], bass: 'D2' },
      { pad: ['F#3', 'B3', 'E4'], bass: 'B1' },
      { pad: ['F#3', 'B3', 'D#4'], bass: 'B1' },
    ],
    melody: [
      // verso: el motivo salta a la octava y baja por el acorde
      [[0, 'E5', 0.75], [0.75, 'B4', 0.25], [1, 'E5', 0.5], [1.5, 'G5', 0.5], [2, 'F#5', 0.5], [2.5, 'E5', 0.5], [3, 'B4', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'E5', 0.75], [0.75, 'C5', 0.25], [1, 'E5', 0.5], [1.5, 'G5', 0.5], [2, 'A5', 1], [3, 'G5', 0.5], [3.5, 'E5', 0.5]],
      [[0, 'F#5', 0.75], [0.75, 'D5', 0.25], [1, 'F#5', 0.5], [1.5, 'A5', 0.5], [2, 'B5', 0.5], [2.5, 'A5', 0.5], [3, 'F#5', 0.5], [3.5, 'D5', 0.5]],
      [[0, 'D#5', 1.5], [1.5, 'F#5', 0.5], [2, 'B5', 1], [3, 'A5', 0.5], [3.5, 'F#5', 0.5]],
      [[0, 'G5', 0.75], [0.75, 'E5', 0.25], [1, 'B4', 0.5], [1.5, 'E5', 0.5], [2, 'G5', 0.5], [2.5, 'B5', 0.5], [3, 'A5', 0.5], [3.5, 'G5', 0.5]],
      [[0, 'E5', 0.75], [0.75, 'G5', 0.25], [1, 'C6', 1], [2, 'B5', 0.5], [2.5, 'G5', 0.5], [3, 'E5', 1]],
      [[0, 'A5', 0.5], [0.5, 'E5', 0.5], [1, 'C5', 0.5], [1.5, 'E5', 0.5], [2, 'A5', 0.75], [2.75, 'B5', 0.25], [3, 'C6', 1]],
      // remate: baja por el acorde de si y vuelve a subir
      [[0, 'B5', 0.25], [0.25, 'A5', 0.25], [0.5, 'F#5', 0.25], [0.75, 'D#5', 0.25], [1, 'B4', 0.5], [1.5, 'D#5', 0.5], [2, 'F#5', 0.5], [2.5, 'A5', 0.5], [3, 'B5', 1]],
      // gancho: A D F (.- -.. ..-.)
      [[0, 'G5', 0.2], [0.25, 'E5', 0.45], [1, 'C5', 0.45], [1.5, 'E5', 0.2], [1.75, 'G5', 0.2], [2.25, 'C6', 0.2], [2.5, 'C6', 0.2], [2.75, 'B5', 0.45], [3.25, 'G5', 0.2]],
      // A Y (.- -.--), y la última raya se queda sonando
      [[0, 'A5', 0.2], [0.25, 'F#5', 0.45], [1, 'D5', 0.45], [1.5, 'F#5', 0.2], [1.75, 'B5', 0.45], [2.25, 'A5', 1.7]],
      // la respuesta sube hasta el re
      [[0, 'B5', 0.5], [0.5, 'A5', 0.25], [0.75, 'G5', 0.25], [1, 'D5', 0.5], [1.5, 'G5', 0.5], [2, 'B5', 0.75], [2.75, 'C6', 0.25], [3, 'D6', 1]],
      [[0, 'B5', 0.5], [0.5, 'G5', 0.5], [1, 'E5', 0.5], [1.5, 'G5', 0.25], [1.75, 'A5', 0.25], [2, 'B5', 1], [3, 'G5', 0.5], [3.5, 'E5', 0.5]],
      // otra vez ADFAY, una octava más arriba de arranque
      [[0, 'E6', 0.2], [0.25, 'C6', 0.45], [1, 'G5', 0.45], [1.5, 'C6', 0.2], [1.75, 'E6', 0.2], [2.25, 'E6', 0.2], [2.5, 'E6', 0.2], [2.75, 'D6', 0.45], [3.25, 'C6', 0.2]],
      [[0, 'D6', 0.2], [0.25, 'A5', 0.45], [1, 'F#5', 0.45], [1.5, 'A5', 0.2], [1.75, 'E6', 0.45], [2.25, 'D6', 1.7]],
      [[0, 'B5', 0.75], [0.75, 'A5', 0.25], [1, 'B5', 0.5], [1.5, 'E6', 0.75], [2.25, 'B5', 0.25], [2.5, 'A5', 0.5], [3, 'F#5', 0.5], [3.5, 'E5', 0.5]],
      // remate: arpegio de si arriba y abajo, de regreso al verso
      [[0, 'D#5', 0.25], [0.25, 'F#5', 0.25], [0.5, 'B5', 0.25], [0.75, 'D#6', 0.25], [1, 'B5', 0.25], [1.25, 'F#5', 0.25], [1.5, 'D#5', 0.25], [1.75, 'B4', 0.25], [2, 'D#5', 0.5], [2.5, 'F#5', 0.5], [3, 'B5', 0.75]],
    ],
    groove(o) {
      const { I, at, ch, spb, L, up } = o;
      const hook = o.b % 16 >= 8;
      const fill = isFill(o);
      // bombo en cada pulso; el colchón y el arpegio bajan con él (sidechain). En el remate se calla en el 4.
      for (let x = 0; x < (fill ? 3 : 4); x++) {
        I.kick.triggerAttackRelease('C1', spb * 0.5, at(x), 0.95);
        o.duck(at(x));
      }
      // palmas en el 2 y el 4 desde el principio; con todo, la caja encima. En el remate, redoble.
      [1, 3].filter((b) => !fill || b < 3).forEach((b) => I.clap.triggerAttackRelease(0.08, at(b), 0.75));
      if (L >= 3) [1, 3].filter((b) => !fill || b < 2).forEach((b) => I.snare.triggerAttackRelease(0.1, at(b), 0.45));
      if (fill) roll(o, 'snare', 2, 0.2, 0.8);
      // el ruido que sube los dos últimos compases de la frase, hasta el platillo de la siguiente
      if (!o.intro && L >= 1 && o.b % 8 === 6) I.guiro.triggerAttackRelease(spb * 8, at(0), 0.7);

      // bajo de 8 bits: brinca de octava en corcheas; en el gancho galopa (abajo, arriba, arriba)
      const lo = ch.bass;
      const hi = up(lo, 12);
      const bass = hook
        ? [0, 1, 2, 3].flatMap((x) => [[x, lo, 0.35, 0.9], [x + 0.5, hi, 0.2, 0.7], [x + 0.75, hi, 0.2, 0.6]])
        : [0, 1, 2, 3].flatMap((x) => [[x, lo, 0.35, 0.9], [x + 0.5, hi, 0.35, 0.7]]);
      bass.filter(([b]) => !fill || b < 3).forEach(([b, n, d, v]) => I.bass.triggerAttackRelease(n, spb * d, at(b), v));
      pad(o, 0.4);

      // hats: corcheas con la melodía, abiertos a contratiempo con racha, semicorcheas con todo
      if (L >= 3) hats(o, 0.25, 0.32, 0.18);
      else if (L >= 1) hats(o, 0.5, 0.3, 0.2);
      if (L >= 2) for (let x = 0; x < 4; x++) I.ohat.triggerAttackRelease(spb * 0.3, at(x + 0.5), 0.5);

      if (L >= 2) {
        // arpegio de consola en semicorcheas: en el verso sube de escalón en escalón; en el gancho
        // va de tres en tres, tres contra cuatro
        const tri = ch.pad.slice(-3);
        const tones = [...tri, ...tri.map((n) => up(n, 12))];
        const order = hook ? [0, 2, 4, 1, 3, 5, 0, 2, 4, 1, 3, 5, 0, 2, 4, 5] : [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 4];
        order.forEach((idx, i) => I.arp.triggerAttackRelease(tones[idx], spb * 0.2, at(i / 4), i % 4 === 0 ? 0.55 : 0.36));
        // en el verso, dos pegues del acorde a contratiempo
        if (!hook) [0.75, 2.5].forEach((b) => I.stab.triggerAttackRelease(tri.map((n) => up(n, 12)), spb * 0.3, at(b), 0.4));
        // remate: un "láser" de consola que cae por el acorde en fusas
        if (fill) {
          const top = tri.map((n) => up(n, 24)).reverse();
          const fall = [0, -12, -24].flatMap((s) => top.map((n) => up(n, s))).slice(0, 8);
          fall.forEach((n, i) => I.pluck.triggerAttackRelease(n, spb * 0.1, at(3 + i / 8), 0.6 - i * 0.04));
        }
      }
    },
  },
];

export function songById(id) {
  return SONGS.find((s) => s.id === id);
}

// Segundos que tienes para cada pregunta.
export function windowSeconds(song) {
  return (song.windowBars * 4 * 60) / song.bpm;
}

// Preguntas por canción: lo que quepa en unos tres minutos.
export function questionCount(song) {
  return Math.max(16, Math.min(48, Math.round(170 / windowSeconds(song))));
}

export function speedLabel(song) {
  const s = windowSeconds(song);
  if (s >= 6) return 'Tranquila';
  if (s >= 4.5) return 'Media';
  return 'Rápida';
}
