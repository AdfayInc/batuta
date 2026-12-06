// El antro: en las canciones de discoteca (Neón, el dembow y la sorpresa) la banda toca en una pista con luces.
// Referencias de un antro de verdad: luces robóticas colgadas de un truss que barren la pista,
// láseres en abanico sobre la gente, pista de LED, letreros de neón, bola de espejos y la gente de
// enfrente que brinca con las manos arriba en la caída.
//
// La parte de arriba de la pantalla se queda blanca a propósito: esa luz ilumina la cara del que
// juega para que la cámara lo vea. Lo oscuro es solo el piso, de la mitad para abajo.
//
// Todo va con el pulso y la racha (s.layers): sin racha, pocas luces; con todo, láseres, la pista
// encendida y la gente brincando. Los destellos van a lo mucho uno por pulso (140 bpm = 2.3 por
// segundo, menos de 3), y con prefers-reduced-motion el pulso llega fijo: nada se mueve ni parpadea.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NO_LINE = { visible: false }; // sin contorno de tinta
const DOWN = V(0, -1, 0);
const FWD = V(0, 0, 1);

export const CLUB = {
  // electrónica: cian, magenta, violeta y verde láser
  neon: { palette: ['#00e5ff', '#ff2bd6', '#7c4dff', '#39ff14'], floor: '#120c26', laser: '#39ff14', signs: ['bolt', 'note'] },
  // reggaetón: magenta, violeta, cian y ámbar
  dembow: { palette: ['#ff2fa0', '#9b4dff', '#00d5ff', '#ffb347'], floor: '#1a0b20', laser: '#ff2fa0', signs: ['crown', 'heart'] },
  // la de 8 bits (la sorpresa de Adfay): magenta, cian, rosa y blanco sobre carbón; letreros de "</>" y ▶
  codigo: { palette: ['#ff1f6b', '#00d5ff', '#ff7ab0', '#ffffff'], floor: '#1e2226', laser: '#ff1f6b', signs: ['code', 'play'] },
};

function mat(m) {
  m.userData.outlineParameters = NO_LINE;
  return m;
}
const basic = (color, o = {}) => mat(new THREE.MeshBasicMaterial({ color, ...o }));
const glow = (color, opacity) => basic(color, { transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
const tint = (color, opacity) => basic(color, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

// Degradado vertical hecho en un canvas: [[pos 0..1 de arriba abajo, alfa], ...] -> textura
function gradient(stops, rgb = '255,255,255') {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  for (const [p, a] of stops) grad.addColorStop(p, `rgba(${rgb},${a})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function roundDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// Figuras de los letreros, de ~1 de alto y centradas.
function signPaths(kind) {
  const P = (pts) => pts.map(([x, y]) => V(x, y, 0));
  const ring = (cx, cy, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => V(cx + rx * Math.cos((i / n) * TAU), cy + ry * Math.sin((i / n) * TAU), 0));
  if (kind === 'bolt') return [{ pts: P([[-0.18, 0.5], [0.08, 0.05], [-0.1, 0.02], [0.2, -0.5]]) }];
  if (kind === 'note')
    return [
      { pts: ring(-0.12, -0.36, 0.16, 0.11), closed: true },
      { pts: P([[0.04, -0.34], [0.04, 0.48]]) },
      { pts: P([[0.04, 0.48], [0.22, 0.32], [0.26, 0.12]]) },
    ];
  // líneas rectas: puntos intermedios en cada tramo para que la curva no se infle entre esquinas
  const straight = (pts, closed = false, n = 6) => {
    const out = [];
    const all = closed ? [...pts, pts[0]] : pts;
    for (let i = 0; i < all.length - 1; i++) {
      const [[x0, y0], [x1, y1]] = [all[i], all[i + 1]];
      for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
    }
    if (!closed) out.push(all[all.length - 1]);
    return P(out);
  };
  // </> : los picos de código
  if (kind === 'code')
    return [
      { pts: straight([[-0.2, 0.3], [-0.48, 0], [-0.2, -0.3]]) },
      { pts: straight([[0.2, 0.3], [0.48, 0], [0.2, -0.3]]) },
      { pts: straight([[0.1, 0.4], [-0.1, -0.4]]) },
    ];
  // ▶ : el botón de jugar
  if (kind === 'play') return [{ pts: straight([[-0.26, 0.4], [0.38, 0], [-0.26, -0.4]], true), closed: true }];
  if (kind === 'crown')
    return [
      { pts: P([[-0.42, -0.25], [-0.42, 0.3], [-0.2, 0.02], [0, 0.42], [0.2, 0.02], [0.42, 0.3], [0.42, -0.25]]) },
      { pts: P([[-0.42, -0.36], [0.42, -0.36]]) },
    ];
  // corazón
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * TAU;
    pts.push(V(0.028 * 16 * Math.sin(t) ** 3, 0.028 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.05, 0));
  }
  return [{ pts, closed: true }];
}

const _ray = new THREE.Raycaster();
const _v2 = new THREE.Vector2();
const _p = V();
const _d = V();
const _c = new THREE.Color();
const WHITE = new THREE.Color(0xffffff);

export class Club {
  constructor(band, id) {
    this.band = band;
    this.cfg = CLUB[id];
    this.colors = this.cfg.palette.map((h) => new THREE.Color(h));
    this.group = new THREE.Group();
    this.layout();
  }

  // Punto del mundo que se ve en (sx, sy) de la pantalla, sobre un plano. Con la cámara en su
  // lugar de siempre (aunque en este momento se esté acercando a alguien).
  at(sx, sy, plane, out = V()) {
    _ray.setFromCamera(_v2.set(sx * 2 - 1, -(sy * 2 - 1)), this.cam);
    _ray.ray.intersectPlane(plane, out);
    return out;
  }
  floor(sx, sy) {
    return this.at(sx, sy, new THREE.Plane(V(0, 1, 0), 0));
  }
  onZ(sx, sy, z) {
    return this.at(sx, sy, new THREE.Plane(V(0, 0, 1), -z));
  }

  // Suelta lo que ocupa en la tarjeta de video (al cambiar de canción o rearmar).
  dispose() {
    this.group.traverse((x) => {
      if (x.geometry) x.geometry.dispose();
      const m = x.material;
      if (m) {
        if (m.map) m.map.dispose();
        if (m.alphaMap) m.alphaMap.dispose();
        m.dispose();
      }
    });
  }

  // Arma (o rearma, al cambiar el tamaño de la ventana) todo según lo que ve la cámara.
  layout() {
    const g = this.group;
    this.dispose();
    g.clear();
    const B = this.band;
    this.cam = B.camera.clone();
    this.cam.position.copy(B.camBase.pos);
    this.cam.lookAt(B.camBase.look);
    this.cam.updateMatrixWorld();
    const zFar = this.floor(0.5, 0.635).z; // donde empieza el piso (se desvanece hacia arriba)
    const zSolid = this.floor(0.5, 0.705).z; // de aquí en adelante, ya oscuro
    const zNear = this.floor(0.5, 1.12).z;
    const half = Math.max(Math.abs(this.floor(-0.08, 1.12).x), Math.abs(this.floor(-0.08, 0.635).x)); // el fondo, de lejos, es más ancho
    this.zone = { zFar, zSolid, zNear, half, zMid: (zSolid + zNear) / 2 };

    // ---- el piso oscuro, desvanecido hacia el fondo
    const D = zNear - zFar;
    const fade = (zSolid - zFar) / D;
    const col = new THREE.Color(this.cfg.floor);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(half * 2, D),
      basic(0xffffff, { map: gradient([[0, 0], [fade * 0.5, 0.55], [fade, 1], [1, 1]], rgb), transparent: true, depthWrite: false }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.006, zFar + D / 2);
    ground.renderOrder = -3;
    g.add(ground);

    // ---- pista de LED (una sola malla con muchas copias; cada baldosa con su color)
    const size = 1.15;
    const z0 = zSolid + 0.2;
    const nx = Math.ceil((half * 2) / size);
    const nz = Math.ceil((zNear - z0) / size);
    const tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(size * 0.88, size * 0.88), basic(0xffffff, { transparent: true, depthWrite: false }), nx * nz); // transparente: va después del piso (renderOrder)
    const m4 = new THREE.Matrix4();
    const rot = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    this.tileInfo = [];
    let n = 0;
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < nz; k++) {
        m4.copy(rot).setPosition(-half + (i + 0.5) * size, -0.003, z0 + (k + 0.5) * size);
        tiles.setMatrixAt(n, m4);
        tiles.setColorAt(n, _c.set(0));
        this.tileInfo.push({ i, k, edge: Math.min(1, (k + 0.5) / 2.2) }); // las del fondo, más tenues
        n++;
      }
    }
    tiles.renderOrder = -2;
    this.tiles = tiles;
    g.add(tiles);

    // ---- el truss, arriba, con las luces robóticas
    const zT = zFar + 1;
    const trussL = this.onZ(-0.05, 0.112, zT);
    const trussR = this.onZ(1.05, 0.112, zT);
    const ty = trussL.y;
    const trussMat = basic('#2b2833');
    for (const dy of [0, -0.22]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(trussR.x - trussL.x, 0.05, 0.05), trussMat);
      bar.position.set(0, ty + dy, zT);
      g.add(bar);
    }
    let zig = 0;
    for (let x = trussL.x; x < trussR.x; x += 0.44) {
      const z = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.31, 0.025), trussMat);
      z.position.set(x + 0.11, ty - 0.11, zT);
      z.rotation.z = 0.78 * (zig++ % 2 ? 1 : -1);
      g.add(z);
    }
    const beamTex = gradient([[0, 0.95], [0.25, 0.55], [1, 0.1]]);
    this.heads = [];
    const HEADS = [0.05, 0.17, 0.29, 0.71, 0.83, 0.95];
    HEADS.forEach((sx, k) => {
      const at = this.onZ(sx, 0.112, zT);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), basic('#3a3644'));
      yoke.position.set(at.x, ty - 0.32, zT);
      g.add(yoke);
      const pivot = new THREE.Group();
      pivot.position.set(at.x, ty - 0.45, zT);
      g.add(pivot);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 14), basic('#3d3a48'));
      lamp.position.y = 0.05;
      pivot.add(lamp);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), basic(0xffffff));
      lens.rotation.x = Math.PI / 2;
      lens.position.y = -0.105;
      pivot.add(lens);
      // el haz: cono abierto con la punta en la lámpara (y = 0) que baja por -y; se estira hasta el
      // piso en cada cuadro. El degradado va de la punta (fuerte) a la base (tenue).
      const geo = new THREE.ConeGeometry(0.2, 1, 24, 1, true);
      geo.translate(0, -0.5, 0); // ConeGeometry trae la punta arriba (y = 0.5): punta en 0, base en -1
      const beam = new THREE.Mesh(geo, basic(0xffffff, { alphaMap: beamTex, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
      beam.renderOrder = 2;
      pivot.add(beam);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), glow(0xffffff, 0.35));
      pool.rotation.x = -Math.PI / 2;
      pool.renderOrder = -1;
      g.add(pool);
      this.heads.push({ pivot, beam, lens, pool, k, home: at.x, ph: k * 1.3, side: sx < 0.5 ? -1 : 1 });
    });

    // ---- láseres: dos emisores en las esquinas del fondo de la pista, abanicos sobre la gente
    this.lasers = [];
    const rayGeo = new THREE.BoxGeometry(0.03, 0.03, 1);
    rayGeo.translate(0, 0, 0.5);
    const dotGeo = new THREE.CircleGeometry(0.09, 12);
    for (const side of [-1, 1]) {
      const p = this.onZ(side < 0 ? 0.03 : 0.97, 0.7, zSolid + 0.6);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), basic('#222'));
      box.position.set(p.x, 0.9, p.z);
      g.add(box);
      const em = V(p.x, 1.02, p.z);
      const rays = [];
      for (let j = 0; j < 5; j++) {
        const r = new THREE.Mesh(rayGeo, glow(this.cfg.laser, 0.9));
        r.position.copy(em);
        r.renderOrder = 3;
        const dot = new THREE.Mesh(dotGeo, glow(this.cfg.laser, 0.9));
        dot.rotation.x = -Math.PI / 2;
        g.add(r, dot);
        rays.push({ r, dot, j });
      }
      this.lasers.push({ em, rays, side });
    }

    // ---- letreros de neón a los lados, arriba (tubo de color y un halo suave que también se ve en blanco)
    this.signs = [];
    this.cfg.signs.forEach((kind, k) => {
      const c = this.onZ(k ? 0.9 : 0.1, 0.27, zT);
      const color = this.cfg.palette[k ? 1 : 0];
      const grp = new THREE.Group();
      grp.position.copy(c);
      grp.scale.setScalar(1.3);
      const coreMat = basic(color);
      const haloMat = tint(color, 0.22);
      for (const path of signPaths(kind)) {
        const curve = new THREE.CatmullRomCurve3(path.pts, !!path.closed, 'catmullrom', 0.05);
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.022, 8, !!path.closed), coreMat));
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.07, 8, !!path.closed), haloMat));
      }
      g.add(grp);
      this.signs.push({ coreMat, haloMat, color: new THREE.Color(color), k });
    });

    // ---- bola de espejos y sus reflejos en la pista
    const bc = this.onZ(0.5, 0.315, zT);
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.3, 2),
      mat(new THREE.MeshPhongMaterial({ color: '#c9c9d6', specular: '#ffffff', shininess: 90, flatShading: true })),
    );
    ball.position.copy(bc);
    g.add(ball);
    const cordLen = Math.max(0.1, ty - 0.22 - (bc.y + 0.3));
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, cordLen, 4), trussMat);
    cord.position.set(bc.x, bc.y + 0.3 + cordLen / 2, bc.z);
    g.add(cord);
    this.ball = ball;
    const nSpots = 90;
    this.spotBase = [];
    for (let i = 0; i < nSpots; i++) this.spotBase.push([Math.sqrt(Math.random()), Math.random() * TAU]);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nSpots * 3), 3));
    this.spots = new THREE.Points(
      pg,
      mat(new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, map: roundDot(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })),
    );
    this.spots.renderOrder = -1;
    this.spots.frustumCulled = false;
    g.add(this.spots);

    // ---- la gente de enfrente: de espaldas, se les ve la cabeza; en la caída, las manos arriba
    this.crowd = [];
    const crowdMat = basic('#0b0812');
    const SPOTS = [0.29, 0.355, 0.42, 0.58, 0.645, 0.71, 0.0, 1.0];
    SPOTS.forEach((sx, q) => {
      const foot = this.floor(sx, 1.35);
      // de qué tamaño, para que la coronilla quede apenas dentro de la pantalla
      const top = this.onZ(sx, 0.975 + 0.012 * Math.sin(q * 2.3), foot.z).y;
      const p = new THREE.Group();
      p.position.copy(foot);
      p.scale.setScalar(top / 1.7);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.8, 10), crowdMat);
      body.position.y = 1.05;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), crowdMat);
      head.position.y = 1.56;
      const arms = [-1, 1].map((sd) => {
        const a = new THREE.Group();
        a.position.set(sd * 0.22, 1.38, 0);
        const lim = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.62, 6), crowdMat);
        lim.position.y = -0.3;
        a.add(lim);
        p.add(a);
        return a;
      });
      p.add(body, head);
      g.add(p);
      this.crowd.push({ p, arms, y0: foot.y, ph: Math.random(), wave: Math.random() < 0.5 });
    });

    // ---- dos luces de color que tiñen a la banda
    this.lights = [0, 1].map((k) => {
      const l = new THREE.PointLight(this.cfg.palette[k], 0, 0, 2);
      l.position.set(k ? 4 : -4, 5, this.zone.zMid);
      g.add(l);
      return l;
    });
  }

  // Cada cuadro. s.beat (pulso; fijo si se pide menos movimiento), s.layers (racha 0..3), s.over.
  update(s) {
    const b = s.beat;
    const L = s.over ? -1 : s.layers;
    const energy = L < 0 ? 0.1 : [0.35, 0.6, 0.8, 1][Math.max(0, Math.min(3, L))];
    const phrase = Math.floor(b / 16); // los colores cambian cada 4 compases
    const frac = ((b % 1) + 1) % 1;
    // el golpe de cada pulso, que se apaga rápido (con menos movimiento, fijo y suave)
    const pulse = this.band.reduced ? 0.3 : Math.max(0, 1 - frac * 3);
    const nc = this.colors.length;
    const col = (k) => this.colors[(((k + phrase) % nc) + nc) % nc];
    const Z = this.zone;

    // pista: una ola en diagonal; con todo, ajedrez que golpea con el pulso (uno por pulso)
    this.tileInfo.forEach((t, n) => {
      const wave = 0.5 + 0.5 * Math.sin(TAU * (b / 4 - (t.i + t.k) / 9));
      let lit = 0.08 + 0.42 * energy * wave;
      if (L >= 3 && (t.i + t.k + Math.floor(b)) % 2 === 0) lit += 0.3 * pulse;
      this.tiles.setColorAt(n, _c.copy(col(t.i + t.k)).multiplyScalar(Math.min(1, lit) * t.edge));
    });
    this.tiles.instanceColor.needsUpdate = true;

    // luces robóticas: cada una apunta a un punto de la pista que da vueltas en ocho
    const nOn = L < 0 ? 0 : L === 0 ? 2 : L === 1 ? 4 : 6;
    for (const h of this.heads) {
      const on = [2, 3, 1, 4, 0, 5].indexOf(h.k) < nOn; // se encienden de en medio hacia afuera
      h.beam.visible = h.pool.visible = on;
      const sp = L >= 2 ? 1 : 0.5;
      const tx = h.home * 0.35 - h.side * 1.2 + 2.2 * Math.sin((TAU * b * sp) / 8 + h.ph);
      const tz = Z.zMid + (Z.zNear - Z.zSolid) * 0.28 * Math.sin((TAU * b * sp) / 16 + h.ph * 2);
      _p.set(tx, 0, tz);
      h.pivot.getWorldPosition(_d);
      const len = _p.distanceTo(_d);
      _d.subVectors(_p, _d).normalize();
      h.pivot.quaternion.setFromUnitVectors(DOWN, _d);
      h.beam.scale.set(len * 0.32, len, len * 0.32);
      h.pool.position.set(tx, 0.004, tz);
      h.pool.scale.setScalar(len * 0.07);
      const c = col(h.k);
      const hit = L >= 3 ? pulse : 0.4;
      h.beam.material.color.copy(c);
      h.beam.material.opacity = 0.13 + 0.1 * energy + 0.06 * hit; // tenue: pasa por detrás de la pregunta
      h.pool.material.color.copy(c);
      h.pool.material.opacity = 0.25 + 0.25 * energy;
      h.lens.material.color.copy(c).lerp(WHITE, on ? 0.6 : 0).multiplyScalar(on ? 1 : 0.25);
    }

    // láseres: desde la capa 2. Abanico de rayos que barre la pista; un puntito donde pegan.
    const laserOn = L >= 2;
    for (const em of this.lasers) {
      const sw = Math.sin((TAU * b) / 16 + (em.side > 0 ? Math.PI : 0));
      const cx = -em.side * 1.5 + 3.5 * sw;
      const cz = Z.zMid + 1.2 * Math.sin((TAU * b) / 8);
      const ang = 0.9 + 0.6 * Math.sin((TAU * b) / 32) + (em.side > 0 ? 0.8 : 0);
      const spread = 1.1 + 0.5 * Math.sin((TAU * b) / 4);
      for (const r of em.rays) {
        r.r.visible = r.dot.visible = laserOn;
        if (!laserOn) continue;
        const o = r.j - 2;
        _p.set(cx + Math.cos(ang) * spread * o, 0.01, cz + Math.sin(ang) * spread * o * 0.6);
        const len = _p.distanceTo(em.em);
        _d.subVectors(_p, em.em).normalize();
        r.r.quaternion.setFromUnitVectors(FWD, _d);
        r.r.scale.set(1, 1, len);
        r.dot.position.copy(_p);
        r.r.material.opacity = 0.55 + 0.4 * pulse;
      }
    }

    // neón: prendido; de vez en cuando parpadea como tubo viejo; con todo, late con el pulso
    for (const sg of this.signs) {
      const flick = L >= 0 && Math.sin(b * 5.1 + sg.k * 4) > 0.992 ? 0.35 : 1;
      const beatK = L >= 3 ? 0.8 + 0.2 * pulse : 1;
      sg.coreMat.color.copy(sg.color).multiplyScalar((L < 0 ? 0.45 : 1) * flick * beatK);
      sg.haloMat.opacity = (L < 0 ? 0.08 : 0.16 + 0.1 * energy) * flick;
    }

    // la bola gira y sus reflejos dan vueltas por la pista
    this.ball.rotation.y = b * 0.35;
    const pos = this.spots.geometry.attributes.position;
    const rot = b * 0.06;
    this.spotBase.forEach(([r, a], i) => {
      const x = r * Math.cos(a + rot) * Z.half * 0.95;
      const z = Z.zMid + r * Math.sin(a + rot) * (Z.zNear - Z.zSolid) * 0.5;
      pos.setXYZ(i, x, 0.01, z);
    });
    pos.needsUpdate = true;
    this.spots.material.opacity = L < 0 ? 0 : L >= 1 ? 0.8 : 0.4;

    // la gente: se mece con el pulso; con racha 2 algunos alzan las manos; con todo, brincan todos
    for (const c of this.crowd) {
      const ph = b + c.ph * 0.2;
      const hop = Math.abs(Math.sin(Math.PI * ph));
      const sc = c.p.scale.y;
      c.p.position.y = c.y0 + sc * (L >= 3 ? 0.16 * hop : L >= 0 ? 0.035 * hop : 0);
      c.p.rotation.z = 0.05 * Math.sin((Math.PI * ph) / 2);
      const up = L >= 3 || (L >= 2 && c.wave);
      c.arms.forEach((a, k) => {
        const sd = k ? 1 : -1;
        const raise = up ? Math.PI * 0.88 + 0.12 * Math.sin(TAU * ph) : 0.12;
        a.rotation.z += (sd * raise - a.rotation.z) * Math.min(1, (s.dt || 0.016) * 8);
      });
    }

    // luces de color sobre la banda
    this.lights.forEach((l, k) => {
      l.intensity = L < 0 ? 0 : 18 + 30 * energy;
      l.position.x = (k ? 1 : -1) * 3.5 + 2.5 * Math.sin((TAU * b) / 8 + k * 2);
      l.color.copy(col(k + 1));
    });
  }
}
