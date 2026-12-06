// La banda: personitas en 3D que tocan tu canción, en blanco y negro con contorno de tinta.
// Cada músico entra cuando tu racha llega a su capa. Si aciertas, brincan; si fallas,
// se confunden y desafinan; si la orquesta se detiene, bajan la cabeza.
import * as THREE from 'three';
import { OutlineEffect } from '../vendor/three/addons/OutlineEffect.js';
import { Club, CLUB } from './club.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// ---------- materiales ----------
function toonRamp() {
  const d = new Uint8Array([70, 70, 70, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
const RAMP = toonRamp();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: RAMP, ...extra });

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const KEYS_TEX = canvasTex(512, 64, (g, w, h) => {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const n = 28;
  const kw = w / n;
  g.fillStyle = '#000';
  for (let i = 0; i <= n; i++) g.fillRect(i * kw - 1, 0, 2, h);
  for (let i = 0; i < n - 1; i++) {
    const k = i % 7;
    if (k === 2 || k === 6) continue;
    g.fillRect((i + 1) * kw - kw * 0.3, 0, kw * 0.6, h * 0.6);
  }
});
const BELLOWS_TEX = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#111';
  for (let i = 0; i < 12; i++) g.fillRect(i * (w / 12), 0, w / 30, h);
});

const SKIN = toon(0xdcdcdc);
const JACKET = toon(0x242424);
const SHIRT = toon(0xffffff);
const PANTS = toon(0x2e2e2e);
const BLACK = toon(0x111111);
const WOOD = toon(0xa8744a); // madera de verdad: violines, guitarras, baquetas
const DARK = toon(0x3c3c3c);
const METAL = toon(0xd2d2d2);
const WHITE = toon(0xf6f6f6);
const KEYS = new THREE.MeshToonMaterial({ map: KEYS_TEX, gradientMap: RAMP });
KEYS.userData.outlineParameters = { visible: false };
const BELLOWS = new THREE.MeshToonMaterial({ map: BELLOWS_TEX, gradientMap: RAMP });
const SHADOW = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.07, depthWrite: false });
SHADOW.userData.outlineParameters = { visible: false };

// ---------- el color de los personajes ----------
// La página sigue en blanco y negro; la gente no. Cada quien con su tono de piel y su pelo,
// y la ropa según la canción: camisas de colores en las piezas bailables (dress 'white') y
// sacos de un tono oscuro con moño de color en las de orquesta (dress 'tux').
const MATS = new Map();
function tone(hex) {
  if (!MATS.has(hex)) MATS.set(hex, toon(new THREE.Color(hex)));
  return MATS.get(hex);
}
export const SKIN_TONES = ['#f1cfaf', '#ddaa82', '#c08a5f', '#9e6b45', '#77503a'];
const HAIR_COLORS = ['#141414', '#3a271b', '#141414', '#5a3523', '#141414', '#2a1d16'];
export const OUTFITS = {
  bachata: { shirts: ['#e5487f', '#f6b8cc', '#ffffff', '#b73a66'] },
  dembow: { shirts: ['#ff5b24', '#ffc94a', '#2b2b2b', '#ffffff'] },
  cumbia: { shirts: ['#13a99a', '#ff7a59', '#ffd23f', '#ffffff'] },
  sonidera: { shirts: ['#72c02c', '#ff4fa3', '#2fa5ea', '#ffd23f'] },
  neon: { shirts: ['#e23dd3', '#2fe0e0', '#7d5bd8', '#ffffff'] },
  codigo: { shirts: ['#e10052', '#1e2226', '#ffffff', '#ff7ab0'] }, // la sorpresa: magenta y carbón de Adfay
  amanecer: { jacket: '#5a1f2e', tie: '#f5a300' },
  rebajada: { jacket: '#3b2560', tie: '#c9a2ff' },
  paseo: { jacket: '#1f4a3a', tie: '#f5a300' },
  tormenta: { jacket: '#1c2c5a', tie: '#e5487f' },
  turca: { jacket: '#7a1f24', tie: '#f2c14e' },
  serenata: { jacket: '#2e2b52', tie: '#e9d8a6' },
  luna: { jacket: '#1b2a3d', tie: '#a8c4e8' },
  malecon: { shirts: ['#8c1d33'], hat: '#efe3c8' }, // banda uniformada, con tejana
};
// Cómo se ve el músico del lugar index en una canción.
// Qué papel de la orquesta (las claves de Orchestra.I) toca cada músico. Si todos los que
// tocan un papel se van o dejan de tocar, ese instrumento se calla. El primero toca la melodía.
// Una canción puede decirlo a mano con plays: [...] en su banda.
const KIND_ROLES = {
  violin: ['strings'],
  cello: ['strings'],
  ubass: ['bass'],
  harp: ['arp'],
  trumpet: ['brass'],
  trombone: ['brass'],
  timpani: ['kick'],
  tambora: ['kick'],
  drums: ['kick', 'snare', 'hat', 'ohat', 'crash'],
  congas: ['conga', 'clap'],
  bongos: ['conga'],
  guira: ['guiro'],
  shaker: ['hat'],
  accordion: ['accordion'],
  dj: ['kick', 'clap', 'hat', 'ohat', 'snare', 'sub'],
  piano: ['keys'],
  tuba: ['bass'],
  clarinet: ['synth'],
};

export function rolesFor(song, spec, index) {
  if (spec.plays) return spec.plays;
  if (index === 0) return [song.lead || 'lead'];
  if (spec.bass) return ['bass'];
  if (spec.kind === 'guitar') return ['pluck', 'arp'];
  if (spec.kind === 'keyboard') return spec.style === 'pad' ? ['strings'] : spec.style === 'arp' ? ['arp', 'pluck'] : ['arp'];
  return KIND_ROLES[spec.kind] || [];
}

export function lookFor(songId, index, dress) {
  const o = OUTFITS[songId] || {};
  const look = { skin: SKIN_TONES[(index * 3 + 1) % SKIN_TONES.length], hairColor: HAIR_COLORS[index % HAIR_COLORS.length] };
  if (o.hat) look.hat = o.hat;
  if (dress === 'white') {
    if (o.shirts) look.coat = o.shirts[index % o.shirts.length];
  } else {
    if (o.jacket) look.coat = o.jacket;
    look.tie = o.tie || '#c4122f';
  }
  return look;
}

// ---------- geometrías compartidas (unitarias; se escalan) ----------
const GEO = {
  sph: new THREE.SphereGeometry(1, 18, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 18),
  bowl: new THREE.SphereGeometry(1, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2),
  jacket: new THREE.CylinderGeometry(0.2, 0.155, 0.52, 16),
  barrel: new THREE.CylinderGeometry(0.13, 0.1, 0.8, 16),
  plane: new THREE.PlaneGeometry(1, 1),
  disc: new THREE.CircleGeometry(1, 24),
  arc: new THREE.TorusGeometry(1, 0.12, 8, 20, Math.PI),
};

function add(parent, geo, mat, s = 1, p = [0, 0, 0], r = null) {
  const m = new THREE.Mesh(geo, mat);
  if (Array.isArray(s)) m.scale.set(s[0], s[1], s[2]);
  else m.scale.setScalar(s);
  m.position.set(p[0], p[1], p[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  parent.add(m);
  return m;
}

const _d = V();
// Pone un cilindro unitario entre los puntos a y b.
function limb(mesh, a, b, r) {
  _d.subVectors(b, a);
  const len = _d.length() || 1e-4;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.scale.set(r, len, r);
  mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(len));
}

// Cilindro a lo largo de un eje dado (para tubos, palos, mástiles).
function rod(parent, mat, r, a, b) {
  const m = add(parent, GEO.cyl, mat);
  limb(m, V(...a), V(...b), r);
  return m;
}

// Orientación a partir de "hacia dónde apunta" (z local) y "hacia dónde mira la cara" (y local).
const _bx = V();
const _by = V();
const _bz = V();
const _bm = new THREE.Matrix4();
function look(fwd, top) {
  _bz.set(...fwd).normalize();
  _by.set(...top);
  _bx.crossVectors(_by, _bz).normalize();
  _by.crossVectors(_bz, _bx);
  _bm.makeBasis(_bx, _by, _bz);
  return new THREE.Quaternion().setFromRotationMatrix(_bm);
}

// Instrumento que se sostiene: se mueve entre la pose de descanso y la de tocar.
function holdable(parent, rest, play) {
  const g = new THREE.Group();
  g.matrixAutoUpdate = false;
  parent.add(g);
  g.userData = { p0: V(...rest[0]), q0: look(rest[1], rest[2]), p1: V(...play[0]), q1: look(play[1], play[2]) };
  return g;
}
function blend(g, k, wobble = null) {
  const u = g.userData;
  if (u.flying) return;
  if (u.popAt) {
    const t = clamp((performance.now() - u.popAt) / 320, 0, 1);
    g.scale.setScalar(t < 1 ? Math.sin((t * Math.PI) / 2) * (1 + 0.25 * Math.sin(t * Math.PI)) : 1);
    if (t >= 1) u.popAt = 0;
  }
  g.position.lerpVectors(u.p0, u.p1, k);
  g.quaternion.slerpQuaternions(u.q0, u.q1, k);
  if (wobble) g.quaternion.multiply(wobble);
  g.updateMatrix();
}
const on = (g, x, y, z, out) => out.set(x, y, z).applyMatrix4(g.matrix);

// ---------- personas ----------
const ARM_A = 0.28;
const ARM_B = 0.27;
const LEG_A = 0.43;
const LEG_B = 0.42;
const LEG_POLE = V(0, 0.45, 0.9).normalize(); // las rodillas doblan hacia adelante
const _u = V();
const _p = V();
const _e = V();
const _t = V();
// Dos huesos de largo A y B desde S hacia target; la articulación se dobla hacia pole.
function ik(S, target, A, B, pole, upper, fore, joint, r1, r2, end) {
  _u.subVectors(target, S);
  let d = _u.length();
  if (d < 1e-4) {
    _u.set(0, -1, 0);
    d = 1e-4;
  } else _u.divideScalar(d);
  d = clamp(d, 0.08, A + B - 1e-3);
  const x = (A * A - B * B + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, A * A - x * x));
  _p.copy(pole).addScaledVector(_u, -pole.dot(_u));
  if (_p.lengthSq() < 1e-6) _p.set(0, 0, -1);
  _p.normalize();
  _e.copy(S).addScaledVector(_u, x).addScaledVector(_p, h);
  _t.copy(S).addScaledVector(_u, d);
  limb(upper, S, _e, r1);
  limb(fore, _e, _t, r2);
  joint.position.copy(_e);
  end.copy(_t);
}
function solveArm(arm, target) {
  ik(arm.S, target, ARM_A, ARM_B, arm.pole, arm.upper, arm.fore, arm.elbow, 0.05, 0.043, arm.hand.position);
}
const _ft = V();
function solveLeg(leg, foot) {
  ik(leg.H, foot, LEG_A, LEG_B, LEG_POLE, leg.thigh, leg.shin, leg.knee, 0.07, 0.062, _ft);
  leg.shoe.position.set(_ft.x, _ft.y - 0.03, _ft.z + 0.05);
}

function makePerson(o) {
  // root = su lugar en el escenario (silla e instrumentos de piso); body = la persona, que puede irse.
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hipY = o.seated ? 0.5 : 0.9;
  const coat = o.coat ? tone(o.coat) : o.dress === 'white' ? SHIRT : JACKET;
  const skin = o.skin ? tone(o.skin) : SKIN;
  const hairM = o.hairColor ? tone(o.hairColor) : BLACK;
  add(body, GEO.disc, SHADOW, [0.42, 0.42, 1], [0, 0.004, 0.08], [-Math.PI / 2, 0, 0]);

  const legs = [-1, 1].map((sx) => ({
    sx,
    H: V(sx * 0.09, hipY, 0),
    thigh: add(body, GEO.cyl, PANTS),
    shin: add(body, GEO.cyl, PANTS),
    knee: add(body, GEO.sph, PANTS, 0.066),
    shoe: add(body, GEO.box, BLACK, [0.09, 0.06, 0.2]),
    seatFoot: V(sx * 0.12, 0.07, 0.44),
    standFoot: V(sx * 0.11, 0.06, 0),
  }));
  if (o.seated) {
    add(root, GEO.box, DARK, [0.42, 0.05, 0.42], [0, hipY - 0.07, 0.1]);
    for (const [x, z] of [[-0.18, -0.08], [0.18, -0.08], [-0.18, 0.28], [0.18, 0.28]]) add(root, GEO.cyl, DARK, [0.016, hipY - 0.07, 0.016], [x, (hipY - 0.07) / 2, z]);
    add(root, GEO.box, DARK, [0.4, 0.34, 0.04], [0, hipY + 0.28, -0.16]);
  }

  const torso = new THREE.Group();
  torso.position.y = hipY;
  body.add(torso);
  add(torso, GEO.sph, PANTS, [0.17, 0.1, 0.12], [0, 0.02, 0]);
  add(torso, GEO.jacket, coat, [1, 1, 0.68], [0, 0.29, 0]);
  add(torso, GEO.sph, coat, [0.215, 0.075, 0.13], [0, 0.54, 0]);
  if (o.gown) {
    // vestido: sin tirantes ni moño
  } else if (o.dress === 'white') {
    add(torso, GEO.box, BLACK, [0.025, 0.42, 0.02], [0.08, 0.32, 0.115], [-0.1, 0, 0]);
    add(torso, GEO.box, BLACK, [0.025, 0.42, 0.02], [-0.08, 0.32, 0.115], [-0.1, 0, 0]);
  } else {
    add(torso, GEO.box, SHIRT, [0.1, 0.22, 0.02], [0, 0.43, 0.124], [-0.08, 0, 0]);
    add(torso, GEO.box, o.tie ? tone(o.tie) : BLACK, [0.1, 0.04, 0.028], [0, 0.535, 0.142]); // moño
  }
  add(torso, GEO.cyl, skin, [0.05, 0.1, 0.05], [0, 0.61, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  torso.add(head);
  add(head, GEO.sph, skin, [0.125, 0.14, 0.13], [0, 0.13, 0.01]);
  const eyes = [add(head, GEO.sph, BLACK, 0.014, [0.045, 0.145, 0.128]), add(head, GEO.sph, BLACK, 0.014, [-0.045, 0.145, 0.128])];
  const brows = [add(head, GEO.box, BLACK, [0.045, 0.009, 0.01], [0.047, 0.182, 0.127]), add(head, GEO.box, BLACK, [0.045, 0.009, 0.01], [-0.047, 0.182, 0.127])];
  const mouth = add(head, GEO.sph, BLACK, [0.028, 0.006, 0.012], [0, 0.083, 0.128]);
  mouth.userData.outlineParameters = { visible: false };
  const hair = o.hair % 4;
  if (hair !== 3) add(head, GEO.sph, hairM, [0.133, 0.1, 0.136], [0, 0.205, -0.012]);
  else add(head, GEO.sph, hairM, [0.13, 0.07, 0.13], [0, 0.23, -0.03]);
  if (hair === 1) add(head, GEO.sph, hairM, 0.06, [0, 0.21, -0.15]);
  if (hair === 2) add(head, GEO.sph, hairM, [0.125, 0.17, 0.07], [0, 0.08, -0.09]);
  if (o.hat) {
    // sombrero vaquero (tejana): ala ancha y copa con su cinta
    const hat = tone(o.hat);
    add(head, GEO.cyl, hat, [0.25, 0.012, 0.23], [0, 0.235, 0.005]);
    add(head, GEO.cyl, hat, [0.13, 0.11, 0.12], [0, 0.3, -0.005]);
    add(head, GEO.cyl, DARK, [0.133, 0.022, 0.123], [0, 0.256, -0.005]);
  }

  const arms = {};
  for (const [name, sx] of [['L', 1], ['R', -1]]) {
    const S = V(sx * 0.22, 0.52, 0);
    add(torso, GEO.sph, coat, 0.06, S.toArray());
    const arm = {
      S,
      upper: add(torso, GEO.cyl, coat),
      fore: add(torso, GEO.cyl, coat),
      elbow: add(torso, GEO.sph, coat, 0.048),
      hand: new THREE.Group(),
      pole: V(sx * 0.6, -1, -0.45).normalize(),
    };
    torso.add(arm.hand);
    add(arm.hand, GEO.sph, skin, 0.045);
    arms[name] = arm;
  }
  for (const leg of legs) solveLeg(leg, o.seated ? leg.seatFoot : leg.standFoot);
  return { root, body, legs, torso, head, arms, hipY, eyes, brows, mouth };
}

// ---------- ritmo ----------
// 0 justo en el golpe, 1 a la mitad del vuelo. rate = golpes por pulso.
function arc(b, rate = 1, off = 0) {
  const k = (((b * rate + off) % 1) + 1) % 1;
  return Math.sin(Math.PI * k);
}
const wave = (b, rate = 1, off = 0) => Math.sin(TAU * (b * rate + off));

// ---------- baile ----------
// Los que tocan de pie bailan con la canción (los bailarines y las parejas, más). Para el pulso b,
// cada estilo da: cadera de lado (dx), rodillas que bajan (dy), giro del torso (tw), ladeo (tl),
// inclinación al frente (ln) y cuánto se mueve cada pie (fL, fR), en el espacio de la persona.
export const DANCE = { bachata: 'bachata', cumbia: 'cumbia', rebajada: 'cumbia', sonidera: 'cumbia', malecon: 'banda', dembow: 'reggaeton', neon: 'electro', codigo: 'electro' };
const DN = { dx: 0, dy: 0, tw: 0, tl: 0, ln: 0, hn: 0, fL: V(), fR: V() };
// golpe que llega en el tiempo t de un ciclo de n pulsos y se apaga en ~1/4 de pulso
function accent(b, n, t) {
  const x = (((b - t) % n) + n) % n;
  return x < 0.4 ? Math.exp(-x * 10) : 0;
}
// paso y toque: el peso va a un lado en el pulso 1, toca con el otro pie en el 2; luego al revés
function stepTouch(b) {
  const p = ((b % 4) + 4) % 4;
  const w = p < 1 ? -1 + 2 * smooth(p) : p < 2 ? 1 : p < 3 ? 1 - 2 * smooth(p - 2) : -1;
  const tapA = p >= 1 && p < 2 ? Math.sin(Math.PI * (p - 1)) : 0;
  const tapB = p >= 3 ? Math.sin(Math.PI * (p - 3)) : 0;
  return { w, tapA, tapB };
}
function danceAt(style, b) {
  const d = DN;
  d.dx = d.dy = d.tw = d.tl = d.ln = d.hn = 0;
  d.fL.set(0, 0, 0);
  d.fR.set(0, 0, 0);
  const s1 = Math.sin(Math.PI * b); // cambia de signo en cada pulso
  const s2 = Math.sin((Math.PI * b) / 2); // un vaivén cada dos pulsos
  if (style === 'cumbia' || style === 'rebajada') {
    // el paso de cumbia: un pie atrás y regresa, luego el otro; la cadera y los hombros acompañan,
    // y los hombros rebotan en el 2 y el 4. La rebajada, más agachada y con más cadera.
    const deep = style === 'rebajada' ? 1.5 : 1;
    d.fL.z = -0.11 * Math.max(0, s2);
    d.fR.z = -0.11 * Math.max(0, -s2);
    d.fL.y = 0.018 * Math.max(0, s2) * Math.abs(s1);
    d.fR.y = 0.018 * Math.max(0, -s2) * Math.abs(s1);
    const off = ((b % 2) + 2) % 2;
    const sh = off >= 1 ? Math.sin(Math.PI * (off - 1)) : 0; // el 2 y el 4
    d.dy = -0.022 * deep * Math.abs(s1) - 0.012 * sh;
    d.ln = 0.03 * sh + (style === 'rebajada' ? 0.07 : 0);
    d.dx = 0.02 * deep * s2;
    d.tw = 0.16 * deep * s2;
    d.tl = -0.04 * s2;
    d.hn = 0.05 * sh;
  } else if (style === 'bachata') {
    // de lado: uno, dos, tres y el "tap" con la cadera; luego al otro lado. Rodillas en cada pulso.
    const p = ((b % 8) + 8) % 8;
    const X = p < 3 ? -1 + 2 * smooth(p / 3) : p < 4 ? 1 : p < 7 ? 1 - 2 * smooth((p - 4) / 3) : -1;
    const tap = p >= 3 && p < 4 ? Math.sin(Math.PI * (p - 3)) : p >= 7 ? Math.sin(Math.PI * (p - 7)) : 0;
    d.dx = 0.045 * X + 0.015 * tap * (p < 4 ? 1 : -1); // el golpe de cadera del 4
    d.fL.x = d.fR.x = 0.022 * X;
    if (p < 4) d.fR.y = 0.035 * tap; // va a su izquierda: el pie derecho marca el tap
    else d.fL.y = 0.035 * tap;
    d.dy = -0.022 * Math.abs(s1);
    d.tl = 0.09 * tap * (p < 4 ? 1 : -1);
    d.tw = 0.05 * X;
  } else if (style === 'banda') {
    // paso y toque (derecha, toca la izquierda, izquierda, toca la derecha), con rebote en cada
    // pulso y la campana del instrumento que se mece de lado a lado
    const { w, tapA, tapB } = stepTouch(b);
    d.dx = 0.04 * w;
    d.fL.x = d.fR.x = 0.03 * w;
    d.fR.y = 0.04 * tapA;
    d.fL.y = 0.04 * tapB;
    d.dy = -0.03 * Math.abs(s1);
    d.tl = 0.06 * w;
    d.tw = 0.05 * w;
    d.hn = 0.04 * Math.abs(s1);
  } else if (style === 'tuba') {
    // el tubero: baja las rodillas en el 1 y el 3 y gira el torso con la tuba
    const off = ((b % 2) + 2) % 2;
    d.dy = -0.05 * (1 - smooth(Math.min(1, off * 2)));
    d.tw = 0.12 * s2;
    d.tl = 0.03 * s2;
    d.fL.x = 0.02;
    d.fR.x = -0.02;
  } else if (style === 'reggaeton') {
    // rebote de rodillas, golpes de pecho con el dembow (0.75 y 1.5 de cada dos pulsos), paso y
    // toque de lado y los pies abiertos
    const pop = Math.max(accent(b, 2, 0.75), accent(b, 2, 1.5));
    const { w, tapA, tapB } = stepTouch(b);
    d.dy = -0.035 * Math.abs(s1) + 0.01 * pop;
    d.ln = 0.04 * Math.abs(s1) - 0.06 * pop;
    d.dx = 0.028 * w;
    d.tl = 0.06 * w;
    d.tw = 0.1 * Math.sin((Math.PI * b) / 2 + 0.6);
    d.fL.x = 0.04 + 0.02 * w;
    d.fR.x = -0.04 + 0.02 * w;
    d.fR.y = 0.025 * tapA;
    d.fL.y = 0.025 * tapB;
    d.hn = 0.08 * pop;
  } else if (style === 'electro') {
    // rebote de rodillas y cabeceo en cada pulso, un poco de lado a lado
    d.dy = -0.04 * Math.abs(s1);
    d.fL.x = 0.03;
    d.fR.x = -0.03;
    d.dx = 0.015 * s2;
    d.tw = 0.06 * s2;
    d.hn = 0.14 * Math.abs(s1) - 0.04;
  }
  return d;
}

// La pareja gira alrededor del punto entre los dos: banda, un cuarto de vuelta en el último pulso de
// cada compás; cumbia, un octavo; bachata no gira (se mece). Devuelve la fase (crece con el tiempo).
function coupleTurns(style, b) {
  if (style === 'bachata') return 0;
  const bar = Math.floor(b / 4);
  const f = smooth(clamp((((b % 4) + 4) % 4) - 3, 0, 1));
  return (bar + f) * (style === 'banda' ? Math.PI / 2 : Math.PI / 4);
}

const _a = V();
const _b = V();
const _c = V();

// Golpe con baqueta o mano sobre un punto del piso (espacio de la persona).
function strike(m, side, x, y, z, lift, k, reachBack = 0) {
  const out = side === 'L' ? m.tL : m.tR;
  // con baqueta, la mano queda detrás y arriba del punto de golpe
  out.set(x, y + lift + 0.33 * reachBack, z - 0.94 * reachBack).applyMatrix4(m.torsoInv);
  out.lerp(side === 'L' ? m.restL : m.restR, 1 - k);
}

function addStick(hand, len = 0.36, ball = false) {
  const g = new THREE.Group();
  hand.add(g);
  add(g, GEO.cyl, ball ? DARK : WOOD, [0.009, len, 0.009], [0, len / 2, 0]);
  if (ball) add(g, GEO.sph, WHITE, 0.03, [0, len, 0]);
  return g;
}
function aim(tool, dir) {
  tool.quaternion.setFromUnitVectors(UP, _c.set(...dir).normalize());
}

// ---------- instrumentos ----------
const SKIRTS = ['#e5487f', '#ffd23f', '#13a99a', '#ff7a59', '#7d5bd8'];
const KINDS = {
  violin: {
    seated: true,
    build(m) {
      const g = holdable(m.torso, [[0.13, 0.1, 0.3], [0, 1, 0.15], [0, 0, 1]], [[0.1, 0.6, 0.12], [0.5, 0.1, 0.86], [-0.45, 0.89, 0]]);
      add(g, GEO.sph, WOOD, [0.09, 0.03, 0.16]);
      add(g, GEO.box, BLACK, [0.024, 0.02, 0.2], [0, 0.02, 0.24]);
      add(g, GEO.sph, BLACK, [0.02, 0.024, 0.026], [0, 0.02, 0.35]);
      add(g, GEO.box, BLACK, [0.03, 0.012, 0.07], [0, 0.03, -0.09]);
      m.parts.inst = g;
      m.parts.bow = add(m.arms.R.hand, GEO.cyl, DARK, [0.006, 0.62, 0.006]);
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      on(g, 0, 0.03, 0.26, m.tL);
      on(g, 0, 0.04, -0.03, _a);
      const dir = _b.set(0.85, -0.08, -0.5).normalize();
      const stroke = 0.15 * Math.sin(Math.PI * s.beat * (m.spec.rate || 1));
      m.tR.copy(_a).addScaledVector(dir, -(0.31 + stroke * k));
      m.tR.lerp(m.restR, 1 - k);
      dir.lerp(_c.set(0.2, -1, 0.3), 1 - k).normalize();
      if (!m.parts.bow.userData.flying) {
        m.parts.bow.quaternion.setFromUnitVectors(UP, dir);
        m.parts.bow.position.copy(dir).multiplyScalar(0.28);
      }
    },
  },

  cello: {
    seated: true,
    build(m) {
      const g = holdable(m.root, [[0, 0.5, 0.36], [0, 0.94, -0.33], [0, 0.33, 0.94]], [[0, 0.5, 0.36], [0, 0.94, -0.33], [0, 0.33, 0.94]]);
      add(g, GEO.sph, WOOD, [0.17, 0.08, 0.27]);
      add(g, GEO.box, BLACK, [0.04, 0.03, 0.42], [0, 0.04, 0.45]);
      add(g, GEO.sph, BLACK, [0.03, 0.035, 0.04], [0, 0.04, 0.68]);
      rod(g, DARK, 0.008, [0, 0, -0.27], [0, 0, -0.5]);
      m.parts.inst = g;
      blend(g, 1);
      m.parts.bow = add(m.arms.R.hand, GEO.cyl, DARK, [0.006, 0.62, 0.006]);
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      on(g, 0.02, 0.05, 0.48, _a).applyMatrix4(m.torsoInv);
      m.tL.copy(_a).lerp(m.restL, 1 - k);
      on(g, 0, 0.1, -0.06, _a).applyMatrix4(m.torsoInv);
      const dir = _b.set(1, -0.12, 0.05).normalize();
      const stroke = 0.17 * Math.sin((Math.PI * s.beat) / 2);
      m.tR.copy(_a).addScaledVector(dir, -(0.32 + stroke * k));
      m.tR.lerp(m.restR, 1 - k);
      dir.lerp(_c.set(0.3, -1, 0.3), 1 - k).normalize();
      if (!m.parts.bow.userData.flying) {
        m.parts.bow.quaternion.setFromUnitVectors(UP, dir);
        m.parts.bow.position.copy(dir).multiplyScalar(0.28);
      }
    },
  },

  ubass: {
    seated: false,
    build(m) {
      const g = holdable(m.root, [[0.06, 0.62, 0.32], [-0.12, 0.97, -0.18], [0, 0.18, 0.98]], [[0.06, 0.62, 0.32], [-0.12, 0.97, -0.18], [0, 0.18, 0.98]]);
      add(g, GEO.sph, WOOD, [0.24, 0.1, 0.38]);
      add(g, GEO.box, BLACK, [0.05, 0.035, 0.6], [0, 0.05, 0.62]);
      add(g, GEO.sph, BLACK, [0.035, 0.04, 0.05], [0, 0.05, 0.95]);
      rod(g, DARK, 0.01, [0, 0, -0.38], [0, 0, -0.62]);
      m.parts.inst = g;
      blend(g, 1);
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      on(g, 0.03, 0.07, 0.7 - 0.08 * Math.floor(s.beat / 4 % 2), _a).applyMatrix4(m.torsoInv);
      m.tL.copy(_a).lerp(m.restL, 1 - k);
      on(g, -0.02 + 0.05 * arc(s.beat, 1), 0.12, 0.05, _a).applyMatrix4(m.torsoInv);
      m.tR.copy(_a).lerp(m.restR, 1 - k);
    },
  },

  guitar: {
    seated: false,
    build(m) {
      const sc = m.spec.small ? 0.85 : 1;
      const neck = m.spec.bass ? 0.62 : 0.42;
      const g = holdable(m.torso, [[-0.02, 0.24, 0.17], [0.95, 0.22, 0.1], [0, 0, 1]], [[-0.02, 0.3, 0.17], [0.88, 0.45, 0.12], [0, 0, 1]]);
      if (m.spec.bass) {
        add(g, GEO.sph, DARK, [0.15 * sc, 0.045, 0.17 * sc]);
      } else {
        add(g, GEO.sph, WOOD, [0.18 * sc, 0.055, 0.16 * sc]);
        add(g, GEO.sph, WOOD, [0.14 * sc, 0.055, 0.12 * sc], [0, 0, 0.17 * sc]);
        add(g, GEO.cyl, BLACK, [0.048 * sc, 0.01, 0.048 * sc], [0, 0.052, 0.1 * sc]);
      }
      add(g, GEO.box, BLACK, [0.045, 0.03, neck], [0, 0.02, 0.26 * sc + neck / 2]);
      add(g, GEO.box, DARK, [0.065, 0.03, 0.1], [0, 0.02, 0.26 * sc + neck + 0.05]);
      m.parts.inst = g;
      m.parts.neck = neck;
      m.parts.sc = sc;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      const { neck, sc } = m.parts;
      const lead = m.spec.lead;
      const slide = lead ? 0.12 * (0.5 + 0.5 * Math.sin((Math.PI * s.beat) / 2)) : 0.04 * (Math.floor(s.beat / 4) % 2);
      on(g, 0, 0.05, 0.26 * sc + neck * 0.35 + slide, m.tL);
      const rate = m.spec.bass ? 1 : lead ? 4 : 2;
      const amp = m.spec.bass ? 0.03 : lead ? 0.025 : 0.08;
      on(g, amp * Math.sin(TAU * s.beat * rate) * k, 0.1, 0.07 * sc, m.tR);
    },
  },

  trumpet: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[-0.17, 0.22, 0.22], [0, -0.9, 0.4], [0, 0.4, 0.9]], [[0, 0.74, 0.14], [0, -0.1, 1], [0, 1, 0.1]]);
      rod(g, METAL, 0.012, [0, 0, 0], [0, 0, 0.36]);
      rod(g, METAL, 0.012, [0, -0.045, 0.05], [0, -0.045, 0.3]);
      add(g, GEO.cone, METAL, [0.065, 0.16, 0.065], [0, 0, 0.42], [-Math.PI / 2, 0, 0]);
      for (const z of [0.12, 0.155, 0.19]) add(g, GEO.cyl, METAL, [0.012, 0.07, 0.012], [0, 0.0, z]);
      m.parts.inst = g;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      const tilt = new THREE.Quaternion().setFromAxisAngle(_c.set(1, 0, 0), -0.07 * Math.sin((Math.PI * s.beat) / 2) * k);
      blend(g, k, tilt);
      on(g, 0.04, -0.03, 0.17, m.tL);
      on(g, -0.03, 0.05 + 0.01 * arc(s.beat, 2), 0.155, m.tR);
    },
  },

  trombone: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[-0.18, 0.2, 0.22], [0, -0.85, 0.5], [0, 0.5, 0.85]], [[0, 0.74, 0.14], [0, -0.15, 1], [0, 1, 0.15]]);
      rod(g, METAL, 0.013, [0, 0, 0], [0, 0, 0.5]);
      add(g, GEO.cone, METAL, [0.1, 0.22, 0.1], [0.09, 0.02, 0.5], [-Math.PI / 2, 0, 0]);
      rod(g, METAL, 0.012, [0.09, 0.02, 0.12], [0.09, 0.02, 0.4]);
      const slide = new THREE.Group();
      g.add(slide);
      rod(slide, METAL, 0.011, [0.02, -0.07, 0.1], [0.02, -0.07, 0.62]);
      rod(slide, METAL, 0.011, [-0.02, -0.07, 0.1], [-0.02, -0.07, 0.62]);
      rod(slide, METAL, 0.011, [-0.02, -0.07, 0.62], [0.02, -0.07, 0.62]);
      m.parts.inst = g;
      m.parts.slide = slide;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      const pos = 0.16 * (0.5 + 0.5 * Math.sin((Math.PI * s.beat) / 2)) * k;
      m.parts.slide.position.z = pos;
      on(g, 0.04, -0.02, 0.1, m.tL);
      on(g, 0, -0.07, 0.32 + pos, m.tR);
    },
  },

  flute: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[-0.16, 0.18, 0.22], [0, -0.9, 0.4], [0, 0.4, 0.9]], [[0.05, 0.735, 0.15], [-0.97, -0.2, 0.08], [0, 1, 0]]);
      rod(g, METAL, 0.011, [0, 0, -0.04], [0, 0, 0.6]);
      m.parts.inst = g;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      on(g, 0, -0.01 - 0.008 * arc(s.beat, 2), 0.12, m.tL);
      on(g, 0, -0.01 - 0.008 * arc(s.beat, 2, 0.5), 0.4, m.tR);
    },
  },

  harp: {
    seated: true,
    build(m) {
      const g = new THREE.Group();
      g.position.set(0.24, 0, 0.3);
      m.root.add(g);
      add(g, GEO.box, DARK, [0.55, 0.08, 0.22], [0.27, 0.06, 0]);
      rod(g, WOOD, 0.03, [0.55, 0.1, 0], [0.55, 1.55, 0]);
      const board = add(g, GEO.box, WOOD, [0.08, 1, 0.09]);
      limb(board, V(0.0, 0.12, 0), V(0.45, 1.42, 0), 1);
      board.scale.set(0.08, board.scale.y, 0.09);
      rod(g, WOOD, 0.035, [0.45, 1.42, 0], [0.58, 1.56, 0]);
      for (let i = 0; i < 8; i++) {
        const x = 0.06 + i * 0.055;
        rod(g, BLACK, 0.003, [x, 0.12 + (x / 0.45) * 1.3, 0], [x, 1.48, 0]);
      }
      m.parts.harp = g;
    },
    pose(m, s, k) {
      strike(m, 'L', 0.48 + 0.04 * wave(s.beat, 1), 0.95 + 0.12 * wave(s.beat, 0.5), 0.3, 0, k);
      strike(m, 'R', 0.42 + 0.04 * wave(s.beat, 1, 0.5), 0.8 + 0.12 * wave(s.beat, 0.5, 0.5), 0.3, 0, k);
    },
  },

  timpani: {
    seated: false,
    build(m) {
      for (const sx of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(sx * 0.31, 0.78, 0.45);
        m.root.add(g);
        add(g, GEO.bowl, METAL, 0.27);
        add(g, GEO.cyl, WHITE, [0.27, 0.012, 0.27], [0, 0.006, 0]);
        for (const a of [0, 2.1, 4.2]) rod(g, DARK, 0.012, [Math.cos(a) * 0.2, -0.15, Math.sin(a) * 0.2], [Math.cos(a) * 0.24, -0.78, Math.sin(a) * 0.24]);
      }
      m.parts.sticks = [addStick(m.arms.L.hand, 0.3, true), addStick(m.arms.R.hand, 0.3, true)];
      m.parts.sticks.forEach((t) => aim(t, [0, -0.45, 1]));
    },
    pose(m, s, k) {
      const roll = s.sour ? 4 : m.spec.rate || 0.5;
      const lift = s.sour ? 0.05 : 0.16;
      strike(m, 'L', 0.26, 0.86 + lift * arc(s.beat, roll / 2), 0.45, 0, k, 0.27);
      strike(m, 'R', -0.26, 0.86 + lift * arc(s.beat, roll / 2, 0.5), 0.45, 0, k, 0.27);
    },
  },

  drums: {
    seated: true,
    build(m) {
      const r = m.root;
      const kick = new THREE.Group();
      kick.position.set(0, 0.24, 0.62);
      r.add(kick);
      add(kick, GEO.cyl, DARK, [0.22, 0.2, 0.22], [0, 0, 0], [Math.PI / 2, 0, 0]);
      add(kick, GEO.cyl, WHITE, [0.2, 0.01, 0.2], [0, 0, 0.105], [Math.PI / 2, 0, 0]);
      const drum = (x, y, z, rad, h) => {
        add(r, GEO.cyl, DARK, [rad, h, rad], [x, y - h / 2, z]);
        add(r, GEO.cyl, WHITE, [rad, 0.01, rad], [x, y, z]);
        rod(r, DARK, 0.01, [x, y - h, z], [x, 0, z]);
      };
      drum(0.14, 0.64, 0.4, 0.14, 0.09);
      drum(-0.3, 0.55, 0.36, 0.16, 0.2);
      const cym = (x, y, z, rad, tilt) => {
        add(r, GEO.cyl, METAL, [rad, 0.008, rad], [x, y, z], [tilt, 0, 0]);
        rod(r, DARK, 0.008, [x, y, z], [x, 0, z]);
      };
      cym(0.4, 0.86, 0.3, 0.13, 0);
      cym(0.4, 0.875, 0.3, 0.13, 0);
      cym(-0.42, 1.18, 0.45, 0.2, 0.35);
      m.parts.sticks = [addStick(m.arms.L.hand), addStick(m.arms.R.hand)];
      m.parts.sticks.forEach((t) => aim(t, [0, -0.35, 1]));
    },
    pose(m, s, k) {
      if (s.crash > 0) strike(m, 'R', -0.4, 1.2 + 0.2 * (1 - s.crash), 0.45, 0, k, 0.33);
      else strike(m, 'R', 0.1, 0.66 + 0.18 * arc(s.beat, 0.5, 0.5), 0.4, 0, k, 0.33);
      strike(m, 'L', 0.38, 0.9 + 0.06 * arc(s.beat, 2), 0.3, 0, k, 0.33);
    },
  },

  congas: {
    seated: false,
    build(m) {
      for (const sx of [-1, 1]) {
        add(m.root, GEO.barrel, WOOD, 1, [sx * 0.16, 0.4, 0.36]);
        add(m.root, GEO.cyl, WHITE, [0.13, 0.012, 0.13], [sx * 0.16, 0.805, 0.36]);
      }
    },
    pose(m, s, k) {
      const rate = m.spec.rate || 1;
      strike(m, 'L', 0.16, 0.85 + 0.14 * arc(s.beat, rate), 0.34, 0, k);
      strike(m, 'R', -0.16, 0.85 + 0.14 * arc(s.beat, rate, 0.5), 0.34, 0, k);
    },
  },

  bongos: {
    seated: false,
    build(m) {
      const y = 0.98;
      add(m.root, GEO.cyl, WOOD, [0.09, 0.13, 0.09], [0.1, y - 0.065, 0.32]);
      add(m.root, GEO.cyl, WOOD, [0.11, 0.13, 0.11], [-0.11, y - 0.065, 0.32]);
      add(m.root, GEO.cyl, WHITE, [0.09, 0.01, 0.09], [0.1, y, 0.32]);
      add(m.root, GEO.cyl, WHITE, [0.11, 0.01, 0.11], [-0.11, y, 0.32]);
      rod(m.root, DARK, 0.015, [0, y - 0.13, 0.32], [0, 0, 0.32]);
    },
    pose(m, s, k) {
      strike(m, 'L', 0.1, 1.02 + 0.1 * arc(s.beat, 2), 0.3, 0, k);
      strike(m, 'R', -0.11, 1.02 + 0.1 * arc(s.beat, 2, 0.5), 0.3, 0, k);
    },
  },

  guira: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[0.1, 0.15, 0.2], [0, 0, 1], [0, 1, 0]], [[0.1, 0.33, 0.22], [0, 0, 1], [0.3, 1, 0]]);
      const wood = m.spec.wood;
      if (wood) add(g, GEO.sph, WOOD, [0.06, 0.2, 0.06]);
      else add(g, GEO.cyl, METAL, [0.045, 0.34, 0.045]);
      add(g, GEO.cyl, BLACK, [0.015, 0.08, 0.015], [0, 0.22, 0]);
      m.parts.inst = g;
      const scraper = add(m.arms.R.hand, GEO.box, DARK, [0.014, 0.014, 0.12], [0.04, 0, 0.04], [0, 0.8, 0]);
      m.parts.scraper = scraper;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      on(g, 0, 0.23, 0, m.tL);
      const rate = m.spec.rate || 2;
      on(g, -0.08, 0.1 * Math.sin(TAU * s.beat * rate) * k, 0.05, m.tR);
    },
  },

  accordion: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[0, 0.32, 0.21], [0, 0, 1], [0, 1, 0]], [[0, 0.34, 0.21], [0, 0, 1], [0, 1, 0]]);
      const keys = add(g, GEO.box, WHITE, [0.07, 0.32, 0.17], [-0.16, 0, 0]);
      add(g, GEO.plane, KEYS, [0.3, 0.06, 1], [-0.16, 0, 0.087], [0, 0, Math.PI / 2]);
      const bellows = add(g, GEO.box, BELLOWS, [0.14, 0.28, 0.15], [-0.05, 0, 0]);
      const left = add(g, GEO.box, DARK, [0.06, 0.32, 0.17], [0.05, 0, 0]);
      m.parts = { ...m.parts, inst: g, keys, bellows, left };
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      const w = 0.12 + 0.08 * (0.5 + 0.5 * Math.sin((Math.PI * s.beat) / 2)) * k;
      m.parts.bellows.scale.x = w;
      m.parts.bellows.position.x = -0.125 + w / 2;
      m.parts.left.position.x = -0.125 + w + 0.03;
      on(g, -0.125 + w + 0.06, 0, 0.06, m.tL);
      on(g, -0.17, 0.03 * wave(s.beat, 2) * k, 0.11, m.tR);
    },
  },

  keyboard: {
    seated: false,
    build(m) {
      const r = m.root;
      add(r, GEO.box, DARK, [0.86, 0.07, 0.3], [0, 0.95, 0.38]);
      add(r, GEO.plane, KEYS, [0.8, 0.15, 1], [0, 0.987, 0.44], [-Math.PI / 2, 0, 0]);
      for (const sx of [-1, 1]) {
        rod(r, DARK, 0.014, [sx * 0.32, 0.92, 0.25], [sx * 0.32, 0, 0.5]);
        rod(r, DARK, 0.014, [sx * 0.32, 0.92, 0.5], [sx * 0.32, 0, 0.25]);
      }
    },
    pose(m, s, k) {
      const style = m.spec.style || 'eighth';
      const rate = style === 'pad' ? 0.25 : style === 'offbeat' ? 1 : 2;
      const off = style === 'offbeat' ? 0.5 : 0;
      const pos = style === 'arp' ? 0.12 * Math.sin((TAU * s.beat) / 2) : 0;
      strike(m, 'L', 0.18 + pos, 1.0 + 0.06 * arc(s.beat, rate, off), 0.4, 0, k);
      strike(m, 'R', -0.2 + pos, 1.0 + 0.06 * arc(s.beat, rate, off + (style === 'arp' ? 0.5 : 0)), 0.4, 0, k);
    },
  },

  keytar: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[-0.02, 0.2, 0.18], [0.95, 0.2, 0.1], [0, 0, 1]], [[-0.04, 0.3, 0.18], [0.9, 0.38, 0.12], [0, 0, 1]]);
      add(g, GEO.box, WHITE, [0.15, 0.05, 0.5], [0, 0, 0.05]);
      add(g, GEO.plane, KEYS, [0.4, 0.08, 1], [0.02, 0.026, 0.02], [-Math.PI / 2, 0, Math.PI / 2]);
      add(g, GEO.box, BLACK, [0.05, 0.04, 0.28], [0, 0, 0.42]);
      m.parts.inst = g;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      blend(g, k);
      on(g, 0, 0.04, 0.45, m.tL);
      on(g, 0.03, 0.06 + 0.02 * arc(s.beat, 2), -0.05 + 0.14 * Math.sin((Math.PI * s.beat) / 2) * k, m.tR);
    },
  },

  dj: {
    seated: false,
    build(m) {
      const r = m.root;
      add(r, GEO.box, DARK, [1.0, 0.08, 0.42], [0, 0.93, 0.38]);
      add(r, GEO.box, WHITE, [1.0, 0.86, 0.03], [0, 0.48, 0.6]);
      for (const sx of [-1, 1]) {
        add(r, GEO.cyl, BLACK, [0.14, 0.03, 0.14], [sx * 0.28, 0.985, 0.38]);
        add(r, GEO.cyl, WHITE, [0.04, 0.032, 0.04], [sx * 0.28, 0.986, 0.38]);
      }
      add(r, GEO.box, METAL, [0.16, 0.04, 0.24], [0, 0.99, 0.38]);
      add(m.head, GEO.arc, BLACK, [0.15, 0.15, 0.15], [0, 0.12, 0]);
      add(m.head, GEO.sph, BLACK, [0.04, 0.055, 0.055], [0.14, 0.12, 0]);
      add(m.head, GEO.sph, BLACK, [0.04, 0.055, 0.055], [-0.14, 0.12, 0]);
    },
    pose(m, s, k) {
      strike(m, 'R', -0.28 + 0.05 * wave(s.beat, 1), 1.02, 0.36, 0, k);
      const phase = Math.floor(s.beat / 8) % 2;
      if (s.cheer > 0 || phase === 1) m.tL.set(0.3, 1.05 + 0.08 * arc(s.beat, 1), 0.15).lerp(m.restL, 1 - k);
      else strike(m, 'L', 0.04, 1.03 + 0.02 * arc(s.beat, 1), 0.38, 0, k);
    },
  },

  dancer: {
    seated: false,
    build() {},
    pose(m, s, k) {
      const side = m.index % 2 ? -1 : 1;
      const b = s.beat;
      m.tL.set(0.32, 0.55 + 0.42 * (0.5 + 0.5 * Math.sin(Math.PI * b * side)), 0.18);
      m.tR.set(-0.32, 0.55 + 0.42 * (0.5 - 0.5 * Math.sin(Math.PI * b * side)), 0.18);
      if (m.dance === 'electro' && s.layers >= 3) {
        // la caída: las dos manos arriba, empujando con el pulso
        const pump = 0.06 * Math.abs(Math.sin(Math.PI * b));
        m.tL.set(0.2, 0.98 + pump, 0.12);
        m.tR.set(-0.2, 0.98 + pump, 0.12);
      }
      m.tL.lerp(m.restL, 1 - k);
      m.tR.lerp(m.restR, 1 - k);
    },
  },

  shaker: {
    seated: false,
    build(m) {
      for (const h of [m.arms.L.hand, m.arms.R.hand]) {
        const t = new THREE.Group();
        h.add(t);
        add(t, GEO.cyl, DARK, [0.01, 0.1, 0.01], [0, 0.05, 0]);
        add(t, GEO.sph, WHITE, 0.05, [0, 0.12, 0]);
        m.parts.maraca = t;
      }
    },
    pose(m, s, k) {
      m.tL.set(0.18, 0.34 + 0.05 * wave(s.beat, 2), 0.25).lerp(m.restL, 1 - k);
      m.tR.set(-0.18, 0.34 + 0.05 * wave(s.beat, 2, 0.5), 0.25).lerp(m.restR, 1 - k);
    },
  },

  tambora: {
    seated: false,
    build(m) {
      const g = new THREE.Group();
      g.position.set(0, 0.92, 0.33);
      m.root.add(g);
      add(g, GEO.cyl, WOOD, [0.17, 0.36, 0.17], [0, 0, 0], [0, 0, Math.PI / 2]);
      for (const sx of [-1, 1]) add(g, GEO.cyl, WHITE, [0.17, 0.012, 0.17], [sx * 0.18, 0, 0], [0, 0, Math.PI / 2]);
      rod(m.root, DARK, 0.015, [0, 0.76, 0.33], [0, 0, 0.33]);
      m.parts.sticks = [addStick(m.arms.L.hand, 0.3), addStick(m.arms.R.hand, 0.3)];
      m.parts.sticks.forEach((t) => aim(t, [0, -0.4, 1]));
    },
    pose(m, s, k) {
      strike(m, 'L', 0.12, 1.1 + 0.15 * arc(s.beat, 0.5), 0.33, 0, k, 0.27);
      strike(m, 'R', -0.12, 1.1 + 0.1 * arc(s.beat, 1, 0.5), 0.33, 0, k, 0.27);
    },
  },

  // Tuba de banda sinaloense (sousáfono): el tubo le da la vuelta al cuerpo, del hombro
  // izquierdo a debajo del brazo derecho, y la campana grande asoma por encima de la cabeza.
  tuba: {
    seated: false,
    build(m) {
      const brass = tone('#d4a93c');
      // se lleva puesto: la pose de tocar y la de descanso son la misma (espacio del torso)
      const g = holdable(m.torso, [[0, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0]]);
      const ring = (R, r, c) => {
        const t = add(g, new THREE.TorusGeometry(R, r, 8, 36), brass, 1, c);
        t.quaternion.setFromUnitVectors(_c.set(0, 0, 1), V(0.77, -0.64, 0).normalize());
        return t;
      };
      ring(0.3, 0.03, [0.02, 0.44, 0]);
      ring(0.25, 0.018, [0.02, 0.44, 0.02]);
      rod(g, brass, 0.03, [0.2, 0.68, -0.04], [0.12, 1.08, -0.12]); // cuello hacia la campana
      add(g, GEO.cone, brass, [0.25, 0.36, 0.25], [0.1, 1.21, 0.05], [-Math.PI / 2, 0, 0]);
      add(g, GEO.disc, DARK, [0.2, 0.2, 1], [0.1, 1.21, 0.236]); // la boca de la campana
      rod(g, brass, 0.01, [0.02, 0.5, 0.29], [0, 0.71, 0.16]); // boquilla
      for (const x of [-0.06, -0.09, -0.12]) add(g, GEO.cyl, METAL, [0.014, 0.1, 0.014], [x, 0.4, 0.27]);
      m.parts.inst = g;
      blend(g, 1);
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      // se mece con el paso de la banda
      const sway = new THREE.Quaternion().setFromAxisAngle(_c.set(0, 0, 1), 0.04 * wave(s.beat, 0.5) * k);
      blend(g, 1, sway);
      on(g, 0.13, 0.55, 0.26, m.tL);
      m.tL.lerp(m.restL, 1 - k);
      on(g, -0.09, 0.47 + 0.012 * arc(s.beat, 2), 0.29, m.tR);
      m.tR.lerp(m.restR, 1 - k);
    },
  },

  // Clarinete: negro, de la boca hacia abajo y al frente, con la campana abierta.
  clarinet: {
    seated: false,
    build(m) {
      const g = holdable(m.torso, [[-0.15, 0.3, 0.2], [0, -0.95, 0.3], [0, 0.3, 0.95]], [[0, 0.72, 0.16], [0, -0.88, 0.47], [0, 0.47, 0.88]]);
      rod(g, DARK, 0.009, [0, 0, -0.04], [0, 0, 0]); // boquilla
      rod(g, BLACK, 0.016, [0, 0, 0], [0, 0, 0.5]);
      add(g, GEO.cone, BLACK, [0.04, 0.09, 0.04], [0, 0, 0.53], [-Math.PI / 2, 0, 0]);
      for (const z of [0.1, 0.24, 0.38]) add(g, GEO.cyl, METAL, [0.019, 0.01, 0.019], [0, 0, z], [Math.PI / 2, 0, 0]);
      m.parts.inst = g;
    },
    pose(m, s, k) {
      const g = m.parts.inst;
      const tilt = new THREE.Quaternion().setFromAxisAngle(_c.set(1, 0, 0), -0.06 * Math.sin((Math.PI * s.beat) / 2) * k);
      blend(g, k, tilt);
      on(g, 0, -0.02 - 0.006 * arc(s.beat, 2), 0.14, m.tL);
      on(g, 0, -0.02 - 0.006 * arc(s.beat, 2, 0.5), 0.33, m.tR);
    },
  },

  // Una pareja que baila (no toca nada). Él guía con la izquierda y la otra mano en la cintura de
  // ella; ella, con falda, le da la mano y pone la otra en su hombro. Cada 16 pulsos, una vuelta.
  pareja: {
    seated: false,
    turn: 1.45, // de perfil a la cámara, para que se vean los dos
    build(m) {
      const dress = SKIRTS[m.index % SKIRTS.length]; // vestido de un color
      const look = lookFor(m.songId, m.index + 4, 'white');
      const p = makePerson({ seated: false, dress: 'white', hair: 2, ...look, coat: dress, gown: true });
      p.root.position.set(0, 0, 0.46);
      p.root.rotation.y = Math.PI; // de frente a él
      m.body.add(p.root);
      // talle más delgado, piernas y antebrazos sin tela (mangas cortas)
      const skin = tone(look.skin);
      p.torso.children.find((c) => c.geometry === GEO.jacket)?.scale.set(0.84, 1, 0.6);
      const hips = p.torso.children.find((c) => c.geometry === GEO.sph && c.material === PANTS);
      if (hips) hips.visible = false; // la cadera del pantalón asomaba por el cinto
      for (const leg of p.legs) leg.thigh.material = leg.shin.material = leg.knee.material = skin;
      for (const arm of [p.arms.L, p.arms.R]) arm.fore.material = arm.elbow.material = skin;
      // la falda: con vuelo, de la cintura a media pierna, con su bastilla y un cinto
      const skirt = new THREE.Group();
      skirt.position.y = 0.06;
      p.torso.add(skirt);
      const prof = [[0.15, 0.02], [0.17, -0.04], [0.2, -0.16], [0.24, -0.32], [0.27, -0.46], [0.28, -0.52]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(); // de abajo hacia arriba: la tela por fuera
      add(skirt, new THREE.LatheGeometry(prof, 28), tone(dress), [1, 1, 0.85]);
      add(skirt, new THREE.TorusGeometry(0.28, 0.012, 6, 28), WHITE, [1, 1, 0.85], [0, -0.52, 0], [Math.PI / 2, 0, 0]);
      add(skirt, GEO.cyl, WHITE, [0.14, 0.035, 0.12], [0, 0.0, 0]);
      p.skirt = skirt;
      p.tL = V();
      p.tR = V();
      p.restL = V(0.26, 0.08, 0.08);
      p.restR = V(-0.26, 0.08, 0.08);
      m.parts.pair = p;
      m.spinOn = false;
    },
    pose(m, s, k) {
      const p = m.parts.pair;
      const b = s.beat;
      const dk = m.danceK;
      // la vuelta: en los pulsos 12 y 13 de cada 16 ella gira entera bajo la mano de él
      const ph = ((b % 16) + 16) % 16;
      if (ph < 11) m.spinOn = dk > 0.8;
      const spin = m.spinOn && ph >= 12 && ph < 14 ? smooth((ph - 12) / 2) : 0;
      const up = m.spinOn ? Math.sin(Math.PI * clamp((ph - 11.3) / 3.4, 0, 1)) : 0;
      p.root.rotation.y = Math.PI + TAU * spin;
      // la falda se abre en la vuelta y se mece con el paso
      const flare = 1 + 0.22 * Math.sin(Math.PI * spin);
      p.skirt.scale.set(flare, 1 - 0.06 * (flare - 1), flare);
      p.skirt.rotation.y = 0.25 * Math.sin((Math.PI * b) / 2) * dk;
      // abiertos (cumbias): de las dos manos, a la altura de la cintura. Cerrados (banda, bachata):
      // él con la izquierda toma la de ella y la derecha en su cintura. En la vuelta, la mano arriba.
      const open = m.dance === 'cumbia' || m.dance === 'rebajada';
      m.tL.set(0.18, open ? 0.3 : 0.36, open ? 0.23 : 0.25).lerp(_w.set(0.1, 0.82, 0.32), up).lerp(m.restL, 1 - k);
      if (open) m.tR.set(-0.17, 0.3, 0.23).lerp(m.restR, 1 - k * (1 - up));
      else m.tR.set(-0.12, 0.33, 0.34).lerp(m.restR, 1 - k * (1 - up));
      // ella baila el mismo paso en espejo (frente a frente)
      const d = danceAt(m.dance || 'cumbia', b);
      const a = dk * 1.3;
      const dx = -d.dx * a;
      const dy = d.dy * a;
      for (const leg of p.legs) {
        const fo = leg.sx > 0 ? d.fR : d.fL; // en espejo: su izquierda es la derecha de él
        _f.set(leg.sx * 0.11 - fo.x * a, 0.06 + fo.y * a, -fo.z * a);
        leg.H.set(leg.sx * 0.09 + dx, p.hipY + dy, 0);
        solveLeg(leg, _f);
      }
      p.torso.position.set(dx, p.hipY + dy, 0);
      p.torso.rotation.set(d.ln * a, d.tw * a, -d.tl * a);
      p.head.rotation.set(0.06, 0, -0.08 * Math.sin((Math.PI * b) / 2) * dk);
      // ella: la derecha con la de él (arriba en la vuelta) y la izquierda en su hombro
      p.tR.set(-0.18, open ? 0.3 : 0.36, open ? 0.22 : 0.21).lerp(_w.set(-0.1, 0.82, 0.14), up).lerp(p.restR, 1 - k);
      if (open) p.tL.set(0.17, 0.3, 0.22).lerp(p.restL, Math.max(up, 1 - k));
      else p.tL.set(0.2, 0.5, 0.4).lerp(_w.set(0.32, 0.3, 0.04), up).lerp(p.restL, 1 - k);
      solveArm(p.arms.L, p.tL);
      solveArm(p.arms.R, p.tR);
    },
  },

  // Piano de cola, como en un concierto: quien toca queda de perfil (turn gira su lugar) y el
  // público ve el lado curvo con la tapa abierta, el arpa dorada adentro y el atril.
  piano: {
    seated: true,
    turn: 1.15,
    build(m) {
      const r = new THREE.Group(); // todo el piano (se esconde cuando la cámara se acerca al que regaña)
      m.root.add(r);
      m.parts.piano = r;
      const shape = new THREE.Shape();
      shape.moveTo(-0.5, 0);
      shape.lineTo(0.5, 0);
      shape.lineTo(0.5, 0.5);
      shape.bezierCurveTo(0.5, 1.02, 0.3, 1.16, 0.08, 1.16);
      shape.bezierCurveTo(-0.16, 1.16, -0.26, 0.86, -0.34, 0.62);
      shape.bezierCurveTo(-0.4, 0.46, -0.5, 0.42, -0.5, 0.3);
      shape.lineTo(-0.5, 0);
      const flat = [Math.PI / 2, 0, 0]; // la figura se dibuja en el piso y se levanta
      add(r, new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false, curveSegments: 14 }), BLACK, 1, [0, 0.8, 0.5], flat);
      // el arpa (la placa dorada) que se ve con la tapa abierta
      add(r, new THREE.ShapeGeometry(shape, 14), tone('#c9a24a'), [0.84, 0.84, 1], [0.03, 0.803, 0.56], [-Math.PI / 2, 0, 0]);
      // la tapa, abierta del lado curvo y sostenida por su vara
      const lid = new THREE.Group();
      lid.position.set(0.5, 0.8, 0.5);
      lid.rotation.z = -0.62;
      r.add(lid);
      add(lid, new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false, curveSegments: 14 }), BLACK, 1, [-0.5, 0.02, 0], flat);
      rod(r, DARK, 0.012, [-0.3, 0.8, 0.95], [-0.22, 1.28, 0.95]);
      // teclado y atril
      add(r, GEO.box, BLACK, [1.0, 0.1, 0.2], [0, 0.66, 0.4]);
      add(r, GEO.plane, KEYS, [0.92, 0.15, 1], [0, 0.712, 0.4], [-Math.PI / 2, 0, 0]);
      for (const sx of [-1, 1]) add(r, GEO.box, BLACK, [0.04, 0.08, 0.2], [sx * 0.48, 0.74, 0.4]);
      add(r, GEO.box, BLACK, [0.5, 0.2, 0.018], [0, 0.9, 0.53], [0.28, 0, 0]);
      add(r, GEO.plane, WHITE, [0.34, 0.15, 1], [0, 0.905, 0.515], [0.28, Math.PI, 0]);
      // patas y pedales
      for (const [x, z] of [[0.42, 0.62], [-0.42, 0.62], [0.1, 1.5]]) rod(r, BLACK, 0.035, [x, 0.6, z], [x, 0, z]);
      rod(r, DARK, 0.02, [0, 0.6, 0.52], [0, 0.06, 0.5]);
      add(r, GEO.box, tone('#c9a24a'), [0.16, 0.02, 0.08], [0, 0.03, 0.46]);
    },
    pose(m, s, k) {
      // la izquierda (graves) y la derecha (melodía) recorren el teclado
      const fast = m.spec.style === 'triplets' ? 3 : 2;
      strike(m, 'L', 0.24 + 0.08 * wave(s.beat, 0.25), 0.75 + 0.05 * arc(s.beat, 1), 0.38, 0, k);
      strike(m, 'R', -0.2 + 0.1 * wave(s.beat, 0.5, 0.25), 0.75 + 0.05 * arc(s.beat, fast, 0.5), 0.38, 0, k);
    },
  },
};

// ---------- humor ----------
// Gestos cuando te equivocas seguido. Cada uno pone las manos (espacio del torso) y devuelve
// hacia dónde mira la cabeza. Mientras hacen un gesto, dejan de tocar.
const GESTURES = {
  // una mano a la cara
  facepalm(m, s) {
    m.gL.copy(m.restL);
    m.gR.set(-0.02, 0.79, 0.17);
    return [0.32, 0.08 * Math.sin(s.now / 260 + m.seed), 0.12];
  },
  // las dos manos tapando la cara
  cover(m, s) {
    const sh = 0.012 * Math.sin(s.now / 95 + m.seed);
    m.gL.set(0.055 + sh, 0.79, 0.16);
    m.gR.set(-0.055 + sh, 0.79, 0.16);
    return [0.38, 0.12 * Math.sin(s.now / 330 + m.seed), 0];
  },
  // brazos cruzados, mirando para otro lado
  arms(m) {
    m.gL.set(-0.11, 0.36, 0.2);
    m.gR.set(0.11, 0.33, 0.21);
    return [-0.12, 0.5 * m.side, 0.06 * m.side];
  },
  // manos en la cintura, diciendo que no con la cabeza
  hips(m, s) {
    m.gL.set(0.2, 0.06, 0.04);
    m.gR.set(-0.2, 0.06, 0.04);
    return [-0.05, 0.38 * Math.sin(s.now / 160), 0];
  },
  // pisotones de coraje
  stomp(m, s) {
    m.gL.set(0.13, 0.42 + 0.05 * Math.sin(s.now / 80), 0.22);
    m.gR.set(-0.13, 0.42 + 0.05 * Math.sin(s.now / 80 + 1.5), 0.22);
    return [0.12, 0.1 * Math.sin(s.now / 120), 0];
  },
  // avienta el instrumento: toma vuelo, suelta, y se queda de brazos cruzados
  throw(m, s) {
    const t = s.now - m.gestureAt;
    if (t < 380) {
      m.gL.set(0.25, 0.45, 0.15);
      m.gR.set(-0.14, 1.02, -0.1);
      return [-0.2, 0, 0];
    }
    if (t < 900) {
      m.gL.set(0.25, 0.3, 0.1);
      m.gR.set(-0.08, 0.38, 0.42);
      return [0.15, 0, 0];
    }
    return GESTURES.arms(m, s);
  },
  // festejo: brazos arriba
  cheer(m, s) {
    const b = 0.06 * Math.sin(s.now / 110);
    m.gL.set(0.3, 1.02 + b, 0.08);
    m.gR.set(-0.3, 1.02 - b, 0.08);
    return [-0.25, 0, 0];
  },
  // se va enojado: puños, braceo fuerte, la cabeza por delante
  storm(m) {
    const w = Math.sin(m.step);
    m.gL.set(0.21, 0.12 + 0.05 * Math.abs(w), 0.06 - 0.17 * w);
    m.gR.set(-0.21, 0.12 + 0.05 * Math.abs(w), 0.06 + 0.17 * w);
    return [0.05, 0, 0];
  },
  // se va triste: casi no mueve los brazos, mira al piso
  mope(m) {
    const w = Math.sin(m.step);
    m.gL.set(0.22, 0.02, 0.02 - 0.06 * w);
    m.gR.set(-0.22, 0.02, 0.02 + 0.06 * w);
    return [0.42, 0, 0.05];
  },
  // regresa caminando, tranquilo
  walk(m) {
    const w = Math.sin(m.step);
    m.gL.set(0.22, 0.06, 0.04 - 0.11 * w);
    m.gR.set(-0.22, 0.06, 0.04 + 0.11 * w);
    return [0.08, 0, 0];
  },
  // arma la escalerita a martillazos
  hammer(m, s) {
    const hit = Math.abs(Math.sin(s.now / 120));
    m.gL.set(0.1, 0.14, 0.36);
    m.gR.set(-0.12, 0.18 + 0.32 * hit, 0.38);
    return [0.5, 0, 0];
  },
  // sube agarrado de los lados de la escalera
  climb(m) {
    const a = Math.sin(m.climbPh || 0);
    m.gL.set(0.24, 0.58 + 0.12 * a, 0.3);
    m.gR.set(-0.24, 0.58 - 0.12 * a, 0.3);
    return [0.25, 0, 0];
  },
  // te señala moviendo el dedo, con la otra mano en la cintura
  scold(m, s) {
    const wag = Math.sin(s.now / 85);
    m.gL.set(0.2, 0.06, 0.04);
    m.gR.set(-0.1 + 0.05 * wag, 0.64, 0.42);
    return [0.05 + 0.04 * Math.sin(s.now / 230), 0.1 * Math.sin(s.now / 300), 0.08 * wag];
  },
  // te apunta directo
  point(m, s) {
    m.gL.set(0.2, 0.06, 0.04);
    m.gR.set(-0.04, 0.6 + 0.02 * Math.sin(s.now / 140), 0.5);
    return [0, 0, 0];
  },
  // brazos abiertos: "¿qué te pasa?"
  shrug(m, s) {
    const b = 0.04 * Math.sin(s.now / 160);
    m.gL.set(0.38, 0.34 + b, 0.2);
    m.gR.set(-0.38, 0.34 - b, 0.2);
    return [-0.12, 0, 0.12 * Math.sin(s.now / 400)];
  },
};

// ---------- la escalerita (easter egg) ----------
// Escalera de tijera: se sube por las patas de atrás (lejos de la cámara), de frente a ti.
const LADDER_H = 1.05;
const RUNGS = [0.27, 0.53, 0.79];
const rungZ = (h) => -0.42 + 0.34 * (h / LADDER_H);
function makeLadder() {
  const g = new THREE.Group();
  const legs = [];
  const leg = (a, b) => {
    const p = new THREE.Group();
    p.position.set(...a);
    g.add(p);
    rod(p, WOOD, 0.026, [0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    p.scale.setScalar(0.01);
    legs.push(p);
  };
  for (const sx of [-1, 1]) {
    leg([sx * 0.33, 0, -0.42], [sx * 0.27, LADDER_H, -0.08]);
    leg([sx * 0.33, 0, 0.42], [sx * 0.27, LADDER_H, 0.08]);
  }
  const parts = RUNGS.map((h) => add(g, GEO.box, WOOD, [0.66 - 0.12 * (h / LADDER_H), 0.035, 0.07], [0, h, rungZ(h)]));
  parts.push(add(g, GEO.box, DARK, [0.66, 0.06, 0.32], [0, LADDER_H, 0]));
  parts.forEach((x) => {
    x.userData.s = x.scale.clone();
    x.visible = false;
  });
  g.userData = { legs, parts };
  return g;
}
const smooth = (t) => t * t * (3 - 2 * t);

// ---------- el limpiavidrios ----------
// Baja colgado en su andamio por "fuera del vidrio" (la capa de encima) y repara las grietas.
const JAN_D = 17; // a qué distancia de la cámara cuelga (más lejos = más chico)
function makeJanitor() {
  const g = new THREE.Group();
  const rig = new THREE.Group(); // andamio + persona: se mece junto
  g.add(rig);
  add(rig, GEO.box, DARK, [1.6, 0.07, 0.5], [0, 0, 0]);
  for (const sx of [-1, 1]) {
    rod(rig, METAL, 0.022, [sx * 0.78, 0, 0.22], [sx * 0.78, 1.0, 0.22]);
    rod(rig, METAL, 0.022, [sx * 0.78, 0, -0.22], [sx * 0.78, 1.0, -0.22]);
    rod(rig, METAL, 0.022, [sx * 0.78, 1.0, -0.22], [sx * 0.78, 1.0, 0.22]);
    rod(rig, BLACK, 0.012, [sx * 0.78, 1.0, 0], [sx * 0.78, 14, 0]); // cuerdas hasta arriba
  }
  rod(rig, METAL, 0.022, [-0.78, 0.95, 0.22], [0.78, 0.95, 0.22]);
  rod(rig, METAL, 0.022, [-0.78, 0.5, 0.22], [0.78, 0.5, 0.22]);
  const person = makePerson({ seated: false, dress: 'white', hair: 3, skin: '#9e6b45', coat: '#5b84b1' });
  person.root.position.set(0.2, 0.035, -0.02);
  rig.add(person.root);
  // gorra de trabajo
  add(person.head, GEO.bowl, DARK, [0.14, 0.11, 0.145], [0, 0.2, -0.005]);
  add(person.head, GEO.box, DARK, [0.2, 0.012, 0.12], [0, 0.205, 0.12]);
  // jalador (squeegee)
  const tool = addStick(person.arms.R.hand, 0.16);
  add(tool, GEO.box, BLACK, [0.28, 0.035, 0.03], [0, 0.17, 0]);
  return { g, rig, person, tool };
}

// ---------- mientras esperan su turno ----------
// Lo que hace cada quien cuando no le toca tocar. Lo elige su "mente" (Band.think).
const ACTS = {
  // mira alrededor
  look(m, s) {
    return [0.1, 0.55 * Math.sin(s.now / 1700 + m.seed), 0];
  },
  // sigue la batuta con la mirada (la cabeza la pone la atención)
  watch() {
    return [0.04, 0, 0];
  },
  // platica con el de al lado; el que habla mueve la mano
  chat(m, s) {
    if (m.talking) m.gR.set(-0.2, 0.32 + 0.07 * Math.sin(s.now / 140 + m.seed), 0.26);
    else m.gR.copy(m.restR);
    m.gL.copy(m.restL);
    return [0.02 + (m.talking ? 0 : 0.06 * Math.abs(Math.sin(s.now / 300))), 0, 0.08 * Math.sin(s.now / 500)];
  },
  // revisa el celular
  phone(m, s) {
    const scroll = 0.01 * Math.sin(s.now / 240);
    m.gL.set(0.05, 0.36, 0.25);
    m.gR.set(-0.05, 0.37 + scroll, 0.26);
    return [0.45, 0.04 * Math.sin(s.now / 900), 0];
  },
  // bosteza y se estira
  yawn(m, s) {
    const t = (s.now - m.actAt) / 2200;
    const up = Math.sin(Math.PI * clamp(t * 1.3, 0, 1));
    m.gL.set(0.26 * up + m.restL.x * (1 - up), 0.08 + 0.95 * up, 0.04);
    m.gR.set(-0.26 * up + m.restR.x * (1 - up), 0.08 + 0.95 * up, 0.04);
    return [-0.4 * up, 0, 0.1 * up * m.side];
  },
  // marca el ritmo con el pie y los dedos
  tap(m, s) {
    m.gL.copy(m.restL);
    m.gR.copy(m.restR);
    m.gR.y += 0.03 * arc(s.beat, 2);
    return [0.07 * Math.sin(TAU * s.beat), 0.15 * m.side, 0];
  },
};

const _w = V();
const _f = V();
const _hp = V();
const _q = new THREE.Quaternion();
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- un músico ----------
class Musician {
  constructor(spec, index, dress, songId) {
    this.spec = spec;
    this.index = index;
    this.kind = KINDS[spec.kind];
    this.layer = spec.always ? 0 : spec.layer || 0; // always: toca desde el principio (piano solo)
    this.seed = index * 7.31 + 1.7;
    // carácter: qué tan enojón, qué tan inquieto (de 0 a 1, fijo para cada lugar)
    this.temper = Math.abs((Math.sin(index * 12.9898 + 4.1) * 43758.5453) % 1);
    this.restless = Math.abs((Math.sin(index * 78.233 + 1.3) * 12345.678) % 1);
    this.side = index % 2 ? 1 : -1;
    const outfit = spec.dress || dress;
    Object.assign(this, makePerson({ seated: this.kind.seated, dress: outfit, hair: (index * 5 + 2) % 4, ...lookFor(songId, index, outfit) }));
    this.parts = {};
    this.play = 0;
    this.tL = V();
    this.tR = V();
    this.gL = V();
    this.gR = V();
    this.restL = this.kind.seated ? V(0.15, 0.05, 0.3) : V(0.26, 0.08, 0.08);
    this.restR = this.kind.seated ? V(-0.15, 0.05, 0.3) : V(-0.26, 0.08, 0.08);
    this.torsoInv = new THREE.Matrix4();
    this.gesture = null;
    this.lastGesture = null;
    this.gestureAt = 0;
    this.gest = 0;
    this.anger = 0;
    this.thrown = null;
    this.blinkAt = performance.now() + 800 + Math.random() * 3000;
    // dónde está: seat (en su lugar), solo (pasó al frente), out (se va), gone (se fue), in (regresa)
    this.mode = 'seat';
    this.pos = V();
    this.path = [];
    this.facing = 0;
    this.heading = 0;
    this.step = 0;
    this.stand = this.kind.seated ? 0 : 1;
    this.leaveAngry = false;
    this.exitL = V();
    // mente: lo que hace mientras espera, aburrimiento, a quién mira
    this.act = null;
    this.actAt = 0;
    this.actUntil = performance.now() + 1000 + Math.random() * 2500;
    this.actK = 0;
    this.boredom = Math.random() * 0.3;
    this.partner = null;
    this.talking = false;
    this.att = { target: V(), until: 0, w: 0, k: 0 };
    this.glareUntil = 0;
    this.surpriseAt = -1e9;
    this.mouthOpen = 0;
    this.phone = add(this.arms.R.hand, GEO.box, BLACK, [0.055, 0.095, 0.012], [0.03, 0.01, 0.02]);
    this.phone.visible = false;
    // martillo para armar la escalerita
    this.hammer = addStick(this.arms.R.hand, 0.2);
    add(this.hammer, GEO.box, METAL, [0.1, 0.045, 0.045], [0, 0.2, 0]);
    this.hammer.visible = false;
    this.talk = 0; // boca abierta por la voz (0..1)
    this.lift = 0; // altura extra (subido en la escalera)
    this.feet = null; // pies puestos a mano (subiendo la escalera)
    this.songId = songId;
    this.outfit = outfit;
    this.dance = DANCE[songId] || null; // cómo baila mientras toca de pie
    if (this.dance === 'cumbia' && songId === 'rebajada') this.dance = 'rebajada';
    if (this.dance === 'banda' && spec.kind === 'tuba') this.dance = 'tuba';
    this.danceK = 0;
    this.pairAng = 0; // la pareja: cuánto ha girado
    this.pairPh = null;
    this.kind.build(this);
  }

  get present() {
    return this.mode === 'seat' || this.mode === 'solo';
  }

  // Está en su lugar, con su instrumento y no está enojado ni distraído: su instrumento suena.
  get playing() {
    return this.present && !this.thrown && (!this.gesture || this.gesture === 'cheer');
  }

  // Los que tocan sentados se levantan hacia adelante: el cuerpo queda corrido esto en z.
  get zOff() {
    return this.kind.seated ? 0.38 * this.stand : 0;
  }

  // Lo que puede aventar: el instrumento que sostiene, o el arco, una baqueta o una maraca.
  throwable() {
    const p = this.parts;
    if (p.inst && p.inst.parent === this.torso) return p.inst;
    return p.bow || (p.sticks && p.sticks[1]) || p.maraca || null;
  }

  holdsInstrument() {
    const p = this.parts;
    return !!(p.inst && p.inst.parent === this.torso && !this.thrown);
  }

  setGesture(g, now) {
    if (g === this.gesture) return;
    if (this.gesture) this.lastGesture = this.gesture;
    this.gesture = g;
    this.gestureAt = now;
    if (g) this.lastGesture = g;
    if (g === 'throw') this.gest = 1;
  }

  // Voltea a ver algo (posición del mundo) un rato.
  attend(pos, ms, w = 1, now = performance.now()) {
    if (!pos) return;
    this.att.target.copy(pos);
    this.att.until = now + ms;
    this.att.w = w;
  }

  // Suelta el objeto en el mundo (conserva dónde estaba) para que la banda lo haga volar.
  launch(world, now) {
    const item = this.throwable();
    if (!item || this.thrown) return null;
    this.thrown = {
      item,
      parent: item.parent,
      pos: item.position.clone(),
      quat: item.quaternion.clone(),
      scale: item.scale.clone(),
      auto: item.matrixAutoUpdate,
      v: V(),
      w: V(),
      phase: 'carry',
      // los palos, arcos y la güira van a lo largo de y: acostados quedan con x = 90°
      axisY: item !== this.parts.inst || this.spec.kind === 'guira',
      at: now,
    };
    item.updateWorldMatrix(true, false);
    item.matrixAutoUpdate = true;
    world.attach(item);
    item.userData.flying = true;
    return this.thrown;
  }

  // Al volver la calma, recoge su instrumento.
  restore(now) {
    const th = this.thrown;
    if (!th) return;
    const { item } = th;
    th.parent.add(item);
    item.position.copy(th.pos);
    item.quaternion.copy(th.quat);
    item.scale.copy(th.scale);
    item.matrixAutoUpdate = th.auto;
    item.visible = true;
    item.userData.flying = false;
    item.userData.popAt = now;
    if (!th.auto) item.updateMatrix();
    else {
      // los objetos de la mano (arco, baqueta) también aparecen con un "pop"
      item.scale.multiplyScalar(0.01);
      th.pop = { item, scale: th.scale.clone(), at: now };
      this.pops = this.pops || [];
      this.pops.push(th.pop);
    }
    this.thrown = null;
  }

  // Se va del escenario (exit = punto de salida en el espacio de su lugar).
  leave(exit, angry, now) {
    if (!this.present) return;
    this.exitL.copy(exit);
    this.mode = 'out';
    this.soloBack = false;
    this.leaveAngry = angry;
    this.path = [exit.clone()];
    this.act = null;
    this.setGesture(angry ? 'storm' : 'mope', now);
  }

  // Regresa caminando desde donde salió.
  comeBack(now) {
    if (this.mode !== 'gone' && this.mode !== 'out') return;
    if (this.mode === 'gone') this.pos.copy(this.exitL);
    this.body.visible = true;
    this.mode = 'in';
    this.path = [V()];
    this.setGesture('walk', now);
  }

  // Pasa al frente a lucirse (solo los que cargan su instrumento y tocan de pie).
  solo(now) {
    if (this.mode !== 'seat' || this.kind.seated || !this.holdsInstrument()) return false;
    this.mode = 'solo';
    this.soloBack = false;
    this.path = [V(0, 0, 0.7)];
    this.soloUntil = now + 3400;
    return true;
  }

  arrive(now) {
    if (this.mode === 'lecture') this.lecArrived = true;
    else if (this.mode === 'out') {
      this.mode = 'gone';
      this.body.visible = false;
    } else if (this.mode === 'in') {
      this.mode = 'seat';
      this.setGesture(null, now);
      this.restore(now);
    } else if (this.mode === 'solo' && this.soloBack) {
      this.mode = 'seat';
      this.soloBack = false;
    }
  }

  // Camina por su ruta. Devuelve la velocidad (0 si está quieto).
  walk(dt, now) {
    const seatedKind = this.kind.seated;
    if (seatedKind) this.stand += ((this.mode === 'seat' ? 0 : 1) - this.stand) * Math.min(1, dt * 4);
    if (this.mode === 'solo' && !this.path.length && !this.soloBack && now > this.soloUntil) {
      this.soloBack = true;
      this.path = [V()];
    }
    let speed = 0;
    const target = this.path[0];
    if (target && (!seatedKind || this.stand > 0.85)) {
      _w.subVectors(target, this.pos);
      _w.y = 0;
      const d = _w.length();
      const v = this.mode === 'out' ? (this.leaveAngry ? 2.1 : 1.1) : this.mode === 'solo' ? 0.9 : 1.7;
      if (d < 0.03) {
        this.path.shift();
        if (!this.path.length) this.arrive(now);
      } else {
        this.pos.addScaledVector(_w, Math.min(d, v * dt) / d);
        speed = v;
        if (this.mode !== 'solo') this.heading = Math.atan2(_w.x, _w.z);
      }
    } else if (this.present) this.heading = 0;
    this.facing += wrapAngle(this.heading - this.facing) * Math.min(1, dt * 9);
    // paso: una zancada de ~0.6 por cada medio ciclo; quieto, los pies se juntan
    if (speed) this.step += speed * dt * 5.2;
    else this.step += (Math.round(this.step / Math.PI) * Math.PI - this.step) * Math.min(1, dt * 8);
    return speed;
  }

  update(s) {
    const { now, dt } = s;
    const present = this.present;
    const busy = !present || (this.gesture && this.gesture !== 'cheer');
    let want = s.over || busy ? 0 : this.layer <= s.layers || (this.layer === 1 && s.sour) ? 1 : 0;
    // la pareja no baila siempre: descansa una de cada tres frases de 8 compases
    if (this.spec.kind === 'pareja' && Math.floor(s.beat / 32 + this.index * 0.37) % 3 === 2) want = 0;
    this.play += (want - this.play) * Math.min(1, dt * 3.5);
    const k = this.play;
    const b = s.beat + this.seed * 0.003;
    const groove = Math.abs(Math.sin(Math.PI * b));
    const solo = this.mode === 'solo';
    const big = (this.spec.kind === 'dancer' || this.spec.kind === 'dj' ? 2.2 : 1) * (solo ? 2.2 : 1);
    this.boredom = k > 0.5 ? 0 : Math.min(1, this.boredom + dt * (0.02 + 0.04 * this.restless));
    if (this.pops) {
      this.pops = this.pops.filter((p) => {
        const t = clamp((now - p.at) / 320, 0, 1);
        p.item.scale.copy(p.scale).multiplyScalar(Math.max(0.01, Math.sin((t * Math.PI) / 2) * (1 + 0.25 * Math.sin(t * Math.PI))));
        return t < 1;
      });
    }

    // caminar (levantarse de la silla, irse, regresar, pasar al frente)
    const speed = this.walk(dt, now);
    const seatedKind = this.kind.seated;
    const hip = seatedKind ? 0.5 + 0.4 * this.stand : this.hipY;
    // baile: solo de pie, en su lugar, tocando y sin gesto
    const canDance = this.dance && present && !seatedKind && !speed && !this.feet && !busy;
    this.danceK += ((canDance ? k : 0) - this.danceK) * Math.min(1, dt * 3);
    const dn = this.danceK > 0.001 ? danceAt(this.dance, s.beat + this.seed * 0.003) : null;
    const da = this.danceK * (this.spec.kind === 'dancer' ? 1.5 : 1);
    const ddx = dn ? dn.dx * da : 0;
    const ddy = dn ? dn.dy * da : 0;

    // gesto: entra rápido y sale despacio
    this.gest += ((this.gesture ? 1 : 0) - this.gest) * Math.min(1, dt * (this.gesture ? 6 : 2.5));
    const gname = this.gesture || this.lastGesture;
    const gk = gname ? this.gest : 0;
    const shouting = this.gesture === 'stomp' || this.gesture === 'throw' || this.gesture === 'hips' || this.gesture === 'storm';
    const angry = shouting || this.gesture === 'arms' || now < this.glareUntil;
    this.anger += ((angry ? 1 : this.gesture === 'cover' || this.gesture === 'facepalm' || this.gesture === 'mope' ? -1 : 0) - this.anger) * Math.min(1, dt * 4);

    // lo que hace mientras espera (solo si está en su lugar, sin gesto y sin tocar)
    const idle = present && !this.gesture && k < 0.3 && !s.over;
    if (!idle) this.act = null;
    this.actK += ((this.act ? 1 : 0) - this.actK) * Math.min(1, dt * 4);
    this.phone.visible = this.act === 'phone' && this.actK > 0.35;

    // brinco al acertar (en ola) y más alto al festejar
    const hopT = (now - s.goodAt - this.index * 45) / 380;
    let hop = present && hopT > 0 && hopT < 1 ? Math.sin(Math.PI * hopT) * 0.09 * (0.4 + 0.6 * k) : 0;
    const cheerT = (now - s.cheerAt - this.index * 60) / 1300;
    if (present && cheerT > 0 && cheerT < 1) hop = Math.max(hop, Math.abs(Math.sin(cheerT * Math.PI * 3)) * 0.14);
    if (this.gesture === 'stomp') hop += 0.035 * Math.abs(Math.sin(now / 120)) * gk;
    const surprised = now - this.surpriseAt < 900;
    if (surprised) hop = Math.max(hop, Math.sin(Math.PI * clamp((now - this.surpriseAt) / 300, 0, 1)) * 0.06);
    if (seatedKind && this.stand < 0.5) hop *= 0.3;
    const bob = speed ? 0.024 * Math.abs(Math.sin(this.step)) : 0;
    // en electrónica, con la racha máxima, los bailarines brincan en cada pulso
    const jump = this.dance === 'electro' && this.spec.kind === 'dancer' && s.layers >= 3 ? 0.07 * Math.abs(Math.sin(Math.PI * b)) * this.danceK : 0;
    this.body.position.set(this.pos.x, hop + bob + jump + this.lift, this.pos.z + this.zOff);
    let pairY = 0;
    if (this.spec.kind === 'pareja') {
      // gira con el compás mientras baila; si deja de bailar, regresa poco a poco a de frente
      const ph = coupleTurns(this.dance, s.beat);
      if (this.pairPh !== null) this.pairAng += clamp(ph - this.pairPh, 0, 1) * this.danceK;
      this.pairPh = ph;
      if (this.danceK < 0.5) this.pairAng += (Math.round(this.pairAng / TAU) * TAU - this.pairAng) * Math.min(1, dt * 1.5);
      pairY = this.pairAng + 0.3 * Math.sin((Math.PI * b) / 4) * this.danceK; // y se mece
      // el centro del giro es el punto entre los dos (ella está 0.46 al frente de él)
      const r = 0.23;
      this.body.position.x += r * (Math.sin(this.facing) - Math.sin(this.facing + pairY));
      this.body.position.z += r * (Math.cos(this.facing) - Math.cos(this.facing + pairY));
    }
    this.body.rotation.y = this.facing + (this.spec.kind === 'dancer' && present ? 0.35 * Math.sin((Math.PI * b) / 2) * k : 0) + pairY;
    this.body.updateMatrix();

    // piernas: sentado, de pie, caminando o marcando el ritmo con el pie
    const tapping = this.act === 'tap' ? this.actK : 0;
    for (const leg of this.legs) {
      const ph = this.step + (leg.sx > 0 ? 0 : Math.PI);
      _f.set(leg.sx * 0.11, 0.06 + (speed ? 0.075 * Math.max(0, Math.cos(ph)) : 0), 0.15 * Math.sin(ph));
      if (seatedKind && this.stand < 0.999) _f.lerpVectors(leg.seatFoot, _f, this.stand);
      if (this.feet) _f.copy(this.feet[leg.sx > 0 ? 1 : 0]);
      if (tapping && leg.sx < 0) _f.y += 0.035 * arc(s.beat, 1) * tapping;
      if (dn) _f.addScaledVector(leg.sx > 0 ? dn.fL : dn.fR, da);
      leg.H.set(leg.sx * 0.09 + ddx, hip + ddy, 0);
      solveLeg(leg, _f);
    }

    // torso: rebote, balanceo, sobresalto al fallar, desánimo si se detiene
    const flinch = present ? Math.exp(-Math.max(0, now - s.badAt) / 260) : 0;
    let lean = 0.04 * k * groove * big - 0.18 * flinch * Math.max(k, 0.4) + (s.over && present ? 0.12 : 0);
    if (gname === 'cover' || gname === 'facepalm') lean += 0.14 * gk;
    if (speed) lean += this.leaveAngry && this.mode === 'out' ? 0.14 : this.mode === 'out' ? 0.2 : 0.06;
    if (this.feet) lean += 0.1;
    if (seatedKind) lean += 0.35 * Math.sin(Math.PI * this.stand); // se inclina para levantarse
    if (surprised) lean -= 0.12 * Math.exp(-(now - this.surpriseAt) / 400);
    let sway = 0.035 * k * big * Math.sin((Math.PI * b) / 2);
    if (s.sour && k > 0.5) {
      const culprit = (this.index * 3) % 4 === 1;
      sway += (culprit ? 0.08 : 0.025) * Math.sin(now / (culprit ? 70 : 140) + this.seed);
    }
    if (this.gesture === 'stomp') sway += 0.06 * Math.sin(now / 90) * gk;
    if (speed) sway += 0.04 * Math.sin(this.step);
    this.torso.position.set(ddx, hip + 0.012 * k * groove * big + ddy, 0);
    this.torso.rotation.set(lean + (dn ? dn.ln * da : 0), dn ? dn.tw * da : 0, sway + (dn ? dn.tl * da : 0));
    this.torso.updateMatrix();
    this.torsoInv.copy(this.body.matrix).multiply(this.torso.matrix).invert();

    // cabeza: asiente con el pulso; si desafinan, se miran; si esperan su turno, miran alrededor
    let hx = 0.09 * k * big * Math.sin(TAU * b) + (dn ? dn.hn * da : 0);
    let hy = 0;
    let hz = 0;
    if (s.sour && k > 0.5) {
      hy = 0.35 * Math.sin(now / 400 + this.seed);
      hz = 0.2 * Math.sin(now / 300 + this.seed * 2);
    } else if (k < 0.5 && !gname && !this.act) {
      hx += 0.12;
      hy = 0.25 * Math.sin(now / 1900 + this.seed);
    }
    if (s.over && !gname && present) {
      hx = 0.45;
      hz = 0.1;
    }

    this.kind.pose(this, s, k);

    if (this.actK > 0.001 && this.act && ACTS[this.act]) {
      const [ax, ay, az] = ACTS[this.act](this, s);
      this.tL.lerp(this.gL, this.actK);
      this.tR.lerp(this.gR, this.actK);
      hx += (ax - hx) * this.actK;
      hy += (ay - hy) * this.actK;
      hz += (az - hz) * this.actK;
    }
    if (gk > 0.001 && GESTURES[gname]) {
      const [gx, gy, gz] = GESTURES[gname](this, s);
      this.tL.lerp(this.gL, gk);
      this.tR.lerp(this.gR, gk);
      hx += (gx - hx) * gk;
      hy += (gy - hy) * gk;
      hz += (gz - hz) * gk;
    }

    // atención: voltea a ver algo (al que avienta, al que se va, a ti, a la batuta)
    const att = this.att;
    let aw = now < att.until ? att.w : 0;
    let target = att.target;
    if (!aw && s.pointerW && present && !this.gesture) {
      // mientras tocan, de reojo siguen la batuta; si esperan y "miran al director", del todo
      aw = this.act === 'watch' ? this.actK : 0.3 * k;
      target = s.pointerW;
    }
    att.k += (aw - att.k) * Math.min(1, dt * 6);
    if (att.k > 0.01) {
      this.head.getWorldPosition(_hp);
      _w.subVectors(target, _hp);
      const yawW = Math.atan2(_w.x, _w.z);
      const yaw = clamp(wrapAngle(yawW - this.root.rotation.y - this.body.rotation.y), -1.3, 1.3);
      const pitch = clamp(Math.atan2(-_w.y, Math.hypot(_w.x, _w.z)), -0.5, 0.6);
      hx += (pitch - hx) * att.k;
      hy += (yaw - hy) * att.k;
    }
    this.head.rotation.set(hx, hy, hz);
    solveArm(this.arms.L, this.tL);
    solveArm(this.arms.R, this.tR);

    // parpadeo y cejas (enojo: puntas hacia abajo; pena: hacia arriba)
    let blink = 1;
    if (now > this.blinkAt) {
      blink = 0.15;
      if (now > this.blinkAt + 120) this.blinkAt = now + 2000 + Math.random() * 3500;
    }
    if (surprised) blink = 1.5;
    const sleepy = this.act === 'yawn' ? 0.5 * this.actK : 0;
    const squint = 1 - 0.45 * Math.max(0, this.anger) - sleepy;
    for (const e of this.eyes) e.scale.y = 0.014 * blink * squint;
    this.brows[0].rotation.z = 0.55 * this.anger;
    this.brows[1].rotation.z = -0.55 * this.anger;
    this.brows[0].position.y = this.brows[1].position.y = 0.182 - 0.01 * Math.max(0, this.anger) + 0.012 * Math.max(0, -this.anger) + (surprised ? 0.012 : 0);

    // boca: grita, platica, bosteza, se sorprende
    let o = 0.05;
    if (shouting) o = 0.5 + 0.4 * Math.abs(Math.sin(now / 85 + this.seed));
    else if (this.act === 'chat' && this.talking) o = Math.max(0.05, 0.55 * Math.sin(now / 62 + this.seed));
    else if (this.act === 'yawn') o = Math.sin(Math.PI * clamp((now - this.actAt) / 2000, 0, 1)) * this.actK;
    else if (gname === 'cheer' && gk > 0.3) o = 0.65;
    else if (gname === 'cover' || gname === 'facepalm') o = 0.02;
    if (surprised) o = Math.max(o, 0.9);
    if (this.talk > 0.02) o = Math.max(0.08, this.talk);
    if (hopT > 0 && hopT < 1.4 && k > 0.5) o = Math.max(o, 0.35); // sonríe al acertar
    this.mouthOpen += (o - this.mouthOpen) * Math.min(1, dt * 18);
    this.mouth.scale.set(0.03 - 0.012 * this.mouthOpen, 0.005 + 0.024 * this.mouthOpen, 0.012);
  }
}

// ---------- la banda ----------
const _ndc = V();
const _bz2 = V();
function bezier(out, a, c, b, t) {
  const u = 1 - t;
  out.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(c, 2 * u * t).addScaledVector(b, t * t);
  return out;
}

export class Band {
  constructor(canvas) {
    this.canvas = canvas;
    this.layers = 0;
    this.sour = false;
    this.visible = false;
    this.over = false;
    this.members = [];
    this.bpm = 100;
    this.anchorBeat = 0;
    this.anchorAt = 0;
    this.goodAt = -1e9;
    this.badAt = -1e9;
    this.cheerAt = -1e9;
    this.mood = 0;
    this.flying = [];
    this.lastNow = 0;
    this.pointer = null;
    this.pointerW = V();
    this.throws = 0;
    this.onImpact = null; // (x, y) normalizados: dónde pegó el instrumento en la pantalla
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ok = true;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      console.warn('[batuta] sin WebGL: la banda no se dibuja', err);
      this.ok = false;
      return;
    }
    this.renderer.setClearColor(0xffffff, 0);
    this.effect = new OutlineEffect(this.renderer, { defaultThickness: 0.0042, defaultColor: [0, 0, 0] });
    this.scene = new THREE.Scene();
    this.addLights(this.scene);
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    this.camBase = { pos: V(0, 8.6, 33), look: V(0, 0.6, 0) };
    this.camLook = V();
    this.camera.position.copy(this.camBase.pos);
    this.camera.lookAt(this.camBase.look);
    this.lec = null;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.initFx();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  addLights(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-3, 7, 8);
    scene.add(sun);
  }

  // Segunda capa encima de la interfaz: ahí vuela lo que avientan contra la pantalla,
  // para que pase por delante de las preguntas "como si saliera de la pantalla".
  initFx() {
    const c = document.createElement('canvas');
    c.id = 'fxStage';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    this.fxCanvas = c;
    try {
      this.fxRenderer = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true });
      this.fxRenderer.setClearColor(0xffffff, 0);
      this.fxEffect = new OutlineEffect(this.fxRenderer, { defaultThickness: 0.0042, defaultColor: [0, 0, 0] });
      this.fxScene = new THREE.Scene();
      this.addLights(this.fxScene);
      this.fxItems = new THREE.Group();
      this.fxScene.add(this.fxItems);
    } catch {
      this.fxRenderer = null; // sin segunda capa: lo aventado vuela detrás de la interfaz
    }
    this.fxDirty = false;
    this.jan = null;
    if (this.fxRenderer) {
      this.jan = makeJanitor();
      this.jan.g.visible = false;
      this.fxScene.add(this.jan.g);
      Object.assign(this.jan, { phase: 'off', at: V(), from: V(), to: V(), t0: 0, work: null, talk: null, blink: 0 });
    }
  }

  resize() {
    if (!this.ok) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    if (this.fxRenderer) {
      this.fxRenderer.setPixelRatio(pr);
      this.fxRenderer.setSize(w, h, false);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camBase.pos);
    this.camera.lookAt(this.camBase.look);
    this.placeSeats();
    if (this.club) this.club.layout();
  }

  // Lugares en la pantalla (x, y de los pies). El primero de la lista (la melodía) va al centro,
  // debajo de la partitura; los demás forman una U alrededor de la respuesta de abajo.
  seats(n) {
    const SLOTS = [[0.5, 0.845], [0.22, 0.97], [0.78, 0.97], [0.35, 0.83], [0.65, 0.83], [0.08, 0.95], [0.92, 0.95], [0.15, 0.77], [0.85, 0.77]];
    return SLOTS.slice(0, n);
  }

  floorAt(sx, sy, out) {
    this.camera.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(sx * 2 - 1, -(sy * 2 - 1)), this.camera);
    ray.ray.intersectPlane(new THREE.Plane(UP, 0), out);
    return out;
  }

  placeSeats() {
    if (!this.members.length) return;
    const spots = this.seats(this.members.length);
    this.members.forEach((m, i) => {
      const [sx, sy] = m.spec.seat || spots[i]; // seat: un lugar a mano (el piano, que ocupa mucho)
      const p = this.floorAt(sx, sy, V());
      m.root.position.copy(p);
      // de frente a la cámara (el pianista, de perfil: su kind dice cuánto gira)
      m.root.rotation.y = Math.atan2(this.camera.position.x - p.x, this.camera.position.z - p.z) + (m.kind.turn || 0);
      m.root.updateMatrixWorld(true);
      // salida: por el lado de la pantalla que le queda más cerca
      m.exitW = this.floorAt(sx < 0.5 ? -0.25 : 1.25, Math.min(sy, 0.9), V());
    });
  }

  // Papeles de la orquesta que nadie está tocando ahora (se fueron, aventaron el instrumento,
  // se cruzaron de brazos...). La música los calla en el siguiente compás.
  silentRoles() {
    const owners = new Map();
    for (const m of this.members) for (const r of m.roles || []) owners.set(r, (owners.get(r) || false) || m.playing);
    const out = new Set();
    for (const [r, someone] of owners) if (!someone) out.add(r);
    return out;
  }

  setSong(song) {
    if (!this.ok) return;
    this.skipLecture();
    this.lec = null;
    if (this.club) this.club.dispose();
    this.club = null;
    this.group.clear();
    if (this.fxItems) this.fxItems.clear();
    this.janitorLeave(true);
    this.fxDirty = true;
    this.bpm = song.bpm;
    const spec = song.band || [];
    this.members = spec.map((sp, i) => new Musician(sp, i, song.dress || 'tux', song.id));
    this.members.forEach((m, i) => (m.roles = rolesFor(song, m.spec, i)));
    this.members.forEach((m) => this.group.add(m.root));
    // el antro (Neón y el dembow): pista de LED, luces robóticas, láseres, neón y bola de espejos
    if (CLUB[song.id]) {
      this.club = new Club(this, song.id);
      this.group.add(this.club.group);
    }
    this.placeSeats();
    this.layers = 0;
    this.sour = false;
    this.over = false;
    this.anchorBeat = 0;
    this.anchorAt = performance.now();
    this.goodAt = this.badAt = this.cheerAt = -1e9;
    this.mood = 0;
    this.flying = [];
    this.throws = 0;
    this.escalations = 0;
  }

  // Ánimo según tus errores: 0 tranquilos, 1 te voltean a ver, 2 algunos dejan de tocar,
  // 3 uno avienta su instrumento contra la pantalla y otro se va, 4 la orquesta se detuvo.
  setMood(level) {
    if (!this.ok || level === this.mood) return;
    const prev = this.mood;
    this.mood = level;
    const now = performance.now();
    const here = this.members.filter((m) => m.present);
    const angry = [...here].sort((a, b) => b.temper - a.temper);
    const cam = this.camera.position;

    if (level <= 1) {
      // calma: los que se fueron regresan (uno tras otro) y todos recogen lo que aventaron
      for (const m of this.members) {
        m.pendingLeave = false;
        m.pendingSend = null;
        if (m.present) {
          m.setGesture(null, now);
          m.restore(now);
        } else m.returnAt = now + 400 + Math.random() * 1400;
      }
      this.flying = this.flying.filter((f) => f.owner.thrown === f);
      // con el primer error, dos te voltean a ver feo
      if (level === 1 && prev === 0) {
        angry.slice(0, 2).forEach((m, i) => {
          m.attend(cam, 1600, 1, now + i * 150);
          m.glareUntil = now + 1600;
        });
      }
      return;
    }
    if (level === 2) {
      const n = Math.ceil(here.length / 3);
      angry.forEach((m, i) => {
        m.setGesture(i < n ? (i % 2 ? 'arms' : 'facepalm') : null, now);
        if (i >= n) {
          m.attend(cam, 1800, 1, now);
          m.glareUntil = now + 1800;
        }
      });
      return;
    }
    const pick = (list) => list.find((m) => !m.thrown && m.gesture !== 'throw' && m.throwable());
    if (level === 3) {
      const thrower = pick(angry);
      const leaver = angry.find((m) => m !== thrower && m.temper > 0.45);
      const n = Math.ceil(here.length * 0.6);
      angry.forEach((m, i) => {
        if (m === thrower) this.throwFrom(m, now, true);
        else if (m === leaver) this.sendOff(m, true, now, 700);
        else if (m.gesture !== 'throw') m.setGesture(i < n ? ['stomp', 'hips', 'facepalm', 'arms'][i % 4] : null, now);
      });
      return;
    }
    // se detuvo: alguien más avienta algo, dos se van (uno enojado, otro triste), los demás se tapan la cara
    const second = pick(angry);
    const goers = angry.filter((m) => m !== second && m.gesture !== 'throw').slice(0, 2);
    angry.forEach((m, i) => {
      if (m.gesture === 'throw') return;
      if (m === second) this.throwFrom(m, now, Math.random() < 0.6);
      else if (goers.includes(m)) this.sendOff(m, goers.indexOf(m) === 0, now, 900 + i * 300);
      else m.setGesture(i % 3 === 1 ? 'hips' : 'cover', now);
    });
  }

  // Sigues fallando y ya estaban enojados: otro avienta algo contra la pantalla o alguien más se va.
  escalate() {
    if (!this.ok) return;
    const now = performance.now();
    const here = this.members.filter((m) => m.present && !m.pendingLeave && !m.pendingSend && m.gesture !== 'throw');
    if (!here.length) return;
    const angry = [...here].sort((a, b) => b.temper - a.temper);
    const thrower = angry.find((m) => !m.thrown && m.throwable());
    if (thrower && (this.escalations % 2 === 0 || here.length < 3)) this.throwFrom(thrower, now, true);
    else {
      const goer = angry.find((m) => m !== thrower) || angry[0];
      this.sendOff(goer, goer.temper > 0.35, now, 0);
    }
    this.escalations += 1;
  }

  // screen = contra la pantalla (hacia ti); si no, al piso.
  throwFrom(m, now, screen = false) {
    m.setGesture('throw', now);
    const th = m.launch(this.group, now);
    if (!th) return;
    th.owner = m;
    th.screen = screen && !!this.fxRenderer && !this.reduced;
    this.flying.push(th);
    this.throws += 1;
    // los demás voltean a ver al que avienta
    m.root.getWorldPosition(_w);
    _w.y += 1.4;
    for (const o of this.members) if (o !== m && o.present) o.attend(_w, 900, 0.9, now);
  }

  // Suelta su instrumento (triste) para poder irse.
  dropFrom(m, now) {
    const th = m.launch(this.group, now);
    if (!th) return;
    th.owner = m;
    th.phase = 'air';
    th.v.set(m.side * 0.5, 1.2, 0.4);
    th.w.set(1.5, 0.5, 1.5);
    this.flying.push(th);
  }

  // Se va del escenario; si carga su instrumento, primero lo avienta (enojado) o lo deja (triste).
  sendOff(m, angry, now, delay = 0) {
    if (!m.present || m.pendingLeave) return;
    if (delay > 0) {
      m.pendingSend = { at: now + delay, angry };
      return;
    }
    let wait = 0;
    if (m.holdsInstrument()) {
      if (angry) {
        this.throwFrom(m, now, false);
        wait += 950;
      } else {
        this.dropFrom(m, now);
        wait += 450;
      }
    }
    m.pendingLeave = true;
    m.leaveAt = now + wait;
    m.leaveAngryNext = angry;
  }

  celebrate() {
    const now = performance.now();
    this.cheerAt = now;
    // el de la melodía pasa al frente a lucirse y los demás lo voltean a ver
    const lead = this.members[0];
    if (lead && !this.sour && lead.solo(now)) {
      lead.root.getWorldPosition(_w);
      _w.y += 1.3;
      for (const o of this.members) if (o !== lead && o.present) o.attend(_w, 2600, 0.7, now + 300);
    }
  }

  // La "mente" de la banda: quién se va o regresa y qué hace cada quien mientras espera.
  think(now) {
    for (const m of this.members) {
      if (m.pendingSend && now >= m.pendingSend.at) {
        const p = m.pendingSend;
        m.pendingSend = null;
        if (m.present) this.sendOff(m, p.angry, now, 0);
      }
      if (m.pendingLeave && now >= m.leaveAt) {
        m.pendingLeave = false;
        m.root.updateMatrixWorld(true);
        m.leave(m.root.worldToLocal(m.exitW.clone()), m.leaveAngryNext, now);
        // todos lo ven irse
        m.root.getWorldPosition(_w);
        _w.y += 1.3;
        for (const o of this.members) if (o !== m && o.present) o.attend(_w, 1500, 0.8, now + Math.random() * 300);
      }
      if (m.returnAt && now >= m.returnAt) {
        m.returnAt = 0;
        m.comeBack(now);
      }
    }
    if (this.over) return;
    // platicas que se acaban
    for (const m of this.members) {
      if (m.act === 'chat' && (!m.partner || m.partner.act !== 'chat' || m.partner.partner !== m)) {
        m.act = null;
        m.partner = null;
      }
      if (m.act === 'chat') m.talking = Math.floor((now - m.actAt) / 1600 + (m.starter ? 0 : 1)) % 2 === 0;
    }
    const idle = (m) => m.present && !m.gesture && m.play < 0.3;
    for (const m of this.members) {
      if (!idle(m) || now < m.actUntil) continue;
      const w = {
        look: 1,
        watch: this.pointer ? 1.3 : 0.2,
        tap: 0.7,
        chat: 1.4,
        phone: 0.2 + 0.9 * m.boredom * (1 - m.temper),
        yawn: m.boredom > 0.5 ? 0.5 + m.restless : 0,
      };
      let r = Math.random() * Object.values(w).reduce((a, x) => a + x, 0);
      let act = 'look';
      for (const [name, x] of Object.entries(w)) {
        r -= x;
        if (r <= 0) {
          act = name;
          break;
        }
      }
      let dur = 2500 + Math.random() * 3000;
      if (act === 'chat') {
        // con el vecino más cercano que también esté esperando
        m.root.getWorldPosition(_w);
        let best = null;
        let bd = 5;
        for (const o of this.members) {
          if (o === m || !idle(o) || o.act === 'chat') continue;
          o.root.getWorldPosition(_hp);
          const d = _hp.distanceTo(_w);
          if (d < bd) {
            bd = d;
            best = o;
          }
        }
        if (!best) act = 'look';
        else {
          dur = 3500 + Math.random() * 3000;
          for (const [a, bb, st] of [[m, best, true], [best, m, false]]) {
            a.act = 'chat';
            a.partner = bb;
            a.starter = st;
            a.actAt = now;
            a.actUntil = now + dur;
            bb.head.getWorldPosition(_hp);
            a.attend(_hp, dur, 0.85, now);
          }
          continue;
        }
      }
      if (act === 'yawn') {
        dur = 2300;
        m.boredom = 0;
      }
      m.act = act;
      m.actAt = now;
      m.actUntil = now + dur;
    }
  }

  // Lo aventado: primero lo carga la mano mientras toma vuelo; luego vuela al piso, o hacia la pantalla.
  fly(now, dt) {
    const hand = V();
    this.flying = this.flying.filter((f) => f.owner.thrown === f);
    for (const f of this.flying) {
      const { item } = f;
      if (f.phase === 'carry') {
        if (now < f.at) continue;
        f.owner.arms.R.hand.getWorldPosition(hand);
        item.position.lerp(hand, Math.min(1, dt * 14));
        if (now - f.at > 380) {
          if (f.screen) this.toScreen(f, now);
          else {
            f.phase = 'air';
            const toCam = V(this.camera.position.x - item.position.x, 0, this.camera.position.z - item.position.z).normalize();
            f.v.copy(toCam).multiplyScalar(2.3 + Math.random() * 0.8);
            f.v.x += (Math.random() - 0.5) * 1.6;
            f.v.y = 4.2 + Math.random() * 0.6;
            f.w.set(Math.random() * 10 - 5, Math.random() * 12 - 6, Math.random() * 10 - 5);
          }
        }
        continue;
      }
      if (f.phase === 'screen') {
        // vuela hacia ti, cada vez más grande, y se estrella contra el vidrio
        const t = clamp((now - f.t0) / f.T, 0, 1);
        const e = t * t * (1.6 - 0.6 * t); // acelera al final
        bezier(item.position, f.p0, f.c, f.p1, e);
        item.rotation.x += f.w.x * dt;
        item.rotation.y += f.w.y * dt;
        item.rotation.z += f.w.z * dt;
        item.scale.copy(f.scale0).multiplyScalar(1 + 0.35 * e);
        if (t >= 1) {
          f.phase = 'stuck';
          f.t0 = now;
          _ndc.copy(f.p1).project(this.camera);
          this.onImpact?.((_ndc.x + 1) / 2, (1 - _ndc.y) / 2);
          // todos se asustan y te voltean a ver
          for (const o of this.members) {
            if (!o.present) continue;
            o.surpriseAt = now + Math.random() * 120;
            o.attend(this.camera.position, 1400, 1, now);
          }
        }
        continue;
      }
      if (f.phase === 'stuck') {
        // pegado al vidrio un instante, aplastado; luego resbala y cae fuera de la pantalla
        const t = (now - f.t0) / 260;
        item.scale.copy(f.scale0).multiplyScalar(1.35 * (1 + 0.08 * Math.sin(t * 9) * Math.max(0, 1 - t)));
        if (t >= 1) {
          f.phase = 'fall';
          f.v.set((Math.random() - 0.5) * 0.4, -0.2, 0);
          f.w.multiplyScalar(0.25);
        }
        continue;
      }
      if (f.phase === 'fall') {
        f.v.y -= 4.5 * dt;
        item.position.addScaledVector(f.v, dt);
        item.rotation.z += f.w.z * dt;
        _ndc.copy(item.position).project(this.camera);
        if (_ndc.y < -1.6) {
          f.phase = 'gone';
          item.visible = false;
        }
        continue;
      }
      if (f.phase !== 'air') continue;
      f.v.y -= 9.8 * dt;
      item.position.addScaledVector(f.v, dt);
      item.rotation.x += f.w.x * dt;
      item.rotation.y += f.w.y * dt;
      item.rotation.z += f.w.z * dt;
      const ground = 0.05;
      if (item.position.y < ground) {
        item.position.y = ground;
        if (Math.abs(f.v.y) > 1.2) {
          f.v.y = -f.v.y * 0.32;
          f.v.x *= 0.5;
          f.v.z *= 0.5;
          f.w.multiplyScalar(0.4);
        } else {
          f.phase = 'ground';
          item.rotation.set(f.axisY ? Math.PI / 2 : 0, item.rotation.y, 0);
        }
      }
    }
  }

  // Pasa lo aventado a la capa de encima y le traza la curva hasta "el vidrio".
  toScreen(f, now) {
    const { item } = f;
    f.phase = 'screen';
    f.t0 = now;
    f.T = 820 + Math.random() * 180;
    this.fxItems.attach(item);
    f.p0 = item.position.clone();
    // un punto del vidrio: la mitad de arriba de la pantalla, un poco al azar
    _ndc.set((Math.random() - 0.5) * 0.7, 0.05 + Math.random() * 0.4, 0.5).unproject(this.camera);
    _bz2.subVectors(_ndc, this.camera.position).normalize();
    f.p1 = this.camera.position.clone().addScaledVector(_bz2, 3.1);
    f.c = f.p0.clone().lerp(f.p1, 0.35);
    f.c.y += 2.6;
    f.scale0 = item.scale.clone();
    f.w.set(Math.random() * 9 - 4.5, Math.random() * 9 - 4.5, Math.random() * 7 - 3.5);
    this.fxDirty = true;
  }

  // ---------- easter egg: el más enojón arma una escalerita, se sube y te regaña ----------
  // say(id) dice una frase y devuelve una promesa; level() = qué tan fuerte va la voz (para la boca);
  // onLine(id) avisa qué frase va (para el globo de texto); knock() = sonido de martillazo.
  lecture({ lines = [], say, level, onLine, knock } = {}) {
    if (!this.ok || !this.members.length) return Promise.resolve();
    this.skipLecture();
    const now = performance.now();
    const cam = this.camera.position;
    const byTemper = [...this.members].sort((a, b) => b.temper - a.temper);
    const m = byTemper.find((x) => x.present) || byTemper[0];
    const ladder = makeLadder();
    const W = this.floorAt(0.5, 0.72, V());
    ladder.position.copy(W);
    ladder.rotation.y = Math.atan2(this.camBase.pos.x - W.x, this.camBase.pos.z - W.z);
    this.group.add(ladder);
    ladder.updateMatrixWorld(true);
    m.pendingLeave = false;
    m.pendingSend = null;
    m.returnAt = 0;
    m.act = null;
    if (m.mode === 'gone') m.pos.copy(m.exitL);
    m.body.visible = true;
    m.mode = 'lecture';
    m.lecArrived = false;
    m.setGesture('walk', now);
    m.root.updateMatrixWorld(true);
    const base = this.ladderToRoot(m, ladder, 0, 0, -0.78);
    base.z -= m.kind.seated ? 0.38 : 0;
    m.path = [base];
    void cam;
    return new Promise((resolve) => {
      this.lec = { m, ladder, phase: 'walk', t0: now, lines, say, level, onLine, knock, resolve, i: 0, zoom: 0, speaking: false, pauseUntil: 0 };
    });
  }

  ladderToRoot(m, ladder, x, y, z) {
    return m.root.worldToLocal(ladder.localToWorld(V(x, y, z)));
  }

  // Pone al que regaña en un punto de la escalera (coordenadas de la escalera).
  placeOnLadder(L, x, y, z) {
    const { m, ladder } = L;
    const d = this.ladderToRoot(m, ladder, x, y, z);
    m.pos.set(d.x, 0, d.z - m.zOff);
    m.lift = Math.max(0, y);
    m.path = [];
    m.heading = ladder.rotation.y - m.root.rotation.y;
  }

  updateLecture(now, dt) {
    const L = this.lec;
    if (!L) return;
    const { m, ladder } = L;
    L.zoom += ((L.phase === 'climb' || L.phase === 'talk' || L.phase === 'done' ? 1 : 0) - L.zoom) * Math.min(1, dt * 1.4);
    // ya terminó y la cámara regresó: ahora sí, el cuadro del final
    if (L.phase === 'off') {
      this.placeOnLadder(L, 0, 0, -0.78);
      if (L.zoom < 0.03 && !L.finished) this.finishLecture();
      return;
    }
    // los demás lo voltean a ver
    if (now > (L.lookAt || 0)) {
      L.lookAt = now + 1200;
      m.head.getWorldPosition(_hp);
      for (const o of this.members) if (o !== m && o.present) o.attend(_hp, 1500, 0.9, now);
    }
    const ud = ladder.userData;
    for (const x of ud.parts) {
      if (!x.visible || !x.userData.popAt) continue;
      const t = clamp((now - x.userData.popAt) / 260, 0, 1);
      x.scale.copy(x.userData.s).multiplyScalar(Math.max(0.01, Math.sin((t * Math.PI) / 2) * (1 + 0.3 * Math.sin(t * Math.PI))));
    }
    if (L.phase === 'walk') {
      // si algo lo atora, a los 7 segundos aparece en su lugar
      if (m.lecArrived || now - L.t0 > 7000) {
        L.phase = 'build';
        L.t0 = now;
        this.placeOnLadder(L, 0, 0, -0.78);
        m.setGesture('hammer', now);
        m.hammer.visible = true;
      }
      return;
    }
    if (L.phase === 'build') {
      const t = now - L.t0;
      m.heading = ladder.rotation.y - m.root.rotation.y;
      for (const g of ud.legs) g.scale.setScalar(clamp(t / 700, 0.01, 1));
      ud.parts.forEach((x, i) => {
        if (!x.visible && t >= 800 + i * 430) {
          x.visible = true;
          x.userData.popAt = now;
          L.knock?.();
        }
      });
      if (t > 800 + ud.parts.length * 430 + 350) {
        L.phase = 'climb';
        L.t0 = now;
        m.hammer.visible = false;
        m.setGesture('climb', now);
      }
      return;
    }
    if (L.phase === 'climb') {
      const H = [0, ...RUNGS, LADDER_H];
      const Z = [-0.78, ...RUNGS.map((h) => rungZ(h) - 0.2), -0.02];
      const t = (now - L.t0) / 560;
      const j = Math.floor(t);
      if (j >= H.length - 1) {
        L.phase = 'talk';
        L.t0 = now;
        m.feet = null;
        this.placeOnLadder(L, 0, LADDER_H + 0.03, -0.02);
        m.setGesture('point', now);
        return;
      }
      const e = smooth(t - j);
      const rise = H[j + 1] - H[j];
      this.placeOnLadder(L, 0, H[j] + rise * e + 0.03, Z[j] + (Z[j + 1] - Z[j]) * e);
      const lead = j % 2;
      const up = 0.06 + rise * (1 - e);
      const trail = 0.06 - rise * e + rise * smooth(clamp((e - 0.55) / 0.45, 0, 1));
      m.feet = m.feet || [V(), V()];
      m.feet[lead].set(lead ? 0.11 : -0.11, up, 0.12);
      m.feet[1 - lead].set(lead ? -0.11 : 0.11, trail, 0.12);
      m.climbPh = (j + e) * Math.PI;
      return;
    }
    if (L.phase === 'down') {
      // baja de espaldas a la escalera, peldaño por peldaño, más rápido que al subir
      const H = [0, ...RUNGS, LADDER_H].reverse();
      const Z = [-0.78, ...RUNGS.map((h) => rungZ(h) - 0.2), -0.02].reverse();
      const t = (now - L.t0) / 380;
      const j = Math.floor(t);
      if (j >= H.length - 1) {
        m.feet = null;
        m.setGesture('arms', now);
        L.phase = 'off';
        L.t0 = now;
        this.placeOnLadder(L, 0, 0, -0.78);
        return;
      }
      const e = smooth(t - j);
      this.placeOnLadder(L, 0, H[j] + (H[j + 1] - H[j]) * e + 0.03, Z[j] + (Z[j + 1] - Z[j]) * e);
      const lead = j % 2;
      m.feet = m.feet || [V(), V()];
      m.feet[lead].set(lead ? 0.11 : -0.11, 0.06, 0.12);
      m.feet[1 - lead].set(lead ? -0.11 : 0.11, 0.06 + (H[j] - H[j + 1]) * (1 - e), 0.12);
      m.climbPh = (j + e) * Math.PI;
      return;
    }
    this.placeOnLadder(L, 0, LADDER_H + 0.03, -0.02);
    m.attend(this.camera.position, 500, 1, now);
    m.talk = L.speaking && L.level ? L.level() : 0;
    if (L.phase === 'done') {
      // se queda de brazos cruzados un momento y luego baja
      if (now - L.t0 > 1300) {
        L.phase = 'down';
        L.t0 = now;
        m.setGesture('climb', now);
      }
      return;
    }
    if (L.phase !== 'talk' || L.speaking || now < L.pauseUntil) return;
    if (L.i >= L.lines.length) {
      L.onLine?.(null);
      L.phase = 'done';
      L.t0 = now;
      m.talk = 0;
      m.setGesture('arms', now);
      return;
    }
    const id = L.lines[L.i];
    m.setGesture(['point', 'shrug', 'scold', 'scold', 'point'][L.i % 5], now);
    L.i += 1;
    L.speaking = true;
    L.onLine?.(id);
    Promise.resolve(L.say ? L.say(id) : null).then(() => {
      if (this.lec !== L) return;
      L.speaking = false;
      L.pauseUntil = performance.now() + 280;
    });
  }

  // Avisa que la escena terminó. Si se saltó a medias, la cámara regresa y él se queda abajo.
  finishLecture() {
    const L = this.lec;
    if (!L || L.finished) return;
    L.finished = true;
    if (L.phase !== 'off') {
      L.phase = 'off';
      L.m.feet = null;
      L.m.hammer.visible = false;
      L.m.setGesture('arms', performance.now());
    }
    L.speaking = false;
    L.m.talk = 0;
    L.resolve();
  }

  // Termina la escena ya (Saltar, salir al menú, otra canción).
  skipLecture() {
    this.finishLecture();
  }

  get lecturing() {
    return !!(this.lec && !this.lec.finished);
  }

  // La cámara se acerca al que regaña.
  aimCamera(dt) {
    const L = this.lec;
    const z = L ? L.zoom : 0;
    if (z < 0.001) {
      if (this.camZoomed) {
        this.camera.position.copy(this.camBase.pos);
        this.camera.lookAt(this.camBase.look);
        this.camZoomed = false;
        for (const o of this.members) if (o.parts.piano) o.parts.piano.visible = true;
      }
      return;
    }
    this.camZoomed = true;
    // el piano de cola tapa la escalera cuando la cámara se acerca: se esconde un rato
    for (const o of this.members) if (o.parts.piano) o.parts.piano.visible = z < 0.05;
    L.m.head.getWorldPosition(_hp);
    _hp.y -= 0.35;
    _w.subVectors(this.camBase.pos, _hp).normalize();
    _f.copy(_hp).addScaledVector(_w, 11);
    this.camera.position.lerpVectors(this.camBase.pos, _f, z);
    this.camLook.lerpVectors(this.camBase.look, _hp, z);
    this.camera.lookAt(this.camLook);
    void dt;
  }

  // Dónde está la cabeza del que regaña en la pantalla (0..1), para poner el globo de texto.
  speakerScreen() {
    const L = this.lec;
    if (!L || L.phase !== 'talk') return null;
    L.m.head.getWorldPosition(_hp);
    _hp.y += 0.32;
    _ndc.copy(_hp).project(this.camera);
    return { x: (_ndc.x + 1) / 2, y: (1 - _ndc.y) / 2 };
  }

  // Lo que "piensa" cada músico (para ver su mente con la tecla M).
  minds() {
    const out = [];
    for (const m of this.members) {
      if (!m.body.visible) continue;
      m.head.getWorldPosition(_hp);
      _hp.y += 0.5;
      _ndc.copy(_hp).project(this.camera);
      const G = { facepalm: 'se da un manotazo en la cara', cover: 'se tapa la cara', arms: 'brazos cruzados, ni te ve', hips: 'manos en la cintura: no, no, no', stomp: 'pisotones de coraje', throw: 'avienta su instrumento', cheer: 'festeja', storm: 'se va enojado', mope: 'se va triste', walk: 'regresa', hammer: 'arma una escalerita', climb: 'sube la escalera', scold: 'te regaña', point: 'te regaña', shrug: 'te regaña' };
      const A = { look: 'mira alrededor', watch: 'sigue tu batuta', tap: 'marca el ritmo con el pie', phone: 'revisa el celular', yawn: 'bosteza' };
      let doing;
      if (m.mode === 'lecture') doing = G[m.gesture] || 'va a regañarte';
      else if (m.mode === 'solo') doing = 'pasa al frente a lucirse';
      else if (m.gesture) doing = G[m.gesture] || m.gesture;
      else if (m.act === 'chat') doing = m.talking ? 'platica con un compañero' : 'escucha a un compañero';
      else if (m.act) doing = A[m.act];
      else doing = m.play > 0.5 ? 'tocando' : 'esperando su turno';
      const pct = (x) => `${Math.round(x * 100)} %`;
      out.push({
        x: (_ndc.x + 1) / 2,
        y: (1 - _ndc.y) / 2,
        doing,
        traits: `enojón ${pct(m.temper)}, inquieto ${pct(m.restless)}, aburrido ${pct(m.boredom)}`,
        looking: performance.now() < m.att.until ? 'voltea a ver algo' : '',
      });
    }
    return out;
  }

  // ---------- el limpiavidrios ----------
  get janitorBusy() {
    return !!(this.jan && this.jan.work);
  }

  // Punto (espacio de la cámara) a la distancia del andamio, para una posición de pantalla (0..1).
  camPoint(nx, ny, out) {
    const halfH = JAN_D * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return out.set((2 * nx - 1) * halfH * this.camera.aspect, (1 - 2 * ny) * halfH, -JAN_D);
  }

  // Manda al limpiavidrios a reparar la grieta en (nx, ny). onProgress(0..1) mientras la repara.
  // La promesa se cumple al terminar esa grieta.
  repairAt(nx, ny, onProgress) {
    const J = this.jan;
    if (!J || this.reduced) {
      onProgress?.(1);
      return Promise.resolve(true);
    }
    const now = performance.now();
    const crack = this.camPoint(nx, ny, V());
    // se pone a la derecha de la grieta (en pantalla) para alcanzarla con la mano derecha
    const to = V(crack.x + 0.55, crack.y - 1.28, -JAN_D);
    const halfH = crack.z ? JAN_D * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) : 0;
    if (J.phase === 'off' || J.phase === 'up') {
      J.from.set(to.x, halfH + 1.4, -JAN_D);
      if (J.phase === 'up') J.from.copy(J.at);
      J.phase = 'down';
    } else {
      J.from.copy(J.at);
      J.phase = 'move';
    }
    J.to.copy(to);
    J.t0 = now;
    J.crack = crack;
    J.g.visible = true;
    this.fxDirty = true;
    return new Promise((resolve) => {
      J.work = { onProgress, resolve, t: 0 };
    });
  }

  // Se va para arriba (now = sin animación: desaparece).
  janitorLeave(now = false) {
    const J = this.jan;
    if (!J || J.phase === 'off') return;
    if (J.work) {
      J.work.resolve(false);
      J.work = null;
    }
    if (now) {
      J.phase = 'off';
      J.g.visible = false;
      this.fxDirty = true;
      return;
    }
    if (J.phase === 'up') return;
    J.phase = 'up';
    J.from.copy(J.at);
    J.t0 = performance.now();
  }

  updateJanitor(now, dt) {
    const J = this.jan;
    if (!J || J.phase === 'off') return;
    const halfH = JAN_D * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const P = J.person;
    let swing = 0;
    let reach = 0;
    if (J.phase === 'down' || J.phase === 'move') {
      const T = J.phase === 'down' ? 1700 : 1000;
      const t = clamp((now - J.t0) / T, 0, 1);
      J.at.lerpVectors(J.from, J.to, 1 - (1 - t) ** 3);
      swing = 0.05 * Math.sin(now / 260) * (1 - t);
      if (t >= 1) {
        J.phase = 'work';
        J.t0 = now;
      }
    } else if (J.phase === 'work') {
      J.at.copy(J.to);
      const t = clamp((now - J.t0) / 2600, 0, 1);
      reach = 1;
      if (J.work) {
        J.work.onProgress?.(t);
        if (t >= 1) {
          const w = J.work;
          J.work = null;
          J.phase = 'wait';
          J.t0 = now;
          w.resolve(true);
        }
      }
    } else if (J.phase === 'wait') {
      J.at.copy(J.to);
      // si no le dan otra grieta, se va
      if (now - J.t0 > 900) this.janitorLeave();
    } else if (J.phase === 'up') {
      const t = clamp((now - J.t0) / 1500, 0, 1);
      J.at.set(J.from.x, J.from.y + (halfH + 2.2 - J.from.y) * t * t, -JAN_D);
      swing = 0.04 * Math.sin(now / 240);
      if (t >= 1) {
        J.phase = 'off';
        J.g.visible = false;
        return;
      }
    }
    // el andamio vive en el espacio de la cámara: siempre de frente, como pegado al vidrio
    this.camera.updateMatrixWorld();
    J.g.position.copy(J.at).applyMatrix4(this.camera.matrixWorld);
    J.g.quaternion.copy(this.camera.quaternion);
    J.rig.rotation.z = swing;
    J.g.updateMatrixWorld(true);
    // manos: la derecha talla la grieta en círculos; la izquierda agarrada del barandal
    const k = now / 150;
    _hp.copy(J.crack || J.at);
    _hp.x += 0.11 * Math.cos(k) * reach;
    _hp.y += 0.09 * Math.sin(k) * reach;
    _hp.applyMatrix4(this.camera.matrixWorld);
    P.torso.updateWorldMatrix(true, false);
    const local = P.torso.worldToLocal(_hp);
    const rest = V(-0.24, 0.1, 0.12);
    solveArm(P.arms.R, rest.lerp(local, reach || 0.0001));
    solveArm(P.arms.L, V(0.3, 0.35, 0.2));
    // la herramienta apunta "al vidrio"
    J.tool.rotation.set(-1.2 * reach, 0, 0);
    // cabeza hacia la grieta; boca si habla; parpadeo
    P.head.rotation.set(-0.15 * reach + 0.05 * Math.sin(now / 900), 0.25 * reach, 0);
    const o = J.talk ? J.talk() : 0;
    P.mouth.scale.set(0.03 - 0.012 * o, 0.005 + 0.024 * o, 0.012);
    if (now > J.blink) {
      for (const e of P.eyes) e.scale.y = 0.002;
      if (now > J.blink + 120) J.blink = now + 2200 + Math.random() * 3000;
    } else for (const e of P.eyes) e.scale.y = 0.014;
    void dt;
  }

  // p = posición de la batuta en la pantalla (0..1), o null
  setPointer(p) {
    this.pointer = p;
  }

  beat(bar, beat) {
    this.anchorBeat = bar * 4 + beat;
    this.anchorAt = performance.now();
  }

  good() {
    this.goodAt = performance.now();
  }

  bad() {
    this.badAt = performance.now();
  }

  stopPlaying() {
    this.over = true;
  }

  show(on) {
    this.visible = on && this.ok;
    this.canvas.style.visibility = this.visible ? 'visible' : 'hidden';
    if (this.fxCanvas) this.fxCanvas.style.visibility = this.visible ? 'visible' : 'hidden';
  }

  draw(now) {
    if (!this.visible || !this.members.length) return;
    const dt = Math.min(0.1, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    const spb = 60000 / this.bpm;
    const beat = this.anchorBeat + Math.min(1.25, (now - this.anchorAt) / spb);
    let pointerW = null;
    if (this.pointer) {
      // la batuta "vive" a unos metros delante de la cámara
      _ndc.set(this.pointer.x * 2 - 1, 1 - this.pointer.y * 2, 0.5).unproject(this.camera);
      _bz2.subVectors(_ndc, this.camera.position).normalize();
      pointerW = this.pointerW.copy(this.camera.position).addScaledVector(_bz2, 14);
    }
    const s = {
      now,
      dt,
      beat: this.reduced ? 0 : beat,
      layers: this.layers,
      sour: this.sour,
      over: this.over,
      goodAt: this.goodAt,
      badAt: this.badAt,
      cheer: now - this.goodAt < 600 ? 1 : 0,
      crash: now - this.goodAt < 300 ? 1 - (now - this.goodAt) / 300 : 0,
      cheerAt: this.cheerAt,
      pointerW,
    };
    this.think(now);
    this.updateLecture(now, dt);
    this.aimCamera(dt);
    for (const m of this.members) m.update(s);
    if (this.club) this.club.update(s);
    this.fly(now, dt);
    this.updateJanitor(now, dt);
    this.effect.render(this.scene, this.camera);
    if (this.fxRenderer) {
      const busy = this.fxItems.children.some((c) => c.visible) || (this.jan && this.jan.g.visible);
      if (busy || this.fxDirty) {
        if (busy) this.fxEffect.render(this.fxScene, this.camera);
        else this.fxRenderer.clear();
        this.fxDirty = busy;
      }
    }
  }
}

// ---------- el maestro de "Repasar el tema" ----------
// Un personaje solo, en su propio lienzo: respira, parpadea, hace gestos y mueve la boca con la voz.
const _mt = V();
export class Maestro {
  constructor(canvas) {
    this.canvas = canvas;
    this.ok = true;
    this.visible = false;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      this.ok = false;
      return;
    }
    this.renderer.setClearColor(0xffffff, 0);
    this.effect = new OutlineEffect(this.renderer, { defaultThickness: 0.006, defaultColor: [0, 0, 0] });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-3, 7, 8);
    this.scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(30, 0.72, 0.1, 50);
    this.camera.position.set(0, 1.05, 4.1);
    this.camera.lookAt(0, 0.98, 0);
    // saco de terciopelo color vino y moño rojo
    this.p = makePerson({ seated: false, dress: 'tux', hair: 2, skin: '#ddaa82', hairColor: '#3a271b', coat: '#6b2335', tie: '#e0303f' });
    this.scene.add(this.p.root);
    addStick(this.p.arms.R.hand, 0.34, true); // su batuta
    this.tL = V(0.24, 0.06, 0.1);
    this.tR = V(-0.2, 0.3, 0.25);
    this.gest = 'idle';
    this.gestUntil = 0;
    this.talk = () => 0;
    this.mouthOpen = 0;
    this.blinkAt = 0;
    this.lastNow = 0;
  }

  show(on) {
    this.visible = on && this.ok;
    this.canvas.hidden = !this.visible;
  }

  // wave (saluda), explain (explica con las manos), point (señala el texto), conduct (dirige), think (mano en la barbilla)
  gesture(name, ms = 3000) {
    this.gest = name;
    this.gestUntil = performance.now() + ms;
  }

  draw(now) {
    if (!this.visible) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(w * pr) || this.canvas.height !== Math.round(h * pr)) {
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    const dt = Math.min(0.1, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    const t = now / 1000;
    const P = this.p;
    const g = now < this.gestUntil ? this.gest : 'idle';
    P.torso.position.y = P.hipY + 0.008 * Math.sin(t * 2.1);
    P.torso.rotation.set(0.02 * Math.sin(t * 1.3) + (g === 'think' ? 0.06 : 0), 0, 0.025 * Math.sin(t * 0.9));
    P.torso.updateMatrix();
    let L = _mt.set(0.24, 0.06 + 0.01 * Math.sin(t * 2), 0.1);
    let R = V(-0.2, 0.3 + 0.02 * Math.sin(t * 1.7), 0.25);
    let hx = 0.04 * Math.sin(t * 0.8);
    let hy = 0.12 * Math.sin(t * 0.5);
    let hz = 0.04 * Math.sin(t * 0.7);
    if (g === 'wave') {
      R = V(-0.3 + 0.08 * Math.sin(t * 9), 0.95, 0.15);
      hz = 0.12;
    } else if (g === 'explain') {
      L = _mt.set(0.26, 0.34 + 0.1 * Math.sin(t * 3.1), 0.3);
      R = V(-0.26, 0.34 + 0.1 * Math.sin(t * 3.1 + Math.PI), 0.3);
      hy = 0.15 * Math.sin(t * 1.4);
    } else if (g === 'point') {
      R = V(-0.72, 0.52, 0.2);
      hy = -0.45;
      hx = 0.05;
    } else if (g === 'conduct') {
      R = V(-0.16 + 0.16 * Math.sin(t * 6.5), 0.6 + 0.14 * Math.cos(t * 6.5), 0.32);
      L = _mt.set(0.24, 0.5 + 0.08 * Math.sin(t * 3.25), 0.28);
      hx = 0.08 * Math.sin(t * 6.5);
    } else if (g === 'think') {
      R = V(-0.03, 0.72, 0.2);
      hx = -0.12;
      hy = 0.3;
    }
    const k = Math.min(1, dt * 7);
    this.tL.lerp(L, k);
    this.tR.lerp(R, k);
    solveArm(P.arms.L, this.tL);
    solveArm(P.arms.R, this.tR);
    P.head.rotation.set(hx, hy, hz);
    // boca con la voz y parpadeo
    this.mouthOpen += (Math.max(0.05, this.talk()) - this.mouthOpen) * Math.min(1, dt * 18);
    P.mouth.scale.set(0.03 - 0.012 * this.mouthOpen, 0.005 + 0.024 * this.mouthOpen, 0.012);
    let blink = 1;
    if (now > this.blinkAt) {
      blink = 0.15;
      if (now > this.blinkAt + 120) this.blinkAt = now + 2000 + Math.random() * 3500;
    }
    for (const e of P.eyes) e.scale.y = 0.014 * blink;
    this.effect.render(this.scene, this.camera);
  }
}

export const BAND_KINDS = Object.keys(KINDS);
