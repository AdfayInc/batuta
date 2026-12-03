// Sintetizadores propios de una canción (el reggaetón y la electrónica): voz con autotune,
// 808 que se desliza, supersierras, marimba, colchón y el "whoosh" que sube antes de cada frase.
// Cada canción dice en song.synths qué papel toca cada uno:
//   synths: { synth: 'vozAuto', keys: 'vozCoro', sub: 'sub808', ... }
// Los papeles son los mismos que usan los grooves (y los que band.js calla cuando el músico se va),
// y la firma es la de los sintetizadores de music.js: triggerAttackRelease(nota | notas, dur, tiempo, vel),
// set({ detune }), detune.setValueAtTime y volume. El "whoosh" (papel de golpe) usa (dur, tiempo, vel).
// Todo sale por las salidas del juego de la canción (outs = { bus, dry, pump }), así que al detener
// se callan con él y se liberan solos.
const Tone = globalThis.Tone; // (en las pruebas de node no existe; ahí solo se leen las tablas)

const hz = (n) => Tone.Frequency(n).toFrequency();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Envolvente lineal por puntos sobre una ganancia: retoma desde donde va (cancelAndHold, sin
// chasquidos), sigue los puntos [tiempo, valor] y la corta al final de la nota si es más corta
// que el ataque y la caída. Devuelve cuándo empieza a soltarse.
function envelope(param, t, dur, pts, release) {
  param.cancelAndHoldAtTime(t);
  let pt = t;
  let pv = param.getValueAtTime(t);
  const end = t + Math.max(0.02, dur);
  for (const [tt, vv] of pts) {
    if (tt >= end) {
      const v = pv + ((vv - pv) * (end - pt)) / Math.max(1e-6, tt - pt);
      param.linearRampToValueAtTime(v, end);
      pt = end;
      pv = v;
      break;
    }
    param.linearRampToValueAtTime(vv, tt);
    pt = tt;
    pv = vv;
  }
  if (pt < end) param.linearRampToValueAtTime(pv, end);
  param.linearRampToValueAtTime(0, end + release);
  return end;
}

// ---------- la voz con autotune ----------
// Una sierra (las cuerdas vocales) pasa por tres filtros de banda en paralelo (los formantes: la
// boca). Cada nota canta una sílaba sin palabras ("woh", "yeh", "ah"...): los formantes van de la
// consonante a la vocal en ~45 ms. El autotune "duro": la afinación brinca de una nota a la otra en
// unos 25 ms, sin vibrato; al entrar después de un silencio, entra un poco abajo y se "engancha".
// Formantes de voz aguda (Hz) y cuánto suena cada uno.
export const VOWELS = {
  a: [[850, 1250, 2900], [1, 0.6, 0.3]],
  e: [[580, 1900, 2750], [1, 0.5, 0.35]],
  o: [[520, 900, 2700], [1, 0.6, 0.15]],
  u: [[380, 850, 2600], [1, 0.35, 0.1]], // "uu" (y la consonante w)
  U: [[720, 1300, 2800], [1, 0.55, 0.25]], // "uh" (la del inglés "cup")
  i: [[330, 2350, 3050], [0.9, 0.45, 0.35]], // solo para la consonante y, y las colas "ey", "ay"
};
const TAIL = { a: 'i', e: 'i', o: 'u' }; // las notas largas se cierran: "ay", "ey", "ou"

// Cuánto suena una nota con una vocal (dB, modelo de los filtros sobre los armónicos de la sierra).
// Sirve para emparejar el volumen: con pocos armónicos (notas agudas) unas vocales se apagan.
function vowelLevel(f0, vowel, p) {
  const [F, A] = VOWELS[vowel];
  const sh = p.shift || 1;
  let sum = 0;
  const top = Math.min(48, Math.floor(16000 / f0));
  for (let n = 1; n <= top; n++) {
    const f = n * f0;
    let re = 0;
    let im = 0;
    for (let i = 0; i < 3; i++) {
      const w = f / (F[i] * sh);
      const q = p.q[i];
      // pasabanda (como el BiquadFilter): (s/Q) / (s² + s/Q + 1), s = jw
      const dr = 1 - w * w;
      const di = w / q;
      const d2 = dr * dr + di * di;
      re += (A[i] * (di * di)) / d2;
      im += (A[i] * (di * dr)) / d2;
    }
    const wb = f / (900 * sh); // el cuerpo: un pasabajos suave
    const br = 1 - wb * wb;
    const bi = wb / 0.707;
    const b2 = br * br + bi * bi;
    re += (p.body * br) / b2;
    im += (p.body * -bi) / b2;
    sum += (re * re + im * im) / (n * n);
  }
  return 10 * Math.log10(sum + 1e-12);
}

// Una voz: sierra -> formantes -> ganancia de la nota.
class VozCore {
  constructor(dest, p, det, breath) {
    this.p = p;
    this.osc = new Tone.Oscillator({ type: p.wave || 'sawtooth', frequency: 440 });
    det.connect(this.osc.detune);
    this.src = new Tone.Gain(1);
    this.osc.connect(this.src);
    if (breath) breath.connect(this.src);
    this.amp = new Tone.Gain(0).connect(dest);
    const sh = p.shift || 1;
    this.F = p.q.map((Q, i) => {
      const f = new Tone.Filter({ type: 'bandpass', frequency: VOWELS.o[0][i] * sh, Q });
      const g = new Tone.Gain(VOWELS.o[1][i]);
      this.src.chain(f, g, this.amp);
      return { f, g };
    });
    this.body = new Tone.Filter({ type: 'lowpass', frequency: 900 * sh, Q: 0.707 });
    this.bodyG = new Tone.Gain(p.body);
    this.src.chain(this.body, this.bodyG, this.amp);
    this.osc.start();
    this.until = -1;
    this.last = 0;
    this.vowel = 'o';
  }

  // Lleva los formantes a una vocal entre t0 y t1 (desde lo que tengan en t0).
  shape(t0, t1, vowel, hold = true) {
    const sh = this.p.shift || 1;
    const [F, A] = VOWELS[vowel];
    this.F.forEach(({ f, g }, i) => {
      if (hold) {
        f.frequency.cancelAndHoldAtTime(t0);
        g.gain.cancelAndHoldAtTime(t0);
      } else {
        f.frequency.setValueAtTime(f.frequency.getValueAtTime(t0), t0);
        g.gain.setValueAtTime(g.gain.getValueAtTime(t0), t0);
      }
      f.frequency.exponentialRampToValueAtTime(F[i] * sh, t1);
      g.gain.linearRampToValueAtTime(A[i], t1);
    });
  }

  // Pone los formantes de golpe en una forma (la consonante) en el tiempo t.
  jump(t, vowel) {
    const sh = this.p.shift || 1;
    const [F, A] = VOWELS[vowel];
    this.F.forEach(({ f, g }, i) => {
      f.frequency.cancelAndHoldAtTime(t);
      g.gain.cancelAndHoldAtTime(t);
      f.frequency.setValueAtTime(F[i] * sh, t);
      g.gain.setValueAtTime(A[i], t);
    });
  }

  play(note, dur, t, vel, [cons, vowel]) {
    const p = this.p;
    const f0 = hz(note);
    const fr = this.osc.frequency;
    const legato = this.last > 0 && t - this.until < (p.legato ?? 0.16);
    fr.cancelAndHoldAtTime(t);
    if (legato && p.glide) {
      // autotune: de la nota anterior a esta en unos milisegundos, sin pasar por en medio despacio
      fr.setValueAtTime(this.last, t);
      fr.exponentialRampToValueAtTime(f0, t + p.glide);
    } else if (p.scoop) {
      fr.setValueAtTime(f0 * 2 ** (-p.scoop / 1200), t);
      fr.exponentialRampToValueAtTime(f0, t + 0.03);
    } else fr.setValueAtTime(f0, t);
    // la sílaba: consonante -> vocal (si no hay consonante, la vocal sale de la anterior)
    const on = p.onset ?? 0.045;
    if (cons) this.jump(t, cons);
    this.shape(t, t + on, vowel, !cons);
    // notas largas: la vocal se cierra al final ("ay", "ey", "ou")
    if (TAIL[vowel] && dur > (p.tailAfter ?? 0.45)) {
      const mid = VOWELS[vowel][0].map((x, i) => x * 0.45 + VOWELS[TAIL[vowel]][0][i] * 0.55);
      const sh = p.shift || 1;
      this.F.forEach(({ f }, i) => {
        f.frequency.setValueAtTime(VOWELS[vowel][0][i] * sh, t + dur * 0.55);
        f.frequency.exponentialRampToValueAtTime(mid[i] * sh, t + dur * 0.95);
      });
    }
    // volumen parejo entre notas y vocales (el autotune también "plancha" la voz)
    const lvl = vowelLevel(f0, vowel, p);
    const comp = clamp(10 ** (((p.target ?? -3) - lvl) * (p.level ?? 0.8) / 20), 0.5, 2.2);
    const v = vel * comp;
    const e = p.env;
    this.until = envelope(this.amp.gain, t, dur, [[t + e.a, v], [t + e.a + e.d, v * e.s]], e.r);
    this.last = f0;
    this.vowel = vowel;
  }

  dispose() {
    for (const n of [this.osc, this.src, this.amp, this.body, this.bodyG, ...this.F.flatMap(({ f, g }) => [f, g])]) n.dispose();
  }
}

// La voz completa: una (lead) o varias (coros y "chops"), con su eco y su saturación.
class Voz {
  constructor(outs, p, spb) {
    this.p = p;
    const out = outs[p.out] || outs.bus;
    this.vol = new Tone.Volume(p.vol || 0).connect(out);
    this.volume = this.vol.volume;
    // presencia (2.8 kHz): que la voz corte encima de la base
    this.presence = new Tone.Filter({ type: 'peaking', frequency: 2800, Q: 0.8, gain: p.presence ?? 4 }).connect(this.vol);
    this.hp = new Tone.Filter({ type: 'highpass', frequency: p.hp || 160, Q: 0.7 }).connect(this.presence);
    // un poco de saturación: el zumbido "robótico" de la voz procesada
    this.drive = new Tone.Distortion({ distortion: p.drive ?? 0.12, oversample: '2x', wet: 0.6 }).connect(this.hp);
    this.mix = new Tone.Gain(1).connect(this.drive);
    // eco en corchea con puntillo (el de las voces de reggaetón), oscurecido
    this.send = new Tone.Gain(p.echo ?? 0.2);
    this.delay = new Tone.PingPongDelay({ delayTime: spb * (p.echoBeats ?? 0.75), feedback: p.echoFb ?? 0.3, wet: 1 });
    this.delayLp = new Tone.Filter({ type: 'lowpass', frequency: 3800 }).connect(this.vol);
    this.hp.connect(this.send);
    this.send.chain(this.delay, this.delayLp);
    this.det = new Tone.Signal(0, 'cents');
    this.detune = this.det;
    // aire: un poco de ruido agudo que también pasa por los formantes
    this.noise = new Tone.Noise('pink').start();
    this.breathHp = new Tone.Filter({ type: 'highpass', frequency: 1800 });
    this.breath = new Tone.Gain(p.breath ?? 0.03);
    this.noise.chain(this.breathHp, this.breath);
    this.voices = Array.from({ length: p.poly || 1 }, () => new VozCore(this.mix, p, this.det, this.breath));
    this.k = 0;
  }

  set(o) {
    if (o && 'detune' in o) this.det.value = o.detune;
  }

  // La sílaba que toca: la siguiente del patrón del preset; las notas largas, vocal abierta.
  syllable(dur) {
    const p = this.p;
    if (p.long && dur > (p.longAfter ?? 0.5)) return p.long[this.k++ % p.long.length];
    return p.syl[this.k++ % p.syl.length];
  }

  // Una voz libre (o la que acaba primero).
  pick(t, taken) {
    let best = null;
    for (const v of this.voices) {
      if (taken.has(v)) continue;
      if (!best || v.until < best.until) best = v;
    }
    return best || this.voices[0];
  }

  triggerAttackRelease(notes, dur, time, vel = 0.8) {
    const list = Array.isArray(notes) ? notes : [notes];
    const d = Math.max(0.04, Number(dur) || 0.1) * (this.p.gate ?? 1);
    const syl = this.syllable(d);
    const taken = new Set();
    for (const n of list) {
      const v = this.p.poly ? this.pick(time, taken) : this.voices[0];
      taken.add(v);
      v.play(n, d, time, vel, syl);
    }
  }

  dispose() {
    this.voices.forEach((v) => v.dispose());
    for (const n of [this.vol, this.presence, this.hp, this.drive, this.mix, this.send, this.delay, this.delayLp, this.det, this.noise, this.breathHp, this.breath]) n.dispose();
  }
}

// ---------- el 808 ----------
// Seno grave con un golpe de tono al empezar (el "knock"), saturado para que se oiga en bocinas de
// laptop. Si una nota empieza justo cuando acaba la anterior (legato), no se vuelve a atacar:
// el tono se desliza a la nueva nota (el "slide" del 808).
class Sub808 {
  constructor(outs, p) {
    this.p = p;
    this.vol = new Tone.Volume(p.vol || 0).connect(outs[p.out] || outs.dry);
    this.volume = this.vol.volume;
    this.osc = new Tone.Oscillator({ type: 'sine', frequency: 55 });
    this.det = new Tone.Signal(0, 'cents');
    this.det.connect(this.osc.detune);
    this.detune = this.det;
    this.amp = new Tone.Gain(0);
    this.osc.connect(this.amp);
    this.amp.connect(this.vol);
    this.drive = new Tone.Distortion({ distortion: p.drive ?? 0.6, oversample: '2x' });
    this.lp = new Tone.Filter({ type: 'lowpass', frequency: p.lp ?? 1200, Q: 0.7 });
    this.dirt = new Tone.Gain(p.dirt ?? 0.4);
    this.amp.chain(this.drive, this.lp, this.dirt, this.vol);
    this.osc.start();
    this.until = -1;
    this.last = 0;
  }

  set(o) {
    if (o && 'detune' in o) this.det.value = o.detune;
  }

  triggerAttackRelease(note, dur, time, vel = 0.9) {
    const p = this.p;
    const f0 = hz(Array.isArray(note) ? note[0] : note);
    const t = time;
    const fr = this.osc.frequency;
    const legato = this.last > 0 && t <= this.until + 0.004;
    fr.cancelAndHoldAtTime(t);
    if (legato) {
      fr.setValueAtTime(this.last, t);
      fr.exponentialRampToValueAtTime(f0, t + p.glide);
    } else {
      fr.setValueAtTime(f0 * 2 ** (p.knock / 12), t);
      fr.exponentialRampToValueAtTime(f0, t + 0.04);
    }
    const e = p.env;
    const pts = legato ? [[t + 0.03, vel * e.s]] : [[t + e.a, vel], [t + e.a + e.d, vel * e.s]];
    this.until = envelope(this.amp.gain, t, Number(dur) || 0.2, pts, e.r);
    this.last = f0;
  }

  dispose() {
    for (const n of [this.vol, this.osc, this.det, this.amp, this.drive, this.lp, this.dirt]) n.dispose();
  }
}

// ---------- el "whoosh" (ruido que sube) ----------
// Papel de golpe: triggerAttackRelease(dur, tiempo, vel). El filtro sube de grave a agudo y el
// volumen crece hasta justo antes del final, donde se corta (ahí entra la frase nueva).
class Riser {
  constructor(outs, p) {
    this.p = p;
    this.vol = new Tone.Volume(p.vol || 0).connect(outs[p.out] || outs.bus);
    this.volume = this.vol.volume;
    this.noise = new Tone.Noise('white').start();
    this.bp = new Tone.Filter({ type: 'bandpass', frequency: p.from, Q: p.Q ?? 1.8 });
    this.amp = new Tone.Gain(0);
    this.pan = new Tone.AutoPanner({ frequency: p.panHz ?? 0.5, depth: 0.6 }).start();
    this.noise.chain(this.bp, this.amp, this.pan, this.vol);
    this.detune = { setValueAtTime() {} };
  }

  set() {}

  triggerAttackRelease(a, b, c, d) {
    const [dur, time, vel = 0.8] = typeof a === 'string' ? [b, c, d] : [a, b, c];
    const p = this.p;
    const t = time;
    const len = Math.max(0.3, Number(dur) || 1);
    const f = this.bp.frequency;
    f.cancelAndHoldAtTime(t);
    f.setValueAtTime(p.from, t);
    f.exponentialRampToValueAtTime(p.to, t + len);
    const g = this.amp.gain;
    g.cancelAndHoldAtTime(t);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(vel * 0.12, t + len * 0.45);
    g.linearRampToValueAtTime(vel * 0.4, t + len * 0.8);
    g.linearRampToValueAtTime(vel, t + len * 0.98);
    g.linearRampToValueAtTime(0, t + len + 0.02);
  }

  dispose() {
    for (const n of [this.vol, this.noise, this.bp, this.amp, this.pan]) n.dispose();
  }
}

// ---------- sintetizadores con efectos (supersierras, colchón, marimba) ----------
// Un Tone.PolySynth (o MonoSynth) y su cadena: filtro (con LFO), chorus, eco y salida.
class Rack {
  constructor(outs, p, spb) {
    this.p = p;
    this.vol = new Tone.Volume(p.vol || 0).connect(outs[p.out] || outs.bus);
    this.volume = this.vol.volume;
    const chain = [];
    if (p.filter) {
      this.filter = new Tone.Filter({ rolloff: -12, Q: 0.7, ...p.filter });
      chain.push(this.filter);
      if (p.lfo) this.lfo = new Tone.LFO(p.lfo).connect(this.filter.frequency).start();
    }
    if (p.chorus) {
      this.chorus = new Tone.Chorus(p.chorus).start();
      chain.push(this.chorus);
    }
    chain.push(this.vol);
    this.in = new Tone.Gain(1);
    this.in.chain(...chain);
    if (p.echo) {
      this.send = new Tone.Gain(p.echo);
      this.delay = new Tone.PingPongDelay({ delayTime: spb * (p.echoBeats ?? 0.75), feedback: p.echoFb ?? 0.25, wet: 1 });
      this.delayLp = new Tone.Filter({ type: 'lowpass', frequency: 3500 }).connect(this.vol);
      this.in.connect(this.send);
      this.send.chain(this.delay, this.delayLp);
    }
    // capas: [opciones, semitonos, dB]; la primera es la principal
    this.layers = p.layers.map(([o, semis = 0, db = 0]) => {
      const s = p.mono ? new Tone[p.voice || 'MonoSynth'](o) : new Tone.PolySynth(Tone[p.voice || 'Synth'], o);
      s.volume.value = db;
      s.connect(this.in);
      return { s, semis };
    });
    // desafinar en un tiempo (la melodía de "Neón" cuando fallas): los monofónicos tienen su señal de
    // detune; los polifónicos, de una vez
    this.detune = { setValueAtTime: (v, t) => this.layers.forEach(({ s }) => (s.detune ? s.detune.setValueAtTime(v, t) : s.set({ detune: v }))) };
  }

  set(o) {
    if (o && 'detune' in o) for (const { s } of this.layers) s.set({ detune: o.detune });
  }

  triggerAttackRelease(notes, dur, time, vel = 0.8) {
    const d = Math.max(0.03, Number(dur) || 0.1);
    for (const { s, semis } of this.layers) {
      const ns = semis ? (Array.isArray(notes) ? notes.map((n) => Tone.Frequency(n).transpose(semis).toNote()) : Tone.Frequency(notes).transpose(semis).toNote()) : notes;
      s.triggerAttackRelease(this.p.mono && Array.isArray(ns) ? ns[0] : ns, d, time, vel);
    }
  }

  dispose() {
    for (const { s } of this.layers) s.dispose();
    for (const n of [this.vol, this.filter, this.lfo, this.chorus, this.in, this.send, this.delay, this.delayLp]) n?.dispose();
  }
}

// ---------- presets ----------
const SAW7 = { type: 'fatsawtooth', count: 7, spread: 38 };
export const SYNTHS = {
  // --- reggaetón ---
  // la voz principal: autotune duro, sílabas "woh / yeh / eh / ah / uh", eco en corchea con puntillo
  vozAuto: {
    kind: 'voz',
    vol: -2,
    q: [3.5, 5, 7],
    body: 0.25,
    glide: 0.025,
    scoop: 70,
    env: { a: 0.012, d: 0.12, s: 0.82, r: 0.07 },
    syl: [['u', 'o'], ['i', 'e'], [null, 'e'], ['u', 'o'], [null, 'a'], ['i', 'e'], [null, 'U']],
    long: [[null, 'a'], ['u', 'o']],
    echo: 0.2,
  },
  // el coro: la misma voz una octava abajo (dobla la melodía) y el acorde del acierto. Más oscura ("oh", "uh").
  vozCoro: {
    kind: 'voz',
    poly: 4,
    vol: -3,
    shift: 0.88,
    q: [3.5, 5, 7],
    body: 0.3,
    scoop: 40,
    env: { a: 0.02, d: 0.15, s: 0.75, r: 0.1 },
    syl: [[null, 'o'], [null, 'U'], ['u', 'o'], [null, 'a']],
    echo: 0.12,
    drive: 0.08,
  },
  sub808: { kind: '808', vol: -12, knock: 7, glide: 0.08, drive: 0.8, dirt: 1.2, lp: 1500, env: { a: 0.004, d: 0.45, s: 0.62, r: 0.06 } },
  // colchón de atmósfera: sierras suaves, filtro que respira lento y chorus ancho
  padNube: {
    kind: 'rack',
    vol: -9,
    filter: { type: 'lowpass', frequency: 1100 },
    lfo: { frequency: 0.07, min: 650, max: 1700 },
    chorus: { frequency: 0.35, delayTime: 4.5, depth: 0.7, spread: 180, wet: 0.55 },
    layers: [[{ oscillator: { type: 'fatsawtooth', count: 3, spread: 26 }, envelope: { attack: 0.45, decay: 0.8, sustain: 0.75, release: 1.6 } }], [{ oscillator: { type: 'triangle' }, envelope: { attack: 0.6, decay: 0.8, sustain: 0.7, release: 1.8 } }, 12, -10]],
  },
  // marimba (FM con armónico 4, como las teclas de madera): la contramelodía
  marimba: {
    kind: 'rack',
    vol: 3,
    voice: 'FMSynth',
    filter: { type: 'lowpass', frequency: 5200 },
    echo: 0.14,
    layers: [[{ harmonicity: 4, modulationIndex: 2.2, oscillator: { type: 'sine' }, modulation: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.35 }, modulationEnvelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.05 } }]],
  },
  // --- electrónica (big room) ---
  // lead de supersierra (7 sierras desafinadas) con una capa una octava arriba
  sawLead: {
    kind: 'rack',
    mono: true,
    vol: -10,
    echo: 0.18,
    filter: { type: 'lowpass', frequency: 6500 },
    layers: [
      [{ oscillator: SAW7, filter: { type: 'lowpass', rolloff: -24, Q: 1 }, envelope: { attack: 0.004, decay: 0.2, sustain: 0.7, release: 0.16 }, filterEnvelope: { attack: 0.004, decay: 0.25, sustain: 0.55, release: 0.2, baseFrequency: 900, octaves: 2.8 } }],
      [{ oscillator: { type: 'fatsawtooth', count: 3, spread: 22 }, filter: { type: 'lowpass', rolloff: -12, Q: 0.7 }, envelope: { attack: 0.004, decay: 0.2, sustain: 0.6, release: 0.14 }, filterEnvelope: { attack: 0.004, decay: 0.2, sustain: 0.5, release: 0.2, baseFrequency: 1500, octaves: 2 } }, 12, -9],
    ],
  },
  // acordes de supersierra que "bombean" con el bombo (van por el sidechain)
  sawPad: {
    kind: 'rack',
    out: 'pump',
    vol: -15,
    filter: { type: 'lowpass', frequency: 4200 },
    chorus: { frequency: 0.8, delayTime: 3, depth: 0.4, spread: 180, wet: 0.35 },
    layers: [[{ oscillator: { type: 'fatsawtooth', count: 5, spread: 42 }, envelope: { attack: 0.03, decay: 0.3, sustain: 0.85, release: 0.45 } }]],
  },
  // el pegue del acierto: supersierra corta
  sawStab: {
    kind: 'rack',
    vol: -10,
    filter: { type: 'lowpass', frequency: 3800 },
    echo: 0.15,
    layers: [[{ oscillator: { type: 'fatsawtooth', count: 5, spread: 36 }, envelope: { attack: 0.003, decay: 0.25, sustain: 0.15, release: 0.3 } }]],
  },
  // arpegio de pluck (sierras cortas) que también bombea
  sawPluck: {
    kind: 'rack',
    out: 'pump',
    vol: -1,
    filter: { type: 'lowpass', frequency: 2800 },
    echo: 0.16,
    layers: [[{ oscillator: { type: 'fatsawtooth', count: 3, spread: 18 }, envelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.12 } }]],
  },
  // bajo rodante: sierra con filtro que se cierra rápido, y un seno una octava abajo; bombea
  bassRoll: {
    kind: 'rack',
    mono: true,
    out: 'pump',
    vol: -8,
    layers: [
      [{ oscillator: { type: 'fatsawtooth', count: 2, spread: 12 }, filter: { type: 'lowpass', rolloff: -24, Q: 2 }, envelope: { attack: 0.002, decay: 0.12, sustain: 0.5, release: 0.05 }, filterEnvelope: { attack: 0.002, decay: 0.1, sustain: 0.15, release: 0.05, baseFrequency: 140, octaves: 3.4 } }],
      [{ oscillator: { type: 'sine' }, envelope: { attack: 0.003, decay: 0.1, sustain: 0.7, release: 0.05 } }, -12, -5],
    ],
    voice: 'MonoSynth',
  },
  // los "vocal chops": la voz con autotune, aguda, en sílabas cortas
  vozChop: {
    kind: 'voz',
    poly: 3,
    vol: -10,
    shift: 1.12,
    q: [3.5, 5, 7],
    body: 0.25,
    gate: 0.8,
    env: { a: 0.006, d: 0.08, s: 0.75, r: 0.05 },
    syl: [[null, 'a'], ['i', 'e'], [null, 'a'], ['u', 'o']],
    echo: 0.28,
    echoBeats: 0.75,
    echoFb: 0.35,
  },
  whoosh: { kind: 'riser', vol: -11, from: 300, to: 9000, Q: 1.6 },
};

const KINDS = { voz: Voz, 808: Sub808, riser: Riser, rack: Rack };

// Arma los sintetizadores de la canción sobre las salidas del juego actual.
//   outs = { bus, dry, pump, ... }; song: para el tempo de los ecos
export function buildSynths(synths = {}, outs, song) {
  const spb = 60 / (song?.bpm || 120);
  const I = {};
  for (const [role, name] of Object.entries(synths || {})) {
    const p = SYNTHS[name];
    if (!p) continue;
    I[role] = new KINDS[p.kind](outs, p, spb);
  }
  return I;
}
