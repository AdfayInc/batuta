// Instrumentos con muestras grabadas (guitarras, flauta, cuerdas, percusión latina, cajas 808/909).
// Cada canción dice en song.voices qué papel toca cada instrumento:
//   voices: { lead: 'flute', strings: 'strings', conga: 'bongo', ... }
// El papel (lead, strings, conga...) es el mismo nombre que usan los grooves, así que una
// canción suena con muestras sin cambiar su ritmo. Lo que no tenga muestra sigue con sintetizador.
// Créditos y licencias: samples/CREDITOS.md
const Tone = globalThis.Tone; // (en las pruebas de node no existe; ahí solo se leen las tablas)
const BASE = new URL('../samples/', import.meta.url).href;

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.8165; // ~N(0,1)
const noteKey = (n) => n.replace('s', '#'); // 'Fs4' -> 'F#4'

// ---------- bancos de muestras ----------
// Afinados: el nombre del archivo es la nota real.
export const PITCHED = {
  nylon: ['B1', 'D2', 'E2', 'Fs2', 'Gs2', 'A2', 'B2', 'Cs3', 'D3', 'E3', 'Fs3', 'G3', 'A3', 'B3', 'Cs4', 'Ds4', 'E4', 'Fs4', 'Gs4', 'A4', 'B4', 'Cs5', 'D5', 'E5', 'Fs5', 'G5', 'Gs5', 'A5', 'As5'], // guitarra de nylon (tonejs), de B1 a A#5
  guitar: ['D2', 'Ds2', 'E2', 'F2', 'Fs2', 'G2', 'Gs2', 'A2', 'As2', 'B2', 'C3', 'Cs3', 'D3', 'Ds3', 'E3', 'F3', 'Fs3', 'G3', 'Gs3', 'A3', 'As3', 'B3', 'C4', 'Cs4', 'D4', 'Ds4', 'E4', 'F4', 'Fs4', 'G4', 'Gs4', 'A4', 'As4', 'B4', 'C5', 'Cs5', 'D5'], // guitarra acústica de acero (tonejs), de D2 a D5
  ebass: ['E1', 'G1', 'As1', 'Cs2', 'E2', 'G2', 'As2', 'Cs3', 'E3'],
  flute: ['C4', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6', 'E6', 'A6', 'C7'],
  trumpet: ['F3', 'A3', 'C4', 'Ds4', 'F4', 'G4', 'As4', 'D5', 'F5', 'A5', 'C6'],
  horn: ['D3', 'F3', 'A3', 'C4', 'D5', 'F5'],
  harp: ['C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'E5', 'G5', 'B5'],
  cbass: ['Fs1', 'G1', 'As1', 'C2', 'D2', 'E2', 'Fs2', 'Gs2', 'A2', 'Cs3', 'E3', 'Gs3', 'B3'], // contrabajo (tonejs)
  piano: ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6'], // por terceras menores, de A1 a D#6
  strings: ['B2', 'D3', 'F3', 'G3', 'A3', 'B3', 'D4', 'Fs4', 'A4', 'C5'], // chelos abajo, violines arriba
  accordion: ['A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6'], // acordeón (FluidR3), de A3 a D#6
  violin: ['G3', 'A3', 'C4', 'E4', 'G4', 'A4', 'C5', 'E5', 'G5', 'A5', 'C6', 'E6', 'G6', 'A6', 'C7'], // violín solo (tonejs)
  cello: ['C2', 'D2', 'Ds2', 'E2', 'F2', 'G2', 'Gs2', 'A2', 'As2', 'B2', 'C3', 'Cs3', 'D3', 'Ds3', 'E3', 'F3', 'Fs3', 'G3', 'Gs3', 'A3', 'As3', 'B3', 'C4', 'Cs4', 'D4', 'Ds4', 'E4', 'F4', 'Fs4', 'G4', 'Gs4', 'A4', 'B4', 'C5'], // chelo solo (tonejs), casi cromático
  trombone: ['As1', 'Cs2', 'Ds2', 'F2', 'Gs2', 'As2', 'C3', 'D3', 'Ds3', 'F3', 'Gs3', 'As3', 'C4', 'Cs4', 'D4', 'Ds4', 'F4'],
  tuba: ['F1', 'As1', 'Ds2', 'F2', 'As2', 'D3', 'F3', 'As3', 'D4'],
  clarinet: ['D3', 'F3', 'As3', 'D4', 'F4', 'As4', 'D5', 'F5', 'As5', 'D6', 'Fs6'],
  clarinetGM: ['D4', 'F4', 'Gs4', 'B4', 'D5', 'F5', 'Gs5', 'B5', 'D6'], // clarinete (FluidR3_GM), cada 3 semitonos
  tromboneGM: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4'], // trombón (FluidR3_GM)
  hornGM: ['F3', 'Gs3', 'B3', 'D4', 'F4'], // corno francés (FluidR3_GM): las charchetas
  eguitar: ['A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6'], // guitarra eléctrica limpia (FluidR3_GM), por terceras menores
  pizz: ['E1', 'G1', 'As1', 'Cs2', 'E2', 'G2', 'As2', 'Cs3', 'E3', 'G3', 'As3'], // cuerdas en pizzicato (FluidR3_GM)
  timpani: { Fs2: 't1', As2: 't2', Cs3: 't3', E3: 't4', Fs3: 't5' },
  accordionLento: ['Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'], // el mismo acordeón, grabado 3 semitonos arriba y tocado más lento (casete rebajado)
  synthLead: ['G4', 'As4', 'Cs5', 'E5', 'G5', 'As5', 'Cs6'], // "Lead 1 (square)" (FluidR3): el teclado de la sonidera
  epiano: ['G3', 'C4', 'E4', 'Gs4', 'C5', 'E5', 'Gs5', 'C6'], // "Electric Piano 2" (FluidR3), el de campanita
  choir: ['G3', 'B3', 'Ds4', 'G4'], // "Choir Aahs" (FluidR3)
  padWarm: ['G3', 'B3', 'Ds4'], // "Pad 2 (warm)" (FluidR3)
};

// Arreglos al cargar: archivo -> [dB de ganancia, segundos que se saltan del principio].
// strings (VSCO): los violines (G3 a F#4) suenan ~16 dB más bajo que los chelos (B2, D3) y tardan
//   de 0.2 a 0.5 s en entrar. Con esto, todas quedan cerca de -12 dBFS y arrancan casi de inmediato.
//   OJO: sube los violines de todos los presets del banco. Hoy solo 'strings' lo usa en alguna
//   canción (stringsShort y violin ya no los usa nadie: se pueden borrar); por eso 'strings' baja 3 dB.
// cbass: D2 quedó 4.5 dB más bajo que sus vecinas, y F#2, E2, G#2 y A2 tardan 0.2-0.35 s en sonar
//   (arco lento): para corcheas se salta un poco del arranque.
export const FIX = {
  strings: {
    B2: [-1, 0],
    D3: [-1, 0],
    F3: [5, 0],
    G3: [16, 0.4],
    A3: [15, 0.25],
    B3: [15, 0.4],
    D4: [16, 0.1],
    Fs4: [15, 0.4],
    A4: [13, 0.2],
    C5: [8.5, 0],
  },
  // trombone: parejo a unos -12 dBFS (C4 venía 4.5 dB arriba; D#2 y F2, 5 dB abajo) y sin los
  //   30-60 ms de soplido antes del tono en las de arriba. F3 no cambia (es la del "wah").
  trombone: {
    As1: [3, 0],
    Cs2: [2, 0],
    Ds2: [6, 0],
    F2: [5, 0],
    As2: [1.5, 0],
    D3: [0, 0.03],
    C4: [-4.5, 0.06],
    Cs4: [0, 0.03],
    Ds4: [-2.5, 0.05],
    F4: [-2.5, 0],
  },
  // cello: de D#3 para arriba las muestras son arcadas que crecen (tardan de 0.15 a 0.6 s en
  //   sonar): para notas cortas se salta ese crescendo (medido con tools/attacks.py).
  cello: {
    C2: [0, 0.19],
    E2: [0, 0.14],
    G2: [0, 0.13],
    Ds3: [0, 0.24],
    F3: [0, 0.37],
    Fs3: [0, 0.26],
    G3: [0, 0.25],
    Gs3: [0, 0.46],
    A3: [0, 0.2],
    As3: [0, 0.39],
    B3: [0, 0.14],
    Cs4: [0, 0.24],
    D4: [0, 0.38],
    Ds4: [0, 0.41],
    E4: [0, 0.55],
    F4: [0, 0.5],
    Fs4: [0, 0.6],
    G4: [0, 0.39],
    Gs4: [0, 0.4],
    A4: [0, 0.38],
    C5: [0, 0.16],
  },
  cbass: {
    D2: [4.5, 0],
    E2: [0, 0.1],
    Fs2: [0, 0.15],
    Gs2: [0, 0.1],
    A2: [0, 0.08],
  },
};

// Golpes: grupos de archivos; cada golpe elige un grupo y rota entre sus archivos.
export const HITS = {
  bongo: { h1: ['h11', 'h12'], h2: ['h21', 'h22'], h3: ['h31', 'h32'], l2: ['l21', 'l22'], l3: ['l31', 'l32'], m1: ['m11', 'm12'], m2: ['m21', 'm22'] },
  conga: { q: ['q1', 'q2'], c: ['c1', 'c2'], t: ['t1', 't2'], s: ['s1', 's2'], h: ['h1', 'h2'], p: ['p1', 'p2'] },
  guiro: { short: ['short1', 'short2'], long: ['long', 'fast'] },
  cabasa: { hit: ['hit1', 'hit2'], rub: ['rub'] },
  shaker: { down: ['down1', 'down2'], up: ['up1', 'up2'] },
  claps: { main: ['c1', 'c2', 'c3', 'c4'] },
  hihat: { c: ['c21', 'c22', 'c31', 'c32'], o: ['open'] },
  cymbal: { sus: ['sus'], crash: ['crash'] },
  bdrum: { main: ['v3', 'v5'], concert: ['concert'] },
  tom: { l: ['l1', 'l2'], h: ['h1'] },
  snare: { main: ['sn51', 'sn52', 'sn71'], rim: ['stick'], ns: ['ns5', 'ns41', 'ns61'], shot: ['shot1', 'shot2'] },
  tr808: { kick: ['kick'], snare: ['snare'], clap: ['clap'], ch: ['ch'], oh: ['oh'], cym: ['cym'], rim: ['rim'] },
  tr909: { kick: ['kick'], snare: ['snare'], clap: ['clap'], ch: ['ch'], oh: ['oh'], cym: ['cym'], rim: ['rim'] },
  cowbell: { open: ['o1', 'o2'], mute: ['m1', 'm2'] }, // campana (cencerro)
};

// ---------- instrumentos (presets) ----------
// Afinados: bank, vol (dB), attack/release (s), ring = duración mínima (deja sonar la cuerda),
//   jit = desfase humano (σ en s), early = adelanta el ataque (cuerdas frotadas), strum = rasgueo
//   entre notas de un acorde, shift = semitonos, out = 'vib' | 'acc' (pasa por el vibrato) | 'dry' (sin reverb).
// Golpes: hits, pick(note, dur, vel, n) -> grupo, cut(dur) -> segundos que suena, vol, jit.
const midi = (n) => Tone.Frequency(n).toMidi();
// Golpes de la tumbadora por nota (el groove escribe la nota del golpe; la tumbadora no se afina).
const STROKE = { C3: 'h', D3: 'p', E4: 's', G4: 'c', C4: 't', C5: 'q' };
// Muestras del trombón que entran en crescendo (tardan de 0.4 a 1.5 s en sonar): las notas
// cortas no deben usarlas. Con las demás, ninguna nota queda a más de 3 semitonos.
const TROMBONE_SLOW = ['C3', 'Ds3', 'Gs2', 'Gs3', 'As3', 'D4'];

export const PRESETS = {
  requinto: { bank: 'nylon', vol: -3, release: 0.3, ring: 0.7, jit: 0.004 },
  segunda: { bank: 'guitar', vol: -12, release: 0.25, ring: 0.45, jit: 0.006 },
  guitarChord: { bank: 'guitar', vol: -10, release: 0.4, ring: 0.8, strum: 0.014 },
  ebass: { bank: 'ebass', vol: -8, release: 0.08, jit: 0.003 },
  flute: { bank: 'flute', vol: -7, attack: 0.015, release: 0.18, jit: 0.008, out: 'vib' },
  trumpet: { bank: 'trumpet', vol: -8, release: 0.12, jit: 0.006, out: 'vib' },
  horn: { bank: 'horn', vol: -15, release: 0.3, strum: 0.008, jit: 0.01 },
  brassStab: { bank: 'trumpet', vol: -16, release: 0.1, strum: 0.006, jit: 0.006 },
  harp: { bank: 'harp', vol: -14, release: 1.2, ring: 1.6, jit: 0.008 },
  cbass: { bank: 'cbass', vol: -12, release: 0.25, jit: 0.008 },
  cbassShort: { bank: 'cbass', vol: -5.5, attack: 0.004, release: 0.12, jit: 0.006 },
  piano: { bank: 'piano', vol: -11, release: 0.08, strum: 0.005, jit: 0.005 },
  pianoLead: { bank: 'piano', vol: -5, release: 0.4, jit: 0.004 }, // la melodía, que se oiga cantar
  pianoSoft: { bank: 'piano', vol: -12, release: 0.5, jit: 0.006 }, // acompañamiento con pedal
  strings: { bank: 'strings', vol: -16, attack: 0.05, release: 0.9, early: 0.03, jit: 0.012 }, // solo para acordes largos
  stringsShort: { bank: 'strings', vol: -15, attack: 0.02, release: 0.15, early: 0.02, jit: 0.008 }, // corcheas repetidas
  violin: { bank: 'strings', vol: -6, attack: 0.03, release: 0.25, early: 0.02, jit: 0.006, out: 'vib' }, // la melodía de los violines
  accordion: { bank: 'accordion', vol: -7, release: 0.07, jit: 0.004, out: 'acc' },
  timpani: { bank: 'timpani', vol: -3, shift: 12, release: 0.6, ring: 1.4, jit: 0.006 },
  timpaniShort: { bank: 'timpani', vol: -5, shift: 12, release: 0.3, ring: 0.45, jit: 0.004 },

  bongo: { hits: 'bongo', vol: -6, jit: 0.006, pick: (n, d, v) => (midi(n) >= 69 ? 'h' : 'l') + (v > 0.55 ? 3 : 2) },
  conga: { hits: 'conga', vol: -10, jit: 0.006, pick: (n) => (midi(n) >= 72 ? 'q' : midi(n) >= 66 ? 'c' : 't') },
  guiro: { hits: 'guiro', vol: -13, jit: 0.005, pick: (n, d) => (d >= 0.1 ? 'long' : 'short'), cut: (d) => (d >= 0.1 ? Math.max(0.16, d * 1.3) : 0.12) },
  guira: { hits: 'cabasa', vol: -8, jit: 0.004, pick: () => 'hit', cut: () => 0.12 },
  shaker: { hits: 'shaker', vol: -6, jit: 0.006, pick: (n, d, v, k) => (k % 2 ? 'up' : 'down') },
  claps: { hits: 'claps', vol: -3, jit: 0.005 },
  hihat: { hits: 'hihat', vol: -20, jit: 0.003, pick: () => 'c', cut: () => 0.25 },
  sus: { hits: 'cymbal', vol: -19, pick: () => 'sus' },
  crash: { hits: 'cymbal', vol: -9, pick: () => 'crash' },
  cymShort: { hits: 'cymbal', vol: -17, pick: () => 'crash', cut: () => 0.22 }, // el platillo "a la turca", apagado
  snare: { hits: 'snare', vol: -15, jit: 0.004, pick: () => 'main' },
  tambora: { hits: 'tom', vol: -4, jit: 0.006, pick: (n, d, v) => (v > 0.55 ? 'l' : 'h') },
  bdrum: { hits: 'bdrum', vol: -6, pick: () => 'main', cut: () => 0.6 },
  k808: { hits: 'tr808', out: 'dry', vol: -8, pick: () => 'kick', cut: () => 0.6 },
  s808: { hits: 'tr808', vol: -7, pick: () => 'snare' },
  c808: { hits: 'tr808', vol: -3, pick: () => 'clap' },
  h808: { hits: 'tr808', out: 'dry', vol: -13, jit: 0.002, pick: () => 'ch' },
  cy808: { hits: 'tr808', vol: -12, pick: () => 'cym' },
  k909: { hits: 'tr909', out: 'dry', vol: -7, pick: () => 'kick' },
  s909: { hits: 'tr909', vol: -15, pick: () => 'snare' },
  c909: { hits: 'tr909', vol: -9.5, pick: () => 'clap' },
  h909: { hits: 'tr909', out: 'dry', vol: -14, jit: 0.002, pick: () => 'ch', cut: () => 0.12 },
  o909: { hits: 'tr909', out: 'dry', vol: -19, jit: 0.002, pick: () => 'oh', cut: (d) => Math.max(0.12, d) },
  cy909: { hits: 'tr909', vol: -17, pick: () => 'cym' },
  // reggaetón de ahora: bombo seco y corto (el grave lo pone el 808 de synths.js) y el aro del "tiki"
  kSeco: { hits: 'tr909', out: 'dry', vol: -9, pick: () => 'kick', cut: () => 0.3 },
  r808: { hits: 'tr808', vol: -5, jit: 0.003, pick: () => 'rim' },
  // ---- banda sinaloense ----
  clarinete: { bank: 'clarinetGM', vol: -9, attack: 0.008, release: 0.12, jit: 0.005, out: 'vib' }, // primer clarinete: la melodía
  clarinete2: { bank: 'clarinetGM', vol: -10, attack: 0.008, release: 0.1, jit: 0.009, out: 'vib' }, // segundo clarinete, en terceras
  tuba: { bank: 'tuba', vol: -4, release: 0.09, jit: 0.004 }, // tuba (sousáfono) de tonejs
  charcheta: { bank: 'hornGM', vol: -7, attack: 0.004, release: 0.07, strum: 0.006, jit: 0.007 }, // armonías a contratiempo, cortas
  trombon: { bank: 'tromboneGM', vol: -9, release: 0.09, strum: 0.006, jit: 0.006 }, // pegues y respuestas
  trombonLargo: { bank: 'tromboneGM', vol: -15, attack: 0.05, release: 0.45, jit: 0.012 }, // el colchón del coro
  trompetas: { bank: 'trumpet', vol: -8, release: 0.09, strum: 0.005, jit: 0.006 }, // la sección: dobla, contesta y pega
  tamboraSin: { hits: 'bdrum', vol: -7, jit: 0.004, pick: (n, d, v) => (v >= 0.75 ? 'concert' : 'main'), cut: (d) => Math.max(0.45, d) }, // tambora sinaloense: el bombo grande en los golpes fuertes
  platillo: { hits: 'cymbal', vol: -1, jit: 0.004, pick: () => 'crash', cut: (d) => Math.min(1.2, Math.max(0.14, d)) }, // el platillo de encima de la tambora, apagado
  tarola: { hits: 'snare', vol: -8, jit: 0.003, pick: (n, d, v) => (v < 0.3 ? 'rim' : 'main') }, // suave = en el aro; fuerte = redoble y pegues
  // Cuerdas solistas (bancos violin y cello de tonejs): muestras parejas, con vibrato propio y ataque rápido.
  violinSolo: { bank: 'violin', vol: -5, attack: 0.012, release: 0.22, early: 0.02, jit: 0.005, out: 'vib' }, // melodía: ligada, con vibrato
  violinShort: { bank: 'violin', vol: -7, attack: 0.004, release: 0.07, early: 0.012, jit: 0.006 }, // notas repetidas (détaché), y los acordes del acierto
  viola: { bank: 'violin', vol: -7, attack: 0.008, release: 0.12, early: 0.015, jit: 0.007 }, // la viola, con el banco de violín (de sol3 para arriba)
  celloSolo: { bank: 'cello', vol: -6, attack: 0.006, release: 0.14, early: 0.02, jit: 0.006 },
  contrabajo: { bank: 'cello', vol: -9, attack: 0.01, release: 0.16, early: 0.025, jit: 0.008 }, // la línea del chelo una octava abajo
  // bachata: el requinto es una eléctrica limpia; el vibrato suave le da el brillo del chorus
  requintoEl: { bank: 'eguitar', vol: -11, release: 0.2, ring: 0.28, jit: 0.003, out: 'vib' },
  requintoDoble: { bank: 'eguitar', vol: -14, release: 0.2, ring: 0.28, jit: 0.003, out: 'vib' }, // la nota de abajo de las notas dobles
  requinto2: { bank: 'guitar', vol: -13, release: 0.25, ring: 0.4, jit: 0.005 }, // segundo requinto: arpegio del derecho y octavas
  segundaBajo: { bank: 'guitar', vol: -10, release: 0.1, ring: 0.25, jit: 0.004 }, // los bajos sueltos de la segunda
  segundaApagada: { bank: 'guitar', vol: -12, release: 0.04, strum: 0.007, jit: 0.004 }, // rasgueos cortos, apagados con la muñeca
  // bongó por nota: C5 o más = macho abierto, G4 a B4 = macho apagado (yemas, pulgar), más abajo = hembra abierta
  bongoMartillo: {
    hits: 'bongo',
    vol: -7,
    jit: 0.005,
    pick: (n, d, v) => {
      const m = midi(n);
      if (m >= 72) return v > 0.7 ? 'h3' : v > 0.45 ? 'h2' : 'h1';
      if (m >= 67) return v > 0.4 ? 'm2' : 'm1';
      return v > 0.6 ? 'l3' : 'l2';
    },
  },
  // güira: golpe corto o raspado largo (dur en segundos)
  guiraBachata: { hits: 'cabasa', vol: -3, jit: 0.004, pick: (n, d) => (d >= 0.15 ? 'rub' : 'hit'), cut: (d) => (d >= 0.15 ? Math.min(0.3, d * 1.2) : 0.09) },
  // las cumbias
  acordeonLento: { bank: 'accordionLento', vol: -7, release: 0.12, jit: 0.006, out: 'acc' }, // la rebajada: más grave, más lento
  ebassWarm: { bank: 'ebass', vol: -7, release: 0.22, jit: 0.006 }, // bajo que se deja sonar (rebajada)
  padCalido: { bank: 'padWarm', vol: -15, attack: 0.2, release: 1.1, jit: 0.01 }, // colchón de teclado
  teclado: { bank: 'synthLead', vol: -15, release: 0.1, jit: 0.003, out: 'vib' }, // pasa por el eco del sonidero
  campanita: { bank: 'epiano', vol: -11, release: 0.35, jit: 0.005 },
  coro: { bank: 'choir', vol: -13, attack: 0.1, release: 0.7, early: 0.05, jit: 0.012 },
  guacharaca: { hits: 'guiro', vol: -7, jit: 0.006, pick: (n, d) => (d >= 0.1 ? 'long' : 'short'), cut: (d) => (d >= 0.1 ? Math.max(0.2, d * 1.1) : 0.1) },
  tumbao: { hits: 'conga', vol: -7, jit: 0.006, pick: (n) => STROKE[n] || 'c' },
  timbal: { hits: 'snare', vol: -11, jit: 0.004, pick: (n, d, v) => (v >= 0.8 ? 'shot' : 'ns'), cut: () => 0.4 },
  campana: { hits: 'cowbell', vol: -12, jit: 0.004, pick: (n, d, v) => (v > 0.5 ? 'open' : 'mute'), cut: () => 0.35 },
  // auditoría de sonido
  // --- pizzicato (banco pizz): el bajo "en pizzicato" de la Marcha turca y las corcheas de Paseo
  pizz: { bank: 'pizz', vol: -13, release: 0.25, ring: 0.5, jit: 0.006 },
  // --- trombón (banco trombone)
  // trombone: el general (notas largas, banda, etc.), sin las muestras que entran en crescendo
  trombone: { bank: 'trombone', vol: -10, attack: 0.01, release: 0.2, jit: 0.006, avoid: TROMBONE_SLOW },
  // tromboneStab: los golpes de metal de Tormenta, una octava abajo de lo que pide el groove
  //   (el groove los pide en D4-C#5, donde no hay trombón grabado; en D3-C#4 suena pleno).
  tromboneStab: { bank: 'trombone', vol: -12, attack: 0.004, release: 0.12, strum: 0.006, jit: 0.006, shift: -12, avoid: TROMBONE_SLOW },
};

// ---------- carga (una vez; las canciones comparten los mismos buffers) ----------
const cache = new Map(); // banco -> Promise<{ clave: ToneAudioBuffer }>

function loadBank(name) {
  if (cache.has(name)) return cache.get(name);
  let files;
  if (PITCHED[name]) {
    const p = PITCHED[name];
    files = Array.isArray(p) ? p.map((n) => [noteKey(n), n]) : Object.entries(p).map(([n, f]) => [noteKey(n), f]);
  } else {
    files = [...new Set(Object.values(HITS[name]).flat())].map((f) => [f, f]);
  }
  const job = Promise.all(files.map(([key, file]) => Tone.ToneAudioBuffer.fromUrl(`${BASE}${name}/${file}.ogg`).then((b) => [key, fix(b, FIX[name]?.[file])]))).then(Object.fromEntries);
  job.catch(() => cache.delete(name)); // si falla, se intenta de nuevo la próxima vez
  cache.set(name, job);
  return job;
}

// Aplica un arreglo de FIX a una muestra recién cargada: ganancia, y si salta el principio,
// un desvanecido de entrada de 5 ms para que no truene al empezar a media onda.
function fix(buf, f) {
  if (!f) return buf;
  const [db = 0, skip = 0] = f;
  const out = skip > 0 && skip < buf.duration - 0.5 ? buf.slice(skip) : buf;
  const g = 10 ** (db / 20);
  const fade = skip > 0 ? Math.round(out.sampleRate * 0.005) : 0;
  for (let c = 0; c < out.numberOfChannels; c++) {
    const a = out.getChannelData(c);
    for (let i = 0; i < a.length; i++) a[i] *= i < fade ? (g * i) / fade : g;
  }
  return out;
}

// En song.voices cada papel es 'preset' o ['preset', dB] (ajuste de volumen para esa canción).
const presetOf = (v) => (Array.isArray(v) ? v[0] : v);
const bankOf = (v) => PRESETS[presetOf(v)]?.bank || PRESETS[presetOf(v)]?.hits;

// Carga lo que necesita una canción. Nunca rechaza: lo que falle se queda con sintetizador.
export async function loadVoices(voices = {}) {
  const banks = [...new Set(Object.values(voices).map(bankOf).filter(Boolean))];
  const got = await Promise.all(banks.map((b) => loadBank(b).then((x) => [b, x], () => [b, null])));
  return Object.fromEntries(got.filter(([, x]) => x));
}

export function preloadAll() {
  return Promise.all(Object.keys({ ...PITCHED, ...HITS }).map((b) => loadBank(b).catch(() => null)));
}

// ---------- adaptadores con la misma firma que los sintetizadores ----------
function humanTime(time, jit, early = 0) {
  const t = time - early + (jit ? gauss() * jit : 0);
  return Math.max(t, Tone.getContext().currentTime + 0.004);
}

// Instrumento afinado: triggerAttackRelease(nota | notas, dur, tiempo, vel), set({ detune }), detune.setValueAtTime
class Voice {
  constructor(buffers, out, p) {
    this.p = p;
    // avoid: muestras del banco que este instrumento no usa (por ejemplo, las que entran en crescendo)
    const urls = p.avoid ? Object.fromEntries(Object.entries(buffers).filter(([k]) => !p.avoid.map(noteKey).includes(k))) : buffers;
    this.s = new Tone.Sampler({ urls, attack: p.attack || 0, release: p.release ?? 0.2 }).connect(out);
    this.s.volume.value = p.vol || 0;
    this.volume = this.s.volume;
    this.cents = 0;
    this.detune = { setValueAtTime: (v) => (this.cents = v) };
  }

  set(o) {
    if (o && 'detune' in o) this.cents = o.detune;
  }

  triggerAttackRelease(notes, dur, time, vel = 0.8) {
    const p = this.p;
    const list = Array.isArray(notes) ? notes : [notes];
    const d = Math.max(Number(dur) || 0.1, p.ring || 0);
    const t0 = humanTime(time, p.jit, p.early);
    const ratio = 2 ** (this.cents / 1200);
    list.forEach((n, i) => {
      const f = Tone.Frequency(n).transpose(p.shift || 0).toFrequency() * ratio;
      const v = Math.min(1, vel * (0.92 + Math.random() * 0.16));
      this.s.triggerAttackRelease(f, d, t0 + i * (p.strum || 0), v); // ganancia lineal, como los sintetizadores
    });
  }

  dispose() {
    this.s.dispose();
  }
}

// Percusión: triggerAttackRelease(dur, tiempo, vel) como NoiseSynth, o (nota, dur, tiempo, vel) como MembraneSynth.
class Hits {
  constructor(buffers, out, p) {
    this.p = p;
    this.sets = HITS[p.hits];
    this.buffers = buffers;
    this.out = new Tone.Volume(p.vol || 0).connect(out);
    this.volume = this.out.volume;
    this.n = 0;
    this.detune = { setValueAtTime() {} };
  }

  set() {}

  triggerAttackRelease(a, b, c, d) {
    const [note, dur, time, vel] = typeof a === 'string' ? [a, b, c, d] : ['C4', a, b, c];
    const p = this.p;
    const k = this.n++;
    const group = p.pick ? p.pick(note, Number(dur) || 0, vel ?? 1, k) : Object.keys(this.sets)[0];
    const files = this.sets[group];
    const buf = this.buffers[files[k % files.length]];
    if (!buf) return;
    const t = humanTime(time, p.jit);
    const v = Math.min(1, (vel ?? 1) * (0.9 + Math.random() * 0.2));
    const src = new Tone.ToneBufferSource({ url: buf, fadeOut: 0.03, playbackRate: 1 + (Math.random() - 0.5) * 0.02 }).connect(this.out);
    src.onended = () => {}; // Tone libera la fuente sola al terminar
    src.start(t, 0, p.cut ? p.cut(Number(dur) || 0) : undefined, v ** 1.3); // un poco más de contraste entre fuerte y suave
  }

  dispose() {
    this.out.dispose();
  }
}

// Arma los instrumentos de la canción sobre las salidas del juego actual.
//   outs = { bus, dry, vib, acc }; banks = lo que devolvió loadVoices
export function buildVoices(voices = {}, banks, outs) {
  const I = {};
  for (const [role, v] of Object.entries(voices)) {
    const base = PRESETS[presetOf(v)];
    const buffers = base && banks[bankOf(v)];
    if (!buffers) continue;
    const p = Array.isArray(v) ? { ...base, vol: (base.vol || 0) + v[1] } : base;
    const out = outs[p.out] || outs.bus;
    I[role] = p.hits ? new Hits(buffers, out, p) : new Voice(buffers, out, p);
  }
  return I;
}
