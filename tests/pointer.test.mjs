import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LM, HAND, readHands, pickHand, neutralFor, roomFrom, reachFor, cursorFrom, zoneAt, PointerTracker, toImage, DEFAULT_NEUTRAL,
} from '../js/pointer.js';

const ASPECT = 4 / 3;

// Pose como la de tu cámara sentado: hombros a 65% de la altura, imagen SIN espejo
// (el hombro derecho de la persona aparece a la izquierda de la imagen).
function seatedPose({ rWrist = { x: 0.36, y: 0.92 }, lWrist = { x: 0.66, y: 1.1 }, lVis = 0.1 } = {}) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  lm[LM.R_SHOULDER] = { x: 0.3, y: 0.65, visibility: 1 };
  lm[LM.L_SHOULDER] = { x: 0.62, y: 0.65, visibility: 1 };
  lm[LM.R_WRIST] = { ...rWrist, visibility: 0.9 };
  lm[LM.L_WRIST] = { ...lWrist, visibility: lVis };
  lm[LM.R_INDEX] = { x: rWrist.x, y: rWrist.y - 0.05, visibility: 0.9 };
  lm[LM.L_INDEX] = { x: lWrist.x, y: lWrist.y - 0.05, visibility: lVis };
  return lm;
}

function hand(wrist, tip) {
  const h = Array.from({ length: 21 }, () => ({ x: wrist.x, y: wrist.y, z: 0 }));
  h[HAND.WRIST] = { ...wrist, z: 0 };
  h[HAND.INDEX_MCP] = { x: (wrist.x + tip.x) / 2, y: (wrist.y + tip.y) / 2, z: 0 };
  h[HAND.INDEX_TIP] = { ...tip, z: 0 };
  return h;
}

test('el puntero sigue la punta del dedo, no la muñeca', () => {
  const lm = seatedPose();
  const hands = [hand({ x: 0.36, y: 0.92 }, { x: 0.37, y: 0.8 })];
  const r = readHands(lm, hands, ASPECT);
  assert.equal(r.right.src, 'finger');
  assert.ok(r.right.y < r.right.wrist.y, 'la punta del dedo está más arriba que la muñeca');
  const img = toImage(r.frame, r.right);
  assert.ok(Math.abs(img.x - 0.37) < 1e-9 && Math.abs(img.y - 0.8) < 1e-9);
});

test('cada mano detectada se asigna al lado más cercano', () => {
  const lm = seatedPose({ lWrist: { x: 0.7, y: 0.9 }, lVis: 0.9 });
  const right = hand({ x: 0.36, y: 0.92 }, { x: 0.37, y: 0.8 });
  const left = hand({ x: 0.7, y: 0.9 }, { x: 0.69, y: 0.78 });
  const r = readHands(lm, [left, right], ASPECT);
  assert.equal(r.right.hand, right);
  assert.equal(r.left.hand, left);
});

test('sentado con la cámara cortando en el pecho, "abajo" se alcanza dentro de la imagen', () => {
  const lm = seatedPose();
  const restTip = { x: 0.37, y: 0.85 };
  const r0 = readHands(lm, [hand({ x: 0.36, y: 0.95 }, restTip)], ASPECT);
  const n = { x: r0.right.x, y: r0.right.y }; // descanso calibrado
  const room = roomFrom(r0.frame, n);
  assert.ok(room.down < 0.4, `poco espacio abajo (${room.down.toFixed(2)})`);
  const reach = reachFor(room, 1);
  const zoneForTip = (tip) => {
    const w = { x: tip.x - 0.01, y: tip.y + 0.1 };
    const r = readHands(seatedPose({ rWrist: w }), [hand(w, tip)], ASPECT);
    assert.equal(r.right.src, 'finger');
    const c = cursorFrom(r.right, n, reach);
    return zoneAt(c.x, c.y);
  };
  assert.equal(zoneForTip(restTip), null);
  assert.equal(zoneForTip({ x: 0.37, y: 0.94 }), 'down'); // 9% de la imagen hacia abajo, aún dentro
  assert.equal(zoneForTip({ x: 0.37, y: 0.62 }), 'up');
  assert.equal(zoneForTip({ x: 0.2, y: 0.85 }), 'right'); // imagen sin espejo: más a la izquierda = tu derecha
  assert.equal(zoneForTip({ x: 0.55, y: 0.85 }), 'left');
});

test('con mucho espacio, el alcance base es medio ancho de hombros en todas direcciones', () => {
  const room = { up: 3, down: 3, left: 3, right: 3 };
  const reach = reachFor(room, 1);
  assert.deepEqual(reach, { up: 0.5, down: 0.5, left: 0.5, right: 0.5 });
  const n = { x: 0, y: 0 };
  assert.equal(zoneAt(...Object.values(cursorFrom({ x: 0, y: 0.45 }, n, reach))), null);
  assert.equal(zoneAt(...Object.values(cursorFrom({ x: 0, y: 0.55 }, n, reach))), 'down');
});

test('la sensibilidad acorta el recorrido', () => {
  const room = { up: 3, down: 3, left: 3, right: 3 };
  assert.ok(reachFor(room, 1.5).down < reachFor(room, 1).down);
});

test('si se pierde el dedo un instante, el puntero no salta a la muñeca', () => {
  const lm = seatedPose();
  const pt = new PointerTracker();
  const withFinger = readHands(lm, [hand({ x: 0.36, y: 0.92 }, { x: 0.37, y: 0.8 })], ASPECT);
  const a = pt.point(withFinger.right, 'right', 0);
  const noFinger = readHands(lm, [], ASPECT);
  const b = pt.point(noFinger.right, 'right', 300);
  assert.equal(b.src, 'estimate');
  assert.ok(Math.abs(a.y - b.y) < 1e-9, 'misma altura estimada');
  const c = pt.point(noFinger.right, 'right', 5000);
  assert.notEqual(c.src, 'estimate', 'después de un rato vuelve a usar el cuerpo');
});

test('modo automático: no elige la mano que descansa abajo, y no salta por poco', () => {
  const lm = seatedPose();
  const r = readHands(lm, [hand({ x: 0.36, y: 0.92 }, { x: 0.37, y: 0.8 })], ASPECT);
  assert.equal(pickHand(r, 'auto', null), 'right');
  assert.equal(pickHand(r, 'auto', 'right'), 'right');
  assert.equal(pickHand(r, 'left', 'right'), 'left');
});

test('el descanso de la mano izquierda es el espejo de la derecha', () => {
  assert.deepEqual(neutralFor('right', DEFAULT_NEUTRAL), { x: DEFAULT_NEUTRAL.x, y: DEFAULT_NEUTRAL.y });
  assert.deepEqual(neutralFor('left', DEFAULT_NEUTRAL), { x: -DEFAULT_NEUTRAL.x, y: DEFAULT_NEUTRAL.y });
});

test('sin hombros visibles no hay lectura', () => {
  const lm = seatedPose();
  lm[LM.L_SHOULDER].visibility = 0.1;
  assert.equal(readHands(lm, [], ASPECT), null);
});
