// Sintetizadores propios de una canción (el reggaetón, la electrónica y la de 8 bits): voz con
// autotune, 808 que se desliza, supersierras, marimba, colchón, ondas cuadradas de consola y el
// "whoosh" que sube antes de cada frase.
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

// ---------- efectos ligeros ----------
// Hacen lo mismo que Tone.Distortion, Tone.PingPongDelay, Tone.Chorus, Tone.LFO y Tone.AutoPanner
// (mismas curvas, tiempos y mezcla), pero con nodos simples: los de Tone traen señales de control
// (y un "crossfade" para la mezcla) que el navegador calcula en cada bloque aunque no suene nada, y
// con todos juntos la compu ya no alcanzaba y el sonido se cortaba.
const ac = () => Tone.getContext();
// Detener una fuente sin que truene si ya se había detenido (al desarmar entre canciones).
const halt = (src) => {
  try {
    src.onended = null;
    src.stop();
  } catch {}
  src.disconnect();
};
// La mezcla del efecto como la hace Tone (CrossFade, de potencia igual): seco cos, efecto sen.
const dryWet = (wet) => [Math.cos((wet * Math.PI) / 2), Math.sin((wet * Math.PI) / 2)];
const gainNode = (v) => {
  const g = ac().createGain();
  g.gain.value = v;
  return g;
};
const stereoIn = () => {
  const g = new Tone.Gain(1);
  g.input.channelCount = 2;
  g.input.channelCountMode = 'explicit';
  return g;
};

// Saturación (Tone.Distortion): la misma curva de 4096 puntos.
class LightDrive {
  constructor(amount, oversample = 'none', wet = 1) {
    this.input = new Tone.Gain(1);
    this.output = new Tone.Gain(1);
    const sh = ac().createWaveShaper();
    const n = 4096;
    const k = 100 * amount;
    const deg = Math.PI / 180;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.abs(x) < 0.001 ? 0 : ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    sh.curve = curve;
    sh.oversample = oversample;
    const [dry, wg] = dryWet(wet);
    const w = gainNode(wg);
    this.input.connect(sh);
    sh.connect(w);
    w.connect(this.output.input);
    this.nodes = [sh, w];
    if (dry > 1e-6) {
      const d = gainNode(dry);
      this.input.connect(d);
      d.connect(this.output.input);
      this.nodes.push(d);
    }
  }
  dispose() {
    this.nodes.forEach((n) => n.disconnect());
    this.input.dispose();
    this.output.dispose();
  }
}

// Eco ping-pong (Tone.PingPongDelay con wet 1): izquierda, derecha con un retraso más, y la
// realimentación cruzada (la izquierda vuelve a entrar por la derecha y al revés).
class LightPingPong {
  constructor(delayTime, feedback) {
    this.input = stereoIn();
    this.output = new Tone.Gain(1);
    const c = ac();
    const split = c.createChannelSplitter(2);
    const merge = c.createChannelMerger(2);
    const delay = () => {
      const d = c.createDelay(Math.max(1, delayTime));
      d.delayTime.value = delayTime;
      return d;
    };
    const L = delay();
    const pre = delay();
    const R = delay();
    const fL = gainNode(feedback);
    const fR = gainNode(feedback);
    this.input.connect(split);
    split.connect(L, 0);
    split.connect(pre, 1);
    pre.connect(R);
    L.connect(merge, 0, 0);
    R.connect(merge, 0, 1);
    L.connect(fL);
    fL.connect(R);
    R.connect(fR);
    fR.connect(L);
    merge.connect(this.output.input);
    this.nodes = [split, merge, L, pre, R, fL, fR];
  }
  dispose() {
    this.nodes.forEach((n) => n.disconnect());
    this.input.dispose();
    this.output.dispose();
  }
}

// Un LFO senoidal (Tone.LFO): de min a max, empezando a la mitad y subiendo; phase en grados (como
// Tone: la onda se corre hacia atrás). Mueve un parámetro de Tone (Param) o uno simple (AudioParam).
class LightLFO {
  constructor({ frequency = 1, min = 0, max = 1, phase = 0 }, param) {
    this.osc = ac().createOscillator();
    if (phase % 360 === 0) this.osc.type = 'sine';
    else this.osc.setPeriodicWave(phasedWave('sine', phase));
    this.osc.frequency.value = frequency;
    this.g = gainNode((max - min) / 2);
    this.osc.connect(this.g);
    if (param.input) {
      param.value = (min + max) / 2;
      this.g.connect(param.input);
    } else {
      param.value = (min + max) / 2;
      this.g.connect(param);
    }
    this.osc.start();
  }
  dispose() {
    halt(this.osc);
    this.g.disconnect();
  }
}

// Chorus (Tone.Chorus, sin realimentación): dos retrasos cortos que ondulan, uno por canal.
class LightChorus {
  constructor(o) {
    const c0 = { frequency: 1.5, delayTime: 3.5, depth: 0.7, spread: 180, wet: 0.5, ...o };
    this.input = stereoIn();
    this.output = new Tone.Gain(1);
    const c = ac();
    const dt = c0.delayTime / 1000;
    const dev = dt * c0.depth;
    const range = { frequency: c0.frequency, min: Math.max(dt - dev, 0), max: dt + dev };
    const split = c.createChannelSplitter(2);
    const merge = c.createChannelMerger(2);
    const dL = c.createDelay(1);
    const dR = c.createDelay(1);
    this.lfos = [new LightLFO({ ...range, phase: 90 - c0.spread / 2 }, dL.delayTime), new LightLFO({ ...range, phase: c0.spread / 2 + 90 }, dR.delayTime)];
    const [dry, wet] = dryWet(c0.wet);
    const d = gainNode(dry);
    const w = gainNode(wet);
    this.input.connect(split);
    split.connect(dL, 0);
    split.connect(dR, 1);
    dL.connect(merge, 0, 0);
    dR.connect(merge, 0, 1);
    merge.connect(w);
    this.input.connect(d);
    w.connect(this.output.input);
    d.connect(this.output.input);
    this.nodes = [split, merge, dL, dR, d, w];
  }
  dispose() {
    this.lfos.forEach((l) => l.dispose());
    this.nodes.forEach((n) => n.disconnect());
    this.input.dispose();
    this.output.dispose();
  }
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

// Una voz: sierra -> ganancia de la nota -> formantes.
// Pesa poco: nodos sencillos (BiquadFilter no trae señales de control que se calculen en cada muestra,
// como Tone.Filter), la sierra solo corre mientras canta (una por frase: si la nota siguiente llega
// antes de que se apague, sigue la misma), y la nota abre y cierra ANTES de los filtros, así que con
// la voz callada los filtros no trabajan. Suena igual que sierra -> formantes -> ganancia: el orden
// solo cambia el eco de los filtros al soltar la nota, que dura un par de milisegundos.
class VozCore {
  constructor(dest, p, breath) {
    this.p = p;
    this.osc = null;
    this.stopAt = -1;
    this.det = 0;
    this.amp = new Tone.Gain(0);
    if (breath) breath.connect(this.amp);
    const sh = p.shift || 1;
    this.F = p.q.map((Q, i) => {
      const f = new Tone.BiquadFilter({ type: 'bandpass', frequency: VOWELS.o[0][i] * sh, Q });
      const g = new Tone.Gain(VOWELS.o[1][i]);
      this.amp.chain(f, g, dest);
      return { f, g };
    });
    this.body = new Tone.BiquadFilter({ type: 'lowpass', frequency: 900 * sh, Q: 0.707 });
    this.bodyG = new Tone.Gain(p.body);
    this.amp.chain(this.body, this.bodyG, dest);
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

  // La sierra de esta frase: la que sigue sonando en t, o una nueva que arranca en t.
  source(t) {
    if (this.osc && t < this.stopAt) return this.osc;
    const o = ac().createOscillator();
    o.type = this.p.wave || 'sawtooth';
    o.detune.value = this.det;
    o.connect(this.amp.input);
    o.start(t);
    o.onended = () => {
      o.disconnect();
      if (this.osc === o) this.osc = null;
    };
    this.osc = o;
    return o;
  }

  setDetune(v, t) {
    this.det = v;
    if (!this.osc) return;
    if (t == null) {
      this.osc.detune.cancelScheduledValues(0);
      this.osc.detune.value = v;
    } else this.osc.detune.setValueAtTime(v, t);
  }

  play(note, dur, t, vel, [cons, vowel]) {
    const p = this.p;
    const f0 = hz(note);
    const osc = this.source(t);
    const fr = osc.frequency;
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
    this.stopAt = this.until + e.r + 0.05;
    osc.stop(this.stopAt);
    this.last = f0;
    this.vowel = vowel;
  }

  dispose() {
    if (this.osc) halt(this.osc);
    for (const n of [this.amp, this.body, this.bodyG, ...this.F.flatMap(({ f, g }) => [f, g])]) n.dispose();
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
    this.presence = new Tone.BiquadFilter({ type: 'peaking', frequency: 2800, Q: 0.8, gain: p.presence ?? 4 }).connect(this.vol);
    this.hp = new Tone.BiquadFilter({ type: 'highpass', frequency: p.hp || 160, Q: 0.7 }).connect(this.presence);
    // un poco de saturación: el zumbido "robótico" de la voz procesada
    this.drive = new LightDrive(p.drive ?? 0.12, '2x', 0.6);
    this.drive.output.connect(this.hp);
    this.mix = new Tone.Gain(1).connect(this.drive.input);
    // eco en corchea con puntillo (el de las voces de reggaetón), oscurecido
    this.send = new Tone.Gain(p.echo ?? 0.2);
    this.delay = new LightPingPong(spb * (p.echoBeats ?? 0.75), p.echoFb ?? 0.3);
    this.delayLp = new Tone.BiquadFilter({ type: 'lowpass', frequency: 3800, Q: 1 }).connect(this.vol);
    this.hp.connect(this.send);
    this.send.connect(this.delay.input);
    this.delay.output.connect(this.delayLp);
    // aire: un poco de ruido agudo que también pasa por los formantes
    this.noise = new Tone.Noise('pink').start();
    this.breathHp = new Tone.BiquadFilter({ type: 'highpass', frequency: 1800, Q: 1 });
    this.breath = new Tone.Gain(p.breath ?? 0.03);
    this.noise.chain(this.breathHp, this.breath);
    this.voices = Array.from({ length: p.poly || 1 }, () => new VozCore(this.mix, p, this.breath));
    // desafinar (cents) todas las voces a la vez: en un tiempo, o ya
    this.detune = { setValueAtTime: (v, t) => this.voices.forEach((vc) => vc.setDetune(v, t)) };
    this.k = 0;
  }

  set(o) {
    if (o && 'detune' in o) this.voices.forEach((vc) => vc.setDetune(o.detune));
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
    for (const n of [this.vol, this.presence, this.hp, this.drive, this.mix, this.send, this.delay, this.delayLp, this.noise, this.breathHp, this.breath]) n.dispose();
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
    // el seno solo corre mientras suena (como la voz: uno por frase)
    this.osc = null;
    this.stopAt = -1;
    this.det = 0;
    this.detune = { setValueAtTime: (v, t) => this.setDetune(v, t) };
    this.amp = new Tone.Gain(0);
    this.amp.connect(this.vol);
    this.drive = new LightDrive(p.drive ?? 0.6, '2x');
    this.lp = new Tone.BiquadFilter({ type: 'lowpass', frequency: p.lp ?? 1200, Q: 0.7 });
    this.dirt = new Tone.Gain(p.dirt ?? 0.4);
    this.amp.connect(this.drive.input);
    this.drive.output.chain(this.lp, this.dirt, this.vol);
    this.until = -1;
    this.last = 0;
  }

  source(t) {
    if (this.osc && t < this.stopAt) return this.osc;
    const o = ac().createOscillator();
    o.type = 'sine';
    o.detune.value = this.det;
    o.connect(this.amp.input);
    o.start(t);
    o.onended = () => {
      o.disconnect();
      if (this.osc === o) this.osc = null;
    };
    this.osc = o;
    return o;
  }

  setDetune(v, t) {
    this.det = v;
    if (!this.osc) return;
    if (t == null) {
      this.osc.detune.cancelScheduledValues(0);
      this.osc.detune.value = v;
    } else this.osc.detune.setValueAtTime(v, t);
  }

  set(o) {
    if (o && 'detune' in o) this.setDetune(o.detune);
  }

  triggerAttackRelease(note, dur, time, vel = 0.9) {
    const p = this.p;
    const f0 = hz(Array.isArray(note) ? note[0] : note);
    const t = time;
    const osc = this.source(t);
    const fr = osc.frequency;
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
    this.stopAt = this.until + e.r + 0.05;
    osc.stop(this.stopAt);
    this.last = f0;
  }

  dispose() {
    if (this.osc) halt(this.osc);
    for (const n of [this.vol, this.amp, this.drive, this.lp, this.dirt]) n.dispose();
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
    // ruido -> volumen -> filtro que sube -> paneo que va y viene (Tone.AutoPanner: LFO de -0.6 a 0.6)
    // El ruido solo corre durante el barrido.
    this.amp = new Tone.Gain(0);
    this.bp = new Tone.BiquadFilter({ type: 'bandpass', frequency: p.from, Q: p.Q ?? 1.8 });
    this.pan = ac().createStereoPanner();
    this.pan.channelCount = 1;
    this.pan.channelCountMode = 'explicit';
    this.panLfo = new LightLFO({ frequency: p.panHz ?? 0.5, min: -0.6, max: 0.6 }, this.pan.pan);
    this.amp.connect(this.bp);
    this.bp.connect(this.pan);
    Tone.connect(this.pan, this.vol);
    this.detune = { setValueAtTime() {} };
  }

  set() {}

  triggerAttackRelease(a, b, c, d) {
    const [dur, time, vel = 0.8] = typeof a === 'string' ? [b, c, d] : [a, b, c];
    const p = this.p;
    const t = time;
    const len = Math.max(0.3, Number(dur) || 1);
    const src = ac().createBufferSource();
    src.buffer = whiteNoise();
    src.loop = true;
    src.connect(this.amp.input);
    src.start(t, Math.random() * 1.9);
    src.stop(t + len + 0.05);
    src.onended = () => src.disconnect();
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
    this.panLfo.dispose();
    this.pan.disconnect();
    for (const n of [this.vol, this.bp, this.amp]) n.dispose();
  }
}

// Ruido blanco (como el de Tone.Noise), 2 s que se repiten; uno para todos.
let WHITE = null;
function whiteNoise() {
  if (WHITE && WHITE.ctx === ac()) return WHITE.buf;
  const c = ac();
  const buf = c.createBuffer(1, Math.round(c.sampleRate * 2), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  WHITE = { ctx: c, buf };
  return buf;
}

// ---------- supersierras ligeras ----------
// Suenan como Tone.Synth / Tone.MonoSynth con oscilador "fat" (FatOscillator: varias sierras
// desafinadas de -spread/2 a +spread/2, cada una con la fase corrida y a -6 - 1.1·count dB), y sus
// envolventes hacen exactamente lo mismo que Tone.Envelope (mismas rampas, sobre la ganancia). Pero
// pesan mucho menos: Tone.Oscillator trae señales de afinación que el navegador calcula en cada
// muestra y por cada sierra; aquí los osciladores son nodos simples con la nota fija.

// Las formas de onda con la fase corrida, como las arma Tone.Oscillator (2048 armónicos).
const WAVES = new Map();
function phasedWave(type, deg) {
  const key = `${type}:${deg}`;
  if (WAVES.has(key)) return WAVES.get(key);
  const n = 2048;
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  const ph = (deg * Math.PI) / 180;
  for (let r = 1; r < n; r++) {
    const s = 2 / (r * Math.PI);
    let a = 0;
    if (type === 'sine') a = r <= 1 ? 1 : 0;
    else if (type === 'square') a = r & 1 ? 2 * s : 0;
    else if (type === 'sawtooth') a = s * (r & 1 ? 1 : -1);
    else if (type === 'triangle') a = r & 1 ? s * s * 2 * (((r - 1) >> 1) & 1 ? -1 : 1) : 0;
    re[r] = -a * Math.sin(ph * r);
    im[r] = a * Math.cos(ph * r);
  }
  const w = Tone.getContext().createPeriodicWave(re, im);
  WAVES.set(key, w);
  return w;
}

// El oscilador del preset: { type: 'fatsawtooth', count, spread } o { type: 'sine' | 'triangle' | ... }.
function oscSpec(osc = {}, fallback) {
  const t = osc.type || fallback;
  const fat = /^fat/.test(t);
  const n = fat ? osc.count ?? 3 : 1;
  const spread = fat ? osc.spread ?? 20 : 0;
  return {
    type: fat ? t.slice(3) : t,
    n,
    offs: Array.from({ length: n }, (_, i) => (n > 1 ? -spread / 2 + (spread / (n - 1)) * i : 0)),
    level: fat ? Tone.dbToGain(-6 - 1.1 * n) : 1,
  };
}

function makeOscs(spec, freq, det, dest) {
  const ctx = Tone.getContext();
  return spec.offs.map((off, i) => {
    const o = ctx.createOscillator();
    const deg = (i / spec.n) * 360;
    if (deg === 0) o.type = spec.type;
    else o.setPeriodicWave(phasedWave(spec.type, deg));
    o.frequency.value = freq;
    o.detune.value = off + det;
    o.connect(dest);
    return o;
  });
}

// Lo mismo que Tone.Envelope.triggerAttack / triggerRelease (curvas lineal, exponencial, exponencial).
function envAttack(g, t, vel, e) {
  let a = e.attack;
  const cur = g.getValueAtTime(t);
  if (cur > 0) a = (1 - cur) / (1 / a);
  if (a < Tone.getContext().sampleTime) {
    g.cancelScheduledValues(t);
    g.setValueAtTime(vel, t);
  } else g.linearRampTo(vel, a, t);
  if (e.decay && e.sustain < 1) g.exponentialApproachValueAtTime(vel * e.sustain, t + a, e.decay);
}
function envRelease(g, t, e) {
  if (g.getValueAtTime(t) > 0) {
    if (e.release < Tone.getContext().sampleTime) g.setValueAtTime(0, t);
    else g.targetRampTo(0, e.release, t);
  }
}

// Polifónico (como Tone.PolySynth(Tone.Synth)): cada nota arma sus sierras y se borran al terminar.
class LightPoly {
  constructor(o, out) {
    this.spec = oscSpec(o.oscillator, 'triangle');
    this.env = { attack: 0.005, decay: 0.1, sustain: 0.3, release: 1, ...o.envelope };
    this.out = out;
    this.det = 0;
    this.live = new Set();
  }

  play(note, dur, t, vel) {
    const e = this.env;
    const amp = new Tone.Gain(0).connect(this.out);
    const lvl = ac().createGain();
    lvl.gain.value = this.spec.level;
    lvl.connect(amp.input);
    const oscs = makeOscs(this.spec, hz(note), this.det, lvl);
    envAttack(amp.gain, t, vel, e);
    envRelease(amp.gain, t + dur, e);
    let end = t + dur + e.release;
    if (e.sustain === 0) end = Math.min(end, t + e.attack + e.decay);
    const voice = { oscs, amp };
    this.live.add(voice);
    oscs.forEach((o) => {
      o.start(t);
      o.stop(end);
    });
    oscs[0].onended = () => {
      this.live.delete(voice);
      oscs.forEach((o) => o.disconnect());
      lvl.disconnect();
      amp.dispose();
    };
  }

  setDetune(v) {
    this.det = v;
    for (const { oscs } of this.live) oscs.forEach((o, i) => (o.detune.value = this.spec.offs[i] + v));
  }

  dispose() {
    for (const { oscs, amp } of this.live) {
      oscs.forEach(halt);
      amp.dispose();
    }
    this.live.clear();
  }
}

// Monofónico (como Tone.MonoSynth): sierras que siempre corren, la ganancia de la nota, y el filtro
// con su envolvente de frecuencia (la misma de MonoSynth). La ganancia va antes del filtro: callado,
// el filtro no trabaja.
class LightMono {
  constructor(o, out) {
    this.spec = oscSpec(o.oscillator, 'sawtooth');
    this.env = { attack: 0.005, decay: 0.1, sustain: 0.9, release: 1, ...o.envelope };
    this.amp = new Tone.Gain(0);
    this.lvl = ac().createGain();
    this.lvl.gain.value = this.spec.level;
    this.lvl.connect(this.amp.input);
    this.filter = new Tone.Filter({ Q: 1, type: 'lowpass', rolloff: -12, ...o.filter });
    this.fenv = new Tone.FrequencyEnvelope({ attack: 0.6, baseFrequency: 200, decay: 0.2, exponent: 2, octaves: 3, release: 2, sustain: 0.5, ...o.filterEnvelope });
    this.fenv.connect(this.filter.frequency);
    this.amp.chain(this.filter, out);
    // las sierras solo corren mientras suena (una tanda por frase, como Tone.MonoSynth)
    this.oscs = null;
    this.stopAt = -1;
    this.det = 0;
  }

  source(t) {
    if (this.oscs && t < this.stopAt) return this.oscs;
    const oscs = makeOscs(this.spec, 440, this.det, this.lvl);
    oscs.forEach((x) => x.start(t));
    oscs[0].onended = () => {
      oscs.forEach((x) => x.disconnect());
      if (this.oscs === oscs) this.oscs = null;
    };
    this.oscs = oscs;
    return oscs;
  }

  play(note, dur, t, vel) {
    const e = this.env;
    const f = hz(note);
    const oscs = this.source(t);
    oscs.forEach((x) => x.frequency.setValueAtTime(f, t));
    envAttack(this.amp.gain, t, vel, e);
    this.fenv.triggerAttack(t);
    envRelease(this.amp.gain, t + dur, e);
    this.fenv.triggerRelease(t + dur);
    let end = t + dur + e.release;
    if (e.sustain === 0) end = Math.min(end, t + e.attack + e.decay);
    this.stopAt = end + 0.05;
    oscs.forEach((x) => x.stop(this.stopAt));
  }

  setDetune(v, t) {
    this.det = v;
    if (!this.oscs) return;
    this.oscs.forEach((x, i) => {
      if (t == null) {
        x.detune.cancelScheduledValues(0);
        x.detune.value = this.spec.offs[i] + v;
      } else x.detune.setValueAtTime(this.spec.offs[i] + v, t);
    });
  }

  dispose() {
    if (this.oscs) this.oscs.forEach(halt);
    this.lvl.disconnect();
    for (const n of [this.amp, this.filter, this.fenv]) n.dispose();
  }
}

// ---------- sintetizadores con efectos (supersierras, colchón, marimba) ----------
// Las supersierras ligeras (o un Tone.PolySynth de FMSynth, la marimba) y su cadena: filtro (con
// LFO), chorus, eco y salida.
class Rack {
  constructor(outs, p, spb) {
    this.p = p;
    this.vol = new Tone.Volume(p.vol || 0).connect(outs[p.out] || outs.bus);
    this.volume = this.vol.volume;
    this.in = new Tone.Gain(1);
    let tail = this.in;
    if (p.filter) {
      this.filter = new Tone.BiquadFilter({ Q: 0.7, ...p.filter });
      tail.connect(this.filter);
      tail = this.filter;
      if (p.lfo) this.lfo = new LightLFO(p.lfo, this.filter.frequency);
    }
    if (p.chorus) {
      this.chorus = new LightChorus(p.chorus);
      tail.connect(this.chorus.input);
      tail = this.chorus.output;
    }
    tail.connect(this.vol);
    if (p.echo) {
      this.send = new Tone.Gain(p.echo);
      this.delay = new LightPingPong(spb * (p.echoBeats ?? 0.75), p.echoFb ?? 0.25);
      this.delayLp = new Tone.BiquadFilter({ type: 'lowpass', frequency: 3500, Q: 1 }).connect(this.vol);
      this.in.connect(this.send);
      this.send.connect(this.delay.input);
      this.delay.output.connect(this.delayLp);
    }
    // capas: [opciones, semitonos, dB]; la primera es la principal
    const fm = p.voice === 'FMSynth';
    this.layers = p.layers.map(([o, semis = 0, db = 0]) => {
      const out = new Tone.Gain(Tone.dbToGain(db)).connect(this.in);
      if (fm) {
        const s = new Tone.PolySynth(Tone.FMSynth, o).connect(out);
        return { s, out, semis, play: (n, d, t, v) => s.triggerAttackRelease(n, d, t, v), setDetune: (v) => s.set({ detune: v }), dispose: () => s.dispose() };
      }
      const l = p.mono ? new LightMono(o, out) : new LightPoly(o, out);
      return { l, out, semis, play: (n, d, t, v) => l.play(n, d, t, v), setDetune: (v, t) => l.setDetune(v, t), dispose: () => l.dispose() };
    });
    // desafinar en un tiempo (la melodía de "Neón" cuando fallas): los monofónicos en ese tiempo;
    // los polifónicos, de una vez (como hacía Tone.PolySynth)
    this.detune = { setValueAtTime: (v, t) => this.layers.forEach((L) => L.setDetune(v, p.mono ? t : undefined)) };
  }

  set(o) {
    if (o && 'detune' in o) for (const L of this.layers) L.setDetune(o.detune);
  }

  triggerAttackRelease(notes, dur, time, vel = 0.8) {
    const d = Math.max(0.03, Number(dur) || 0.1);
    for (const L of this.layers) {
      const ns = L.semis ? (Array.isArray(notes) ? notes.map((n) => Tone.Frequency(n).transpose(L.semis).toNote()) : Tone.Frequency(notes).transpose(L.semis).toNote()) : notes;
      if (this.p.mono || L.s) L.play(this.p.mono && Array.isArray(ns) ? ns[0] : ns, d, time, vel);
      else for (const n of Array.isArray(ns) ? ns : [ns]) L.play(n, d, time, vel);
    }
  }

  dispose() {
    for (const L of this.layers) {
      L.dispose();
      L.out.dispose();
    }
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
  // --- electrónica de 8 bits (la canción sorpresa, "Código magenta") ---
  // Ondas cuadradas y triangulares sin desafinar, como los canales de sonido de una consola vieja.
  // Una cuadrada suena unos 9 dB más fuerte que una supersierra con el mismo volumen: por eso los
  // volúmenes van más abajo que los de Neón.
  // el lead: cuadrada con una capa una octava arriba, quedita; pasa por el vibrato (tiembla al fallar)
  chipLead: {
    kind: 'rack',
    mono: true,
    out: 'vib',
    vol: -20,
    echo: 0.16,
    filter: { type: 'lowpass', frequency: 7000 },
    layers: [
      [{ oscillator: { type: 'square' }, filter: { type: 'lowpass', rolloff: -12, Q: 0.6 }, envelope: { attack: 0.003, decay: 0.15, sustain: 0.75, release: 0.07 }, filterEnvelope: { attack: 0.003, decay: 0.2, sustain: 0.7, release: 0.1, baseFrequency: 2400, octaves: 1.5 } }],
      [{ oscillator: { type: 'square' }, filter: { type: 'lowpass', rolloff: -12, Q: 0.5 }, envelope: { attack: 0.003, decay: 0.1, sustain: 0.5, release: 0.06 }, filterEnvelope: { attack: 0.003, decay: 0.15, sustain: 0.5, release: 0.1, baseFrequency: 3000, octaves: 1 } }, 12, -15],
    ],
  },
  // colchón de cuadradas que bombea con el bombo
  chipPad: {
    kind: 'rack',
    out: 'pump',
    vol: -19.5,
    filter: { type: 'lowpass', frequency: 2200 },
    chorus: { frequency: 0.6, delayTime: 3, depth: 0.35, spread: 180, wet: 0.3 },
    layers: [[{ oscillator: { type: 'fatsquare', count: 3, spread: 16 }, envelope: { attack: 0.04, decay: 0.4, sustain: 0.7, release: 0.5 } }]],
  },
  // el pegue del acierto (y los del verso): acorde de cuadradas, corto
  chipStab: {
    kind: 'rack',
    vol: -14,
    filter: { type: 'lowpass', frequency: 4200 },
    echo: 0.14,
    layers: [[{ oscillator: { type: 'fatsquare', count: 2, spread: 12 }, envelope: { attack: 0.003, decay: 0.22, sustain: 0.12, release: 0.25 } }]],
  },
  // el arpegio de consola: cuadradas muy cortas, con eco; bombea
  chipArp: {
    kind: 'rack',
    out: 'pump',
    vol: -12.5,
    filter: { type: 'lowpass', frequency: 3600 },
    echo: 0.18,
    layers: [[{ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.11, sustain: 0, release: 0.08 } }]],
  },
  // el bajo: triangular (el canal grave de las consolas) con una cuadrada filtrada que le da el golpe
  chipBass: {
    kind: 'rack',
    mono: true,
    vol: -15,
    layers: [
      [{ oscillator: { type: 'triangle' }, filter: { type: 'lowpass', rolloff: -12, Q: 0.5 }, envelope: { attack: 0.002, decay: 0.2, sustain: 0.8, release: 0.04 }, filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 1, release: 0.05, baseFrequency: 1500, octaves: 0.5 } }],
      [{ oscillator: { type: 'square' }, filter: { type: 'lowpass', rolloff: -24, Q: 1.6 }, envelope: { attack: 0.002, decay: 0.12, sustain: 0.35, release: 0.04 }, filterEnvelope: { attack: 0.002, decay: 0.14, sustain: 0.15, release: 0.05, baseFrequency: 180, octaves: 3 } }, 0, -7],
    ],
  },
  // campanitas que doblan la melodía con racha: triangular que se apaga sola y un seno una octava arriba
  chipBell: {
    kind: 'rack',
    vol: -9,
    echo: 0.2,
    filter: { type: 'lowpass', frequency: 9000 },
    layers: [
      [{ oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.45, sustain: 0, release: 0.3 } }],
      [{ oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.15 } }, 12, -12],
    ],
  },
  // el "láser" del remate: cuadradas cortísimas que caen
  chipBlip: {
    kind: 'rack',
    vol: -17,
    echo: 0.25,
    layers: [[{ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.05 } }]],
  },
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
