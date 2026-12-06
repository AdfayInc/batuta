// Motor de la orquesta (Tone.js). Genera la música en vivo para poder
// sumar instrumentos con la racha y desafinar cuando fallas.
// Cada canción trae su propio ritmo (groove); aquí están los instrumentos,
// la melodía, los golpes de acierto/error y el reloj.
//
// Regla de Tone.js: un instrumento de una sola voz no acepta dos notas en el mismo
// instante ni una nota anterior a otra ya programada. Por eso los grooves programan
// cada instrumento en orden de tiempo y los golpes de acierto usan otros instrumentos.
import { INTRO_BARS, OUTRO_BARS } from './songs.js';
import { loadVoices, buildVoices, preloadAll } from './samples.js';
import { buildSynths } from './synths.js';
import { TONADITA, TONADITA_BPM, TONADITA_FIN, TONADITA_VOICES } from './tonadita.js';

const Tone = window.Tone;
const rand = (a, b) => a + Math.random() * (b - a);
const up = (note, semis) => Tone.Frequency(note).transpose(semis).toNote();
const sign = () => (Math.random() < 0.5 ? -1 : 1);

// Instrumentos que se callan cuando la banda se enoja (el pulso sigue para no perder el compás),
// y los de los músicos que dejaron de tocar (away: los da la banda en cada compás).
const SILENT = { triggerAttackRelease() {}, set() {}, detune: { setValueAtTime() {} } };
const QUIET = { 2: new Set(['strings']), 3: new Set(['strings', 'arp', 'pluck', 'conga', 'guiro', 'brass', 'stab', 'ohat']) };
function gate(I, mood, away = null) {
  const off = QUIET[Math.min(mood, 3)];
  if (!off && !away?.size) return I;
  return new Proxy(I, { get: (t, k) => (off?.has(k) || away?.has(k) ? SILENT : t[k]) });
}

// Subida de tono para el final: los instrumentos afinados tocan todo unos semitonos arriba
// (la percusión se queda igual). cache: un envoltorio por instrumento.
const TUNED = new Set(['strings', 'lead', 'synth', 'saw', 'pluck', 'pluckLead', 'bass', 'sub', 'arp', 'accordion', 'brass', 'stab', 'keys', 'kick']);
function transpose(I, semis, cache) {
  if (!semis) return I;
  const tp = (n) => (typeof n === 'string' ? up(n, semis) : Array.isArray(n) ? n.map(tp) : n);
  return new Proxy(I, {
    get(t, k) {
      const inst = t[k];
      if (!inst || !TUNED.has(k)) return inst;
      if (!cache.has(inst)) {
        cache.set(inst, {
          triggerAttackRelease: (n, ...rest) => inst.triggerAttackRelease(tp(n), ...rest),
          set: (o) => inst.set(o),
          detune: inst.detune,
          volume: inst.volume,
        });
      }
      return cache.get(inst);
    },
  });
}

// Tercera diatónica por debajo, según la escala de la canción.
export function thirdBelow(note, scale) {
  const m = Tone.Frequency(note).toMidi();
  for (const d of [3, 4]) if (scale.includes((m - d + 120) % 12)) return Tone.Frequency(m - d, 'midi').toNote();
  return Tone.Frequency(m - 3, 'midi').toNote();
}

// ---------- el "wah wah wah waaah" ----------
const WAH_SHUT = 380; // Hz: la sordina tapada (opaco)
const WAH_OPEN = 2600; // destapada (brillante)
const WAH_GAIN = 0.75; // la muestra del trombón, al nivel del sintetizador de antes (medido)
// Muestras del trombón que arrancan con golpe de lengua; las demás (C3, D#3, G#2, G#3, A#3, D4)
// entran en crescendo y para notas cortas llegan tarde.
const TROMBONE_ATTACK = ['A#1', 'C#2', 'D#2', 'F2', 'A#2', 'D3', 'F3', 'C4', 'C#4', 'D#4', 'F4'];

// La muestra que toca todas las notas del "wah" con menos estiramiento (una sola: mismo color).
function wahRef(bank, notes) {
  if (!bank) return null;
  const ms = notes.map(([n]) => Tone.Frequency(n).toMidi());
  let best = null;
  for (const k of TROMBONE_ATTACK.filter((x) => bank[x])) {
    const m = Tone.Frequency(k).toMidi();
    const far = Math.max(...ms.map((x) => Math.abs(x - m)));
    if (!best || far < best.far) best = { buf: bank[k], m, far };
  }
  return best && best.far <= 4 ? best : null;
}

// Afinación de una nota del "wah", en cents, cada 10 ms: entra 45 cents abajo y sube en 70 ms;
// las cortas se caen 25 cents al final; la larga lleva vibrato de vara (5 por segundo, hasta
// 40 cents) y se cae 1.5 semitonos en sus últimos 0.45 s.
function wahBend(d, last) {
  const n = Math.max(2, Math.round(d * 100));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * d;
    let c = t < 0.07 ? -45 * (1 - t / 0.07) ** 2 : 0;
    if (!last) c -= 25 * Math.max(0, (t - d * 0.65) / (d * 0.35));
    else {
      const depth = 40 * Math.min(1, Math.max(0, (t - 0.3) / 0.5));
      c += depth * Math.sin(2 * Math.PI * 5 * (t - 0.3));
      c -= 150 * Math.max(0, (t - (d - 0.45)) / 0.45) ** 1.5;
    }
    return c;
  });
}

// La sordina que aletea en la nota larga: abre y cierra 5 veces por segundo, cada vez menos abierta.
function wahFlutter(d) {
  const n = Math.max(2, Math.round(d * 100));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * d;
    const top = WAH_OPEN * (1 - 0.45 * (t / d));
    const x = 0.5 + 0.5 * Math.cos(2 * Math.PI * 5 * t);
    return WAH_SHUT * 2 * (top / (WAH_SHUT * 2)) ** x;
  });
}

export class Orchestra {
  constructor() {
    this.ready = false;
    this.layers = 0;
    this.sour = false;
    this.mood = 0;
    this.loopId = null;
    this.banks = {}; // muestras ya cargadas, por banco
  }

  // Carga las muestras de una canción (las demás se siguen cargando en segundo plano).
  async prepare(song) {
    Object.assign(this.banks, await loadVoices(song.voices));
  }

  async init() {
    await Tone.start();
    if (this.ready) return;
    Tone.getContext().lookAhead = 0.05;
    const dest = Tone.getDestination();
    // Limitador de rodilla dura (Tone.Limiter es de rodilla suave y dejaba pasar picos), con los
    // +4 dB de antes ANTES del limitador: suena igual de fuerte y ya no se recorta.
    const limiter = new Tone.Compressor({ threshold: -3, ratio: 20, knee: 0, attack: 0.001, release: 0.08 }).connect(dest);
    const makeup = new Tone.Volume(4).connect(limiter);
    // Volumen por canción, para que todas suenen parejo (song.gain en dB).
    this.songGain = new Tone.Volume(0).connect(makeup);
    // Color por canción: "cinta lenta" (la rebajada: ondula y se oye opaca). Apagado en las demás.
    this.tapeTone = new Tone.Filter(20000, 'lowpass').connect(this.songGain);
    this.tapeVib = new Tone.Vibrato({ frequency: 0.45, depth: 0, wet: 0 }).connect(this.tapeTone);
    const comp = new Tone.Compressor({ threshold: -20, ratio: 3, attack: 0.01, release: 0.2 }).connect(this.tapeVib);
    this.reverb = new Tone.Reverb({ decay: 2.4, preDelay: 0.02, wet: 0.22 }).connect(comp);
    await this.reverb.ready;
    this.comp = comp;
    this.buildKit();
    this.ready = true;
    setTimeout(() => preloadAll(), 1500);
    // el trombón del "wah wah wah waaah" (mientras no cargue, suena el sintetizador)
    loadVoices({ brass: 'trombone' }).then((b) => Object.assign(this.banks, b));
  }

  // Los instrumentos de una canción. Al detener (o al empezar otra) se desconecta el juego
  // entero y se arma uno nuevo: así se callan de golpe las notas que Tone ya tenía
  // programadas, sin pedirles triggerRelease antes de su inicio (eso truena en Tone.js).
  buildKit() {
    const old = this.kit;
    const bus = new Tone.Gain(1).connect(this.reverb);
    const comp = new Tone.Gain(1).connect(this.comp);
    // "Pump" del sidechain: el pad y el bajo bajan con cada bombo (solo lo usa la electrónica).
    const pump = new Tone.Gain(1).connect(bus);
    this.pump = pump;
    const I = {};

    I.strings = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 18 },
      envelope: { attack: 0.35, decay: 0.3, sustain: 0.75, release: 1.2 },
    }).connect(new Tone.Filter(1600, 'lowpass').connect(pump));
    I.strings.volume.value = -22;

    this.vibrato = new Tone.Vibrato(5, 0.04).connect(bus);
    I.lead = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.25, sustain: 0.5, release: 0.45 },
    }).connect(this.vibrato);
    I.lead.volume.value = -7;

    I.synth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.004, decay: 0.18, sustain: 0.3, release: 0.15 },
    }).connect(new Tone.Filter(2800, 'lowpass').connect(this.vibrato));
    I.synth.volume.value = -15;

    this.accVibrato = new Tone.Vibrato(5.5, 0.04).connect(bus);
    // Eco del sonidero: la melodía y el acordeón se repiten (cuánto, lo dice song.fx.echo).
    this.echo = new Tone.FeedbackDelay({ delayTime: 0.45, feedback: 0.42, wet: 1 }).connect(new Tone.Filter(3200, 'lowpass').connect(bus));
    this.echoSend = new Tone.Gain(0).connect(this.echo);
    this.vibrato.connect(this.echoSend);
    this.accVibrato.connect(this.echoSend);
    I.accordion = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsquare', count: 2, spread: 14 },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.85, release: 0.15 },
    }).connect(new Tone.Filter(2400, 'lowpass').connect(this.accVibrato));
    I.accordion.volume.value = -19;

    I.arp = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.003, decay: 0.45, sustain: 0, release: 0.3 },
    }).connect(bus);
    I.arp.volume.value = -14;

    // Piano (si no cargan las muestras): triángulo que se apaga solo, como un piano eléctrico suave.
    I.keys = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.003, decay: 1.2, sustain: 0.12, release: 0.6 },
    }).connect(bus);
    I.keys.volume.value = -12;

    I.pluck = new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3600, resonance: 0.94 }).connect(bus);
    I.pluck.volume.value = -4;
    I.pluckLead = new Tone.PluckSynth({ attackNoise: 1.5, dampening: 5200, resonance: 0.97 }).connect(bus);
    I.pluckLead.volume.value = 0;

    I.brass = new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: { type: 'sawtooth' },
      filter: { Q: 1.5, type: 'lowpass', rolloff: -24 },
      envelope: { attack: 0.04, decay: 0.25, sustain: 0.5, release: 0.35 },
      filterEnvelope: { attack: 0.03, decay: 0.3, sustain: 0.35, release: 0.4, baseFrequency: 260, octaves: 3.2 },
    }).connect(bus);
    I.brass.volume.value = -17;

    I.bass = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { Q: 1, type: 'lowpass', rolloff: -24 },
      envelope: { attack: 0.01, decay: 0.3, sustain: 0.4, release: 0.25 },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.3, baseFrequency: 180, octaves: 2.6 },
    }).connect(pump);
    I.bass.volume.value = -11;

    // Electrónica: lead supersaw con eco, acordes supersaw y hat abierto.
    this.sawDelay = new Tone.PingPongDelay({ delayTime: 0.32, feedback: 0.28, wet: 0.22 }).connect(this.vibrato);
    I.saw = new Tone.Synth({
      oscillator: { type: 'fatsawtooth', count: 5, spread: 32 },
      envelope: { attack: 0.005, decay: 0.2, sustain: 0.55, release: 0.25 },
    }).connect(new Tone.Filter(3600, 'lowpass').connect(this.sawDelay));
    I.saw.volume.value = -5;
    I.stab = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 5, spread: 40 },
      envelope: { attack: 0.004, decay: 0.25, sustain: 0.15, release: 0.3 },
    }).connect(new Tone.Filter(3000, 'lowpass').connect(pump));
    I.stab.volume.value = -7;

    // 808 del reggaetón: con algo de distorsión para que se oiga en bocinas de laptop.
    I.sub = new Tone.MonoSynth({
      portamento: 0.03,
      oscillator: { type: 'triangle' },
      filter: { Q: 0.5, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.005, decay: 0.4, sustain: 0.6, release: 0.2 },
      filterEnvelope: { attack: 0.005, decay: 0.3, sustain: 0.6, release: 0.2, baseFrequency: 400, octaves: 1 },
    }).connect(new Tone.Distortion(0.35).connect(comp));
    I.sub.volume.value = -9;

    I.kick = new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.2 },
    }).connect(comp);
    I.kick.volume.value = -7;

    I.conga = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 1.6,
      envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.1 },
    }).connect(bus);
    I.conga.volume.value = -12;

    I.snare = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.14, sustain: 0 } }).connect(new Tone.Filter(1100, 'highpass').connect(bus));
    I.snare.volume.value = -17;

    I.clap = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.09, sustain: 0 } }).connect(new Tone.Filter({ frequency: 1600, type: 'bandpass', Q: 0.8 }).connect(bus));
    I.clap.volume.value = -9;

    I.guiro = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.005, decay: 0.06, sustain: 0.35, release: 0.03 } }).connect(new Tone.Filter({ frequency: 4500, type: 'bandpass', Q: 1.2 }).connect(bus));
    I.guiro.volume.value = -16;

    I.hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.035, sustain: 0 } }).connect(new Tone.Filter(7000, 'highpass').connect(comp));
    I.hat.volume.value = -27;

    I.ohat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.002, decay: 0.12, sustain: 0 } }).connect(new Tone.Filter(6500, 'highpass').connect(comp));
    I.ohat.volume.value = -28;

    I.crash = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.002, decay: 1.3, sustain: 0 } }).connect(new Tone.Filter(3800, 'highpass').connect(bus));
    I.crash.volume.value = -24;

    I.tick = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.02 } }).connect(comp);
    I.tick.volume.value = -13;

    // "Wah wah wah waaah": trombón con sordina de émbolo. La sordina es este filtro, que abre y cierra.
    // Suena el trombón grabado (samples/trombone) por wahAmp; si no cargó, este sintetizador.
    this.plunger = new Tone.Filter({ type: 'lowpass', frequency: 380, Q: 2.5, rolloff: -24 }).connect(bus);
    this.wahAmp = new Tone.Gain(0).connect(this.plunger);
    this.trombone = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { Q: 1, type: 'lowpass', rolloff: -12 },
      envelope: { attack: 0.04, decay: 0.2, sustain: 0.85, release: 0.12 },
      filterEnvelope: { attack: 0.05, decay: 0.3, sustain: 0.6, release: 0.2, baseFrequency: 300, octaves: 3 },
    }).connect(this.plunger);
    this.trombone.volume.value = -7;

    this.I = I;
    this.kit = { bus, comp, I, extra: [this.vibrato, this.accVibrato, this.plunger, this.wahAmp, this.trombone, this.sawDelay, pump, this.echo, this.echoSend] };
    if (old) {
      old.bus.disconnect();
      old.comp.disconnect();
      setTimeout(() => {
        for (const n of [...Object.values(old.I), ...old.extra, old.bus, old.comp]) {
          try {
            n.dispose();
          } catch {
            // ya estaba liberado
          }
        }
      }, 4000);
    }
  }

  // ---------- reproducción ----------

  // onDownbeat(w, time): se llama al inicio de cada ventana w (w = total significa el final).
  //   Devuelve { judged, ok, layers, sour, over }.
  // onBeat(bar, beat, pos): para animar; pos = { w, i } (pregunta y compás dentro de ella) o null.
  // canAdvance(): si ya contestaste, la pregunta se califica en la siguiente línea de compás
  // en vez de esperar a que acabe su ventana. onEnd(): la pieza terminó.
  // ticks: false quita el metrónomo (para solo escuchar).
  play(song, totalWindows, { onDownbeat, onBeat, onEnd, canAdvance, ticks: useTicks = true, everyone = false }) {
    this.stop();
    this.song = song;
    // everyone: toca la banda completa aunque en la última partida se hayan ido músicos (solo escuchar)
    this.everyone = everyone;
    // Instrumentos grabados de esta canción, encima de los sintetizadores, y los sintetizadores
    // propios de la canción (song.synths, ver synths.js).
    const outs = { bus: this.kit.bus, dry: this.kit.comp, vib: this.vibrato, acc: this.accVibrato, pump: this.pump };
    const sampled = buildVoices(song.voices, this.banks, outs);
    const synthed = buildSynths(song.synths, outs, song);
    this.I = { ...this.kit.I, ...sampled, ...synthed };
    this.kit.extra.push(...Object.values(sampled), ...Object.values(synthed));
    this.songGain.volume.value = song.gain || 0;
    this.layers = 0;
    this.sour = false;
    this.mood = 0;
    this.away = null;
    this.key = 0; // semitonos arriba (sube en el último tramo)
    this.tpCache = new Map();
    this.w = -1;
    this.total = totalWindows;
    this.lastHitAt = -1;
    const tr = Tone.getTransport();
    const draw = Tone.getDraw();
    tr.bpm.value = song.bpm;
    tr.timeSignature = 4;
    this.sawDelay.delayTime.value = (60 / song.bpm) * 0.75; // corchea con puntillo
    this.setColor(song);
    tr.position = 0;
    const spb = 60 / song.bpm;
    const wb = song.windowBars;
    let outroBar = Infinity; // se sabe cuando se califica la última pregunta
    let bar = 0;
    let w = -1; // pregunta en curso
    let winStart = 0; // compás en que empezó

    this.loopId = tr.scheduleRepeat((time) => {
      const b = bar++;
      if (b >= outroBar + OUTRO_BARS) {
        this.clearLoop();
        tr.stop(time + 0.05);
        draw.schedule(() => onEnd(), time);
        return;
      }
      const due = w >= 0 && w < totalWindows && (b - winStart >= wb || (b > winStart && !!canAdvance?.()));
      if (b === INTRO_BARS || due) {
        w += 1;
        winStart = b;
        this.w = w;
        if (w === totalWindows) outroBar = b;
        const info = onDownbeat(w, time) || {};
        if ('layers' in info) this.layers = info.layers;
        if ('sour' in info) this.sour = info.sour;
        if ('mood' in info) this.mood = info.mood;
        if (info.judged) {
          if (info.ok) this.hitGood(time, b);
          else this.hitBad(time, b);
        }
        if (info.over) {
          this.clearLoop();
          tr.stop(time + 0.02);
          this.wahWah(time + 0.35);
          return;
        }
      }
      if (b >= outroBar) {
        if (b === outroBar) this.finale(time, spb);
      } else {
        let ticks = null;
        if (!useTicks) ticks = null;
        else if (b === INTRO_BARS - 1) ticks = 'count';
        else if (w >= 0 && b - winStart === wb - 1) ticks = 'last2';
        this.scheduleBar(time, b, spb, ticks);
      }
      const pos = w >= 0 && w < totalWindows ? { w, i: b - winStart } : null;
      for (let k = 0; k < 4; k++) draw.schedule(() => onBeat(b, k, pos), time + k * spb);
    }, '1m', 0);

    tr.start('+0.15');
  }

  // Los instrumentos en el tono de ahora (sube para el último tramo de la canción).
  tuned() {
    return transpose(this.I, this.key, this.tpCache);
  }

  scheduleBar(time, b, spb, ticks) {
    const s = this.song;
    const I = this.I;
    this.away = (!this.everyone && this.silent?.()) || null;
    // Vida: para el último tercio la canción sube de tono, al empezar una vuelta completa.
    const lift = s.lift ?? 2;
    if (lift && !this.key && this.total > 2 && this.w >= Math.ceil(this.total * 0.62) && b % s.chords.length === 0) {
      this.key = lift;
      this.tpCache = new Map();
    }
    const o = {
      b,
      time,
      spb,
      at: (beat) => time + beat * spb,
      ch: s.chords[b % s.chords.length],
      L: this.layers,
      sour: this.sour,
      intro: b < INTRO_BARS,
      pos: b % 8, // compás dentro de la frase (el 7 lleva remate)
      cycle: Math.floor(b / 8),
      I: gate(this.tuned(), this.mood, this.away),
      up,
      duck: (t) => this.duck(t, spb),
      echo: (t, amount, len) => this.echoThrow(t, amount, len),
    };
    const sour = this.sour;
    I.strings.set({ detune: sour ? 38 : 0 });
    I.arp.set({ detune: sour ? -45 : 0 });
    I.accordion.set({ detune: sour ? sign() * 70 : 0 });
    I.brass.set({ detune: 0 });
    this.vibrato.depth.setValueAtTime(sour ? 0.45 : 0.04, time);
    this.vibrato.frequency.setValueAtTime(sour ? 7 : 5, time);
    this.accVibrato.depth.setValueAtTime(sour ? 0.4 : 0.04, time);

    s.groove(o);
    if (!o.intro && (o.L >= 1 || sour)) this.playMelody(o);
    // Vida: platillo al entrar cada frase nueva (si la banda va bien y no acaba de sonar el del acierto)
    if (s.percussion !== false && !o.intro && b >= 8 && o.pos === 0 && o.L >= 2 && this.lastHitAt !== time) o.I.crash.triggerAttackRelease(1.4, time, 0.2);

    // Cuenta regresiva: clics en los últimos pulsos antes de que se evalúe la respuesta.
    if (ticks === 'count') [0, 1, 2, 3].forEach((k) => I.tick.triggerAttackRelease(k === 3 ? 'C7' : 'G6', 0.05, o.at(k), 0.8));
    if (ticks === 'last2') [2, 3].forEach((k) => I.tick.triggerAttackRelease(k === 3 ? 'C7' : 'G6', 0.05, o.at(k), 0.7));
  }

  // Eco del sonidero "aventado": abre el envío al eco un momento (amount 0..1, len en segundos)
  // y lo regresa a song.fx.echo; las repeticiones siguen sonando solas.
  echoThrow(t, amount = 0.7, len = 0.5) {
    const g = this.echoSend.gain;
    g.setValueAtTime(amount, t);
    g.setValueAtTime(this.song?.fx?.echo ?? 0, t + len);
  }

  // Sidechain: baja el pad y el bajo con el bombo (casi hasta callarlos) y los deja subir en
  // curva, rápido al principio y lento al final (el "pump" de la electrónica).
  duck(t, spb) {
    const g = this.pump.gain;
    g.setValueAtTime(1, t);
    g.linearRampToValueAtTime(0.18, t + 0.01);
    g.linearRampToValueAtTime(0.62, t + spb * 0.28);
    g.linearRampToValueAtTime(1, t + spb * 0.62);
  }

  // Melodía: con racha suena limpia; después de un fallo, desafinada y con notas equivocadas.
  playMelody(o) {
    const s = this.song;
    const I = o.I; // si el de la melodía se fue, no suena
    const lead = s.lead || 'lead';
    for (const [beat, note0, dur] of s.melody[o.b % s.melody.length]) {
      const t = o.at(beat);
      const d = dur * o.spb * 0.92;
      let note = note0;
      if (o.sour && Math.random() < (lead === 'pluckLead' ? 0.6 : 0.3)) note = up(note, sign());
      if (lead === 'pluckLead') {
        I.pluckLead.triggerAttackRelease(note, d, t, 0.9);
      } else if (lead === 'accordion') {
        const notes = [note];
        if (s.harmony && o.L >= 2 && s.scale) notes.push(thirdBelow(note0, s.scale));
        I.accordion.triggerAttackRelease(notes, d, t, 0.8);
      } else {
        const syn = I[lead];
        syn.detune.setValueAtTime(o.sour ? sign() * rand(60, 130) : 0, t);
        syn.triggerAttackRelease(note, d, t, o.sour ? 0.7 : 0.85);
      }
      // Vida: con racha, otro instrumento dobla la melodía (en la segunda mitad de la frase,
      // y en toda la frase cuando la banda va con todo). Afinado aunque la melodía no lo esté.
      const dbl = s.double;
      if (dbl && !o.sour && o.L >= 2 && (o.L >= 3 || o.cycle % 2 === 1 || o.pos >= 4)) {
        I[dbl.inst].triggerAttackRelease(up(note0, dbl.oct || 0), d, t, dbl.vel || 0.45);
      }
    }
  }

  voice() {
    return this.tuned()[this.song.hitVoice || 'brass'];
  }

  // Acierto: el acorde del compás, en su registro y sin desafinar (antes iba una octava arriba y muy fuerte).
  hitGood(time, b) {
    const ch = this.song.chords[b % this.song.chords.length];
    const v = this.voice();
    v.set({ detune: 0 });
    v.triggerAttackRelease(ch.pad, 0.3, time, 0.55);
    if (this.song.percussion !== false) this.I.crash.triggerAttackRelease(1.2, time, 0.3); // (el piano solo y las cuerdas, sin platillo)
    this.lastHitAt = time;
  }

  hitBad(time, b) {
    const ch = this.song.chords[b % this.song.chords.length];
    const root = up(ch.pad[0], 12);
    const v = this.voice();
    v.set({ detune: 35 });
    v.triggerAttackRelease([root, up(root, 1), up(root, 6)], 0.5, time, 0.9);
    if (this.song.percussion !== false) this.I.snare.triggerAttackRelease(0.2, time, 0.8);
  }

  finale(time, spb) {
    const I = gate(this.tuned(), 0, this.everyone ? null : this.silent?.()); // el acorde final lo tocan los que se quedaron
    const ch = this.song.chords[0];
    const v = this.voice();
    I.strings.set({ detune: 0 });
    v.set({ detune: 0 });
    I.strings.triggerAttackRelease(ch.pad, spb * 7, time, 0.75);
    v.triggerAttackRelease(ch.pad.map((n) => up(n, 12)), spb * 3, time, 0.8);
    I.bass.triggerAttackRelease(ch.bass, spb * 3, time, 0.9);
    const top = up(ch.pad[2], 12);
    const lead = this.song.lead || 'lead';
    if (lead === 'pluckLead') I.pluckLead.triggerAttackRelease(top, spb * 3, time, 0.9);
    else if (lead === 'accordion') I.accordion.triggerAttackRelease([top], spb * 3, time, 0.8);
    else {
      I[lead].detune.setValueAtTime(0, time);
      I[lead].triggerAttackRelease(top, spb * 3, time, 0.8);
    }
    if (this.song.percussion !== false) I.kick.triggerAttackRelease('C1', 0.6, time, 1); // sin bombo en las de cuerdas y piano
  }

  // "Wah wah wah waaah": la orquesta se detiene. Tres "wah" cortos que bajan por semitonos y uno largo.
  // Cada nota entra un poco abajo (los labios), la sordina abre ("wa") y cierra al final ("u").
  // La última tiembla (vibrato de vara y la sordina que aletea) y se cae medio tono al apagarse.
  // Un Sampler no desliza el tono: cada nota es una fuente propia con su velocidad de lectura en rampa.
  wahWah(t0) {
    const notes = [['G3', 0.42], ['F#3', 0.42], ['F3', 0.42], ['E3', 1.7]];
    const ref = wahRef(this.banks.trombone, notes);
    const f = this.plunger.frequency;
    f.cancelScheduledValues(t0);
    this.wahAmp.gain.cancelScheduledValues(t0);
    f.setValueAtTime(WAH_SHUT, t0);
    let t = t0;
    notes.forEach(([n, d], i) => {
      const last = i === notes.length - 1;
      // la sordina: abre en 0.14 s; las cortas cierran al final, la larga aletea y luego cierra
      f.setValueAtTime(WAH_SHUT, t);
      f.exponentialRampToValueAtTime(WAH_OPEN, t + 0.14);
      if (last) {
        f.setValueCurveAtTime(wahFlutter(d - 0.6), t + 0.3, d - 0.6);
        f.exponentialRampToValueAtTime(WAH_SHUT * 0.8, t + d);
      } else {
        f.setValueAtTime(WAH_OPEN, t + d * 0.55);
        f.exponentialRampToValueAtTime(WAH_SHUT * 1.5, t + d * 0.97);
      }
      const cents = wahBend(d, last);
      if (ref) this.wahSample(ref, Tone.Frequency(n).toMidi() - ref.m, cents, t, d, last);
      else {
        this.trombone.detune.setValueCurveAtTime(cents, t, d);
        this.trombone.triggerAttackRelease(n, d - 0.03, t, 0.9);
      }
      t += d;
    });
  }

  // Una nota del trombón grabado: semis = semitonos desde la muestra; cents = la curva de afinación.
  // El volumen va en wahAmp (compartido: las notas no se enciman), y la fuente se libera sola.
  // (No hagas un Gain por nota que se libere en onended: en Tone.Offline ese onended llega antes
  // del render y la nota sale muda.)
  wahSample(ref, semis, cents, t, d, last) {
    const src = new Tone.ToneBufferSource({ url: ref.buf, fadeIn: 0.01, fadeOut: 0.06 }).connect(this.wahAmp);
    const rate = 2 ** (semis / 12);
    src.playbackRate.setValueCurveAtTime(cents.map((c) => rate * 2 ** (c / 1200)), t, d);
    const g = this.wahAmp.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(WAH_GAIN * 0.6, t + 0.03); // sordina cerrada: más quedito
    g.linearRampToValueAtTime(WAH_GAIN, t + 0.16);
    g.setValueAtTime(WAH_GAIN, t + d * (last ? 0.6 : 0.8));
    g.linearRampToValueAtTime(0, t + d);
    src.onended = () => {};
    src.start(t, 0.02); // brinca los primeros 20 ms (antes del soplido)
    src.stop(t + d + 0.02);
  }

  // Sonido suelto para la pantalla de práctica (ok = acierto; si no, un tono grave).
  blip(ok = true) {
    if (!this.I) return;
    if (ok) this.I.arp.triggerAttackRelease(['C5', 'E5', 'G5'], 0.25, Tone.now() + 0.01, 0.6);
    else this.I.arp.triggerAttackRelease(['C3', 'Gb3'], 0.3, Tone.now() + 0.01, 0.5);
  }

  // Un instrumento se estrella contra la pantalla: golpe sordo y vidrio que cruje.
  impact() {
    if (!this.ensureFx()) return;
    const at = Math.max(Tone.now() + 0.01, this.fx.last + 0.05);
    this.fx.last = at;
    this.fx.thud.triggerAttackRelease('G1', 0.3, at);
    this.fx.crack.triggerAttackRelease(0.2, at + 0.005);
  }

  // Martillazo (cuando arman la escalerita).
  knock() {
    if (!this.ensureFx()) return;
    const at = Math.max(Tone.now() + 0.01, this.fx.last + 0.05);
    this.fx.last = at;
    this.fx.thud.triggerAttackRelease('E4', 0.08, at, 0.7);
  }

  // Campana de la escuela: un timbre que repica (empieza y termina la clase).
  bell() {
    if (!this.ensureFx()) return;
    const f = this.fx;
    if (!f.bell) {
      f.bell = new Tone.FMSynth({
        harmonicity: 2.76,
        modulationIndex: 7,
        envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.25 },
        modulationEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.1 },
      }).connect(this.reverb || this.comp);
      f.bell.volume.value = -21;
    }
    const t = Tone.now() + 0.03;
    for (let i = 0; i < 18; i++) f.bell.triggerAttackRelease(i % 2 ? 'E6' : 'D#6', 0.04, t + i * 0.062, i < 14 ? 0.9 : 0.9 * (18 - i) / 4);
  }

  // La canción sorpresa se desbloqueó: un "power-up" de consola. Cuadradas que suben por mi mayor
  // en fusas y el acorde al final.
  fanfare() {
    if (!this.ensureFx()) return;
    const f = this.fx;
    if (!f.chip) {
      f.chip = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'square' },
        envelope: { attack: 0.002, decay: 0.12, sustain: 0.35, release: 0.15 },
      }).connect(new Tone.Filter(5000, 'lowpass').connect(this.reverb || this.comp));
      f.chip.volume.value = -25;
    }
    const t = Tone.now() + 0.05;
    ['B4', 'E5', 'G#5', 'B5', 'E6', 'G#6'].forEach((n, i) => f.chip.triggerAttackRelease(n, 0.06, t + i * 0.055, 0.8));
    f.chip.triggerAttackRelease(['E5', 'G#5', 'B5', 'E6'], 0.45, t + 0.36, 0.7);
  }

  // El gis rasca el pizarrón mientras el maestro escribe (ms = cuánto dura lo que escribe).
  chalk(ms = 600) {
    if (!this.ensureFx()) return;
    const f = this.fx;
    if (!f.chalk) {
      const bp = new Tone.Filter({ frequency: 3200, type: 'bandpass', Q: 1.4 }).connect(this.comp);
      f.chalk = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.004, decay: 0.05, sustain: 0.25, release: 0.03 } }).connect(bp);
      f.chalk.volume.value = -27;
    }
    let at = Math.max(Tone.now() + 0.02, f.chalkUntil || 0);
    const end = at + Math.min(2.4, ms / 1000);
    while (at < end) {
      const d = 0.03 + Math.random() * 0.07;
      f.chalk.triggerAttackRelease(d, at, 0.5 + Math.random() * 0.5);
      at += d + 0.03 + Math.random() * 0.09;
    }
    f.chalkUntil = at;
  }

  // ---------- la tonadita de "Probar la batuta" (js/tonadita.js) ----------
  // Carga piano, contrabajo, palmas y arpa. Mientras no estén, la melodía suena con el sintetizador.
  prepareTonadita() {
    if (!this.ready) return Promise.resolve();
    this.tnLoading ||= loadVoices(TONADITA_VOICES)
      .then((banks) => {
        Object.assign(this.banks, banks);
        const bus = new Tone.Gain(1).connect(this.reverb);
        this.tn = { bus, I: buildVoices(TONADITA_VOICES, this.banks, { bus, dry: this.comp }), end: 0 };
      })
      .catch(() => {
        this.tnLoading = null; // se vuelve a intentar la próxima vez
      });
    return this.tnLoading;
  }

  // Toca la frase número step (0..5), key semitonos más arriba. Devuelve en cuántos segundos empieza.
  tonadita(step, key = 0) {
    const ph = TONADITA[step];
    if (!this.ready || !ph) return 0;
    const spb = 60 / TONADITA_BPM;
    const now = Tone.now() + 0.03;
    const tn = this.tn || { I: {}, end: 0 };
    // Si la anterior sigue sonando, esta entra cuando acabe; si vas muy rápido no se acumula.
    let t0 = Math.max(now, tn.end);
    if (t0 - now > 0.9) t0 = now;
    const at = (b) => t0 + b * spb;
    const tr = (n) => (key ? up(n, key) : n);
    const mel = tn.I.mel || this.I?.arp;
    for (const [b, n, d] of ph.mel) mel?.triggerAttackRelease(tr(n), d * spb * 0.95, at(b), d >= 0.5 ? 0.9 : 0.62);
    for (const [b, n, d] of ph.bass || []) tn.I.bass?.triggerAttackRelease(tr(n), d * spb, at(b), 0.8);
    for (const [b, ns, d] of ph.chord || []) tn.I.chord?.triggerAttackRelease(ns.map(tr), d * spb, at(b), 0.5);
    for (const b of ph.clap || []) tn.I.clap?.triggerAttackRelease(0.1, at(b), b % 1 ? 0.55 : 0.8);
    const len = Math.max(...ph.mel.map(([b, , d]) => b + Math.min(d, 1)));
    if (ph.end) TONADITA_FIN.forEach((n, i) => tn.I.harp?.triggerAttackRelease(tr(n), 1.6, at(2.5) + 0.05 + i * 0.07, 0.55 + i * 0.04));
    tn.end = at(len);
    return t0 - now;
  }

  ensureFx() {
    if (!this.ready) return false;
    if (!this.fx) {
      const thud = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 5, envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 } }).connect(this.comp);
      thud.volume.value = -4;
      const hp = new Tone.Filter(2500, 'highpass').connect(this.reverb || this.comp);
      const crack = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.22, sustain: 0 } }).connect(hp);
      crack.volume.value = -12;
      this.fx = { thud, crack, last: 0 };
    }
    return true;
  }

  // Solo escuchar: la pieza completa, sin preguntas, aciertos ni metrónomo. Las capas entran
  // poco a poco, como cuando vas bien en el juego, hasta que suena la banda entera.
  listen(song, totalWindows, { onBeat = () => {}, onEnd = () => {} } = {}) {
    this.play(song, totalWindows, {
      onDownbeat: (w) => ({ layers: Math.min(3, 1 + Math.floor(w / 2)), sour: false, mood: 0 }),
      onBeat,
      onEnd,
      ticks: false,
      everyone: true,
    });
  }

  // Las notas ya programadas del compás en curso no se pueden cancelar,
  // así que la pausa silencia la salida y detiene el reloj.
  pause() {
    Tone.getDestination().mute = true;
    Tone.getTransport().pause();
  }

  resume() {
    Tone.getTransport().start('+0.05');
    Tone.getDestination().mute = false;
  }

  clearLoop() {
    if (this.loopId != null) Tone.getTransport().clear(this.loopId);
    this.loopId = null;
  }

  stop() {
    const tr = Tone.getTransport();
    this.clearLoop();
    tr.stop();
    tr.cancel(0);
    if (this.ready) {
      this.buildKit();
      this.setColor(null);
    }
    Tone.getDestination().mute = false;
  }

  // Efectos propios de una canción (song.fx): tape = cinta lenta, lowpass = Hz, reverb = 0..1, echo = 0..1.
  setColor(song) {
    const fx = (song && song.fx) || {};
    this.reverb.wet.value = fx.reverb ?? 0.22;
    this.tapeTone.frequency.value = fx.lowpass ?? 20000;
    this.tapeVib.wet.value = fx.tape ? 1 : 0;
    this.tapeVib.depth.value = fx.tape ? 0.16 : 0;
    this.echoSend.gain.value = fx.echo ?? 0;
    if (song) this.echo.delayTime.value = (60 / song.bpm) * 0.75;
  }
}
