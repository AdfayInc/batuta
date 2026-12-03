// Convierte lo que ve la cámara en la posición de la batuta y en una dirección elegida.
// La batuta sigue la punta del dedo índice (detector de manos). Si no se ve la mano,
// se estima a partir del cuerpo (detector de pose).
// Todo aquí es lógica pura (sin DOM) para poder probarlo.

export const LM = { NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_WRIST: 15, R_WRIST: 16, L_INDEX: 19, R_INDEX: 20 };
export const HAND = { WRIST: 0, INDEX_MCP: 5, INDEX_TIP: 8 };

// Descanso por omisión de la mano derecha (la izquierda es su espejo), en anchos de hombro
// desde el punto medio entre los hombros. x positivo = hacia la derecha de la pantalla
// (vista de espejo), y positivo = hacia abajo. La prueba de la batuta lo calibra.
export const DEFAULT_NEUTRAL = { x: 0.4, y: 0.7 };

export const DEAD = 0.35; // radio del centro muerto del cursor (en [-1, 1])
const BASE_REACH = 0.5; // cuánto hay que mover el dedo desde el descanso, en anchos de hombro
const MIN_REACH = 0.15;
const EDGE = 0.03; // margen del borde de la imagen
const MATCH = 0.7; // distancia máxima entre la muñeca de la mano detectada y la del cuerpo

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const vis = (p) => (p && p.visibility != null ? p.visibility : 1);

// Marco del cuerpo: origen entre los hombros, unidad = ancho de hombros, en espejo.
// Las coordenadas x se escalan por el aspecto para que ambos ejes midan igual.
export function bodyFrame(lm, aspect = 4 / 3) {
  if (!lm) return null;
  const ls = lm[LM.L_SHOULDER];
  const rs = lm[LM.R_SHOULDER];
  if (!ls || !rs || Math.min(vis(ls), vis(rs)) < 0.5) return null;
  const mx = (p) => (1 - p.x) * aspect;
  const ox = (mx(ls) + mx(rs)) / 2;
  const oy = (ls.y + rs.y) / 2;
  const sw = Math.hypot(mx(ls) - mx(rs), ls.y - rs.y);
  if (sw < 0.03) return null;
  return { ox, oy, sw, aspect };
}

export function toBody(f, p) {
  return { x: ((1 - p.x) * f.aspect - f.ox) / f.sw, y: (p.y - f.oy) / f.sw };
}

export function toImage(f, b) {
  return { x: 1 - (f.ox + b.x * f.sw) / f.aspect, y: f.oy + b.y * f.sw };
}

// Lee ambas manos. hands = landmarks del detector de manos (21 puntos cada una), sin espejo.
// Cada mano detectada se asigna al lado cuya muñeca (según la pose) está más cerca.
export function readHands(lm, hands, aspect = 4 / 3) {
  const f = bodyFrame(lm, aspect);
  if (!f) return null;
  const wrists = { right: lm[LM.R_WRIST], left: lm[LM.L_WRIST] };
  const assigned = { right: null, left: null };
  const best = { right: Infinity, left: Infinity };
  for (const h of hands || []) {
    const hw = h[HAND.WRIST];
    const d = {};
    for (const side of ['right', 'left']) {
      const w = wrists[side];
      d[side] = w ? Math.hypot((hw.x - w.x) * aspect, hw.y - w.y) / f.sw : Infinity;
    }
    const side = d.right <= d.left ? 'right' : 'left';
    if (d[side] < MATCH && d[side] < best[side]) {
      best[side] = d[side];
      assigned[side] = h;
    }
  }
  const read = (side) => {
    const h = assigned[side];
    const wrist = wrists[side];
    let p;
    let src;
    if (h) {
      p = h[HAND.INDEX_TIP];
      src = 'finger';
    } else {
      const idx = lm[side === 'right' ? LM.R_INDEX : LM.L_INDEX];
      if (idx && vis(idx) >= 0.5) {
        p = idx;
        src = 'pose';
      } else {
        p = wrist;
        src = 'wrist';
      }
    }
    const b = toBody(f, p);
    return { x: b.x, y: b.y, src, vis: src === 'finger' ? 1 : vis(p), wrist: toBody(f, wrist), hand: h };
  };
  return { frame: f, right: read('right'), left: read('left') };
}

// Si el detector de manos pierde el dedo un momento, estima la punta con la muñeca
// más el último vector muñeca→dedo, para que la batuta no salte hacia abajo.
export class PointerTracker {
  constructor(holdMs = 1500) {
    this.holdMs = holdMs;
    this.delta = { right: null, left: null };
    this.at = { right: -Infinity, left: -Infinity };
  }
  point(side, sideName, tMs) {
    if (side.src === 'finger') {
      this.delta[sideName] = { x: side.x - side.wrist.x, y: side.y - side.wrist.y };
      this.at[sideName] = tMs;
      return { x: side.x, y: side.y, src: 'finger' };
    }
    const d = this.delta[sideName];
    if (d && tMs - this.at[sideName] < this.holdMs) {
      return { x: side.wrist.x + d.x, y: side.wrist.y + d.y, src: 'estimate' };
    }
    return { x: side.x, y: side.y, src: side.src };
  }
}

export function neutralFor(side, n = DEFAULT_NEUTRAL) {
  return side === 'right' ? { x: n.x, y: n.y } : { x: -n.x, y: n.y };
}

// Qué mano dirige. En automático gana la mano que se ve y está más arriba;
// la que descansa abajo o fuera de la imagen no cuenta. Con histéresis.
export function pickHand(read, mode = 'auto', prev = null) {
  if (mode === 'right' || mode === 'left') return mode;
  const score = (h) => -h.y + (h.src === 'finger' ? 0.5 : 0) + (h.vis < 0.3 ? -2 : 0);
  const sR = score(read.right);
  const sL = score(read.left);
  if (!prev) return sR >= sL ? 'right' : 'left';
  if (prev === 'right' && sL > sR + 0.6) return 'left';
  if (prev === 'left' && sR > sL + 0.6) return 'right';
  return prev;
}

// Espacio libre (en anchos de hombro) entre el descanso y cada borde de la imagen.
export function roomFrom(f, n) {
  const nx = f.ox + n.x * f.sw;
  const ny = f.oy + n.y * f.sw;
  return {
    right: (f.aspect * (1 - EDGE) - nx) / f.sw,
    left: (nx - f.aspect * EDGE) / f.sw,
    down: (1 - EDGE - ny) / f.sw,
    up: (ny - EDGE) / f.sw,
  };
}

// Cuánto hay que mover el dedo en cada dirección: medio ancho de hombros,
// o menos si la cámara no deja espacio hacia ese lado.
export function reachFor(room, sensitivity = 1) {
  const t = (r) => clamp(0.6 * r, MIN_REACH, BASE_REACH) / sensitivity;
  return { up: t(room.up), down: t(room.down), left: t(room.left), right: t(room.right) };
}

// Cursor en [0,1]x[0,1]: en el descanso queda al centro y al recorrer "reach"
// llega justo al borde del centro muerto.
export function cursorFrom(p, n, reach) {
  const dx = p.x - n.x;
  const dy = p.y - n.y;
  const ux = dx >= 0 ? dx / reach.right : dx / reach.left;
  const uy = dy >= 0 ? dy / reach.down : dy / reach.up;
  return { x: clamp(0.5 + (ux * DEAD) / 2, 0, 1), y: clamp(0.5 + (uy * DEAD) / 2, 0, 1) };
}

// Dirección según la posición del cursor. Centro = ninguna.
// prev añade histéresis cerca de las diagonales.
export function zoneAt(x, y, dead = DEAD, prev = null) {
  const dx = (x - 0.5) * 2;
  const dy = (y - 0.5) * 2;
  if (Math.hypot(dx, dy) < dead) return null;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const horiz = dx > 0 ? 'right' : 'left';
  const vert = dy > 0 ? 'down' : 'up';
  if (prev === horiz && ax * 1.2 > ay) return horiz;
  if (prev === vert && ay * 1.2 > ax) return vert;
  return ax > ay ? horiz : vert;
}

// Filtro "One Euro": suaviza el temblor cuando la mano está quieta sin añadir retraso al moverla.
export class OneEuro {
  constructor({ minCutoff = 1.4, beta = 0.6, dCutoff = 1.0 } = {}) {
    Object.assign(this, { minCutoff, beta, dCutoff });
    this.x = null;
    this.dx = 0;
    this.t = null;
  }
  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }
  filter(value, tMs) {
    if (this.x === null) {
      this.x = value;
      this.t = tMs;
      return value;
    }
    const dt = Math.max(1e-3, (tMs - this.t) / 1000);
    this.t = tMs;
    const rawDx = (value - this.x) / dt;
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuro.alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
  reset() {
    this.x = null;
    this.dx = 0;
    this.t = null;
  }
}

// Para elegir una dirección hay que mantenerse en ella un momento (dwellMs).
// Volver al centro NO borra la elección: cuenta la última dirección elegida.
export class DwellSelector {
  constructor(dwellMs = 150) {
    this.dwellMs = dwellMs;
    this.reset();
  }
  reset() {
    this.selected = null;
    this.candidate = null;
    this.since = 0;
    this.progress = 0;
  }
  set(zone) {
    this.selected = zone;
    this.candidate = zone;
    this.progress = 0;
  }
  update(zone, tMs) {
    if (zone !== this.candidate) {
      this.candidate = zone;
      this.since = tMs;
    }
    if (zone && zone !== this.selected && tMs - this.since >= this.dwellMs) this.selected = zone;
    this.progress = zone && zone !== this.selected ? Math.min(1, (tMs - this.since) / this.dwellMs) : 0;
    return this.selected;
  }
}

// Detecta cuándo la mano está quieta (para calibrar el descanso).
// Devuelve { progress: 0..1, mean } cuando lleva holdMs sin moverse más de tol.
export class StillDetector {
  constructor(holdMs = 900, tol = 0.1) {
    this.holdMs = holdMs;
    this.tol = tol;
    this.samples = [];
  }
  reset() {
    this.samples = [];
  }
  add(p, tMs) {
    this.samples.push({ x: p.x, y: p.y, t: tMs });
    while (this.samples.length && tMs - this.samples[0].t > this.holdMs) this.samples.shift();
    const n = this.samples.length;
    const mean = { x: this.samples.reduce((s, q) => s + q.x, 0) / n, y: this.samples.reduce((s, q) => s + q.y, 0) / n };
    const dev = Math.max(...this.samples.map((q) => Math.hypot(q.x - mean.x, q.y - mean.y)));
    if (dev > this.tol) {
      this.samples = [this.samples[n - 1]];
      return { progress: 0, mean: null };
    }
    const span = tMs - this.samples[0].t;
    const progress = Math.min(1, span / (this.holdMs * 0.9));
    return { progress, mean: progress >= 1 && n >= 6 ? mean : null };
  }
}
