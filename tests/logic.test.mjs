import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANKS, DIRS, mulberry32, prepareQuestion, pickRound } from '../js/questions.js';
import { zoneAt, DwellSelector, OneEuro, StillDetector } from '../js/pointer.js';
import { createGame, judge, layersFor, grade } from '../js/game.js';

test('cada pregunta está bien formada', () => {
  for (const [level, bank] of Object.entries(BANKS)) {
    assert.ok(bank.length >= 30, `lección ${level} tiene pocas preguntas`);
    const seen = new Set();
    for (const q of bank) {
      const where = `lección ${level}: "${q.s}"`;
      assert.equal(q.s.split('___').length, 2, `${where} debe tener exactamente un ___`);
      assert.equal(q.bad.length, 3, `${where} debe tener 3 distractores`);
      const all = [q.ok, ...q.bad];
      assert.equal(new Set(all).size, 4, `${where} tiene opciones repetidas`);
      assert.ok(q.es && q.why, `${where} sin traducción o explicación`);
      assert.ok(!seen.has(q.s), `${where} está repetida`);
      seen.add(q.s);
      if (Number(level) === 1) assert.ok(q.v && q.ok.endsWith('ing'), `${where} la lección I necesita verbo y respuesta -ing`);
    }
  }
});

test('las lecciones VI y VII no se pueden ganar eligiendo siempre -ing', () => {
  for (const level of [6, 7]) {
    const toCount = BANKS[level].filter((q) => q.ok.startsWith('to ')).length;
    assert.ok(toCount >= 8, `lección ${level} solo tiene ${toCount} respuestas con "to"`);
    const ingCount = BANKS[level].filter((q) => q.ok.endsWith('ing')).length;
    assert.ok(ingCount >= 8, `lección ${level} solo tiene ${ingCount} respuestas con -ing`);
  }
});

test('prepareQuestion reparte las 4 opciones y marca la correcta', () => {
  const q = prepareQuestion(BANKS[1][0], mulberry32(7));
  assert.deepEqual(Object.keys(q.options).sort(), [...DIRS].sort());
  assert.equal(q.options[q.correctDir], BANKS[1][0].ok);
  assert.equal(new Set(Object.values(q.options)).size, 4);
});

test('pickRound devuelve n preguntas distintas', () => {
  const r = pickRound(BANKS[2], 20, mulberry32(1));
  assert.equal(r.length, 20);
  assert.equal(new Set(r.map((q) => q.s)).size, 20);
});

test('si la canción pide más preguntas que el tema, da otra vuelta sin repetir seguidas', () => {
  const bank = BANKS[3];
  const r = pickRound(bank, bank.length + 10, mulberry32(7));
  assert.equal(r.length, bank.length + 10);
  assert.equal(new Set(r.slice(0, bank.length).map((q) => q.s)).size, bank.length);
  for (let i = 1; i < r.length; i++) assert.notEqual(r[i].s, r[i - 1].s, `pregunta repetida seguida en ${i}`);
});

test('la respuesta correcta no cae siempre en la misma dirección', () => {
  const r = pickRound(BANKS[3], 24, mulberry32(3));
  const dirs = new Set(r.map((q) => q.correctDir));
  assert.equal(dirs.size, 4);
});

// --- puntero ---
test('zoneAt: centro muerto y cuatro sectores', () => {
  assert.equal(zoneAt(0.5, 0.5), null);
  assert.equal(zoneAt(0.5, 0.05), 'up');
  assert.equal(zoneAt(0.5, 0.95), 'down');
  assert.equal(zoneAt(0.05, 0.5), 'left');
  assert.equal(zoneAt(0.95, 0.5), 'right');
  // casi diagonal: mantiene la anterior
  assert.equal(zoneAt(0.9, 0.12, 0.35, 'up'), 'up');
  assert.equal(zoneAt(0.9, 0.12, 0.35, 'right'), 'right');
});

test('DwellSelector necesita mantenerse y conserva la elección al volver al centro', () => {
  const d = new DwellSelector(150);
  assert.equal(d.update('left', 0), null);
  assert.equal(d.update('left', 100), null);
  assert.equal(d.update('left', 160), 'left');
  assert.equal(d.update(null, 200), 'left');
  assert.equal(d.update('up', 250), 'left');
  assert.equal(d.update('up', 420), 'up');
  d.reset();
  assert.equal(d.selected, null);
});

test('OneEuro suaviza sin quedarse atrás', () => {
  const f = new OneEuro();
  let v = 0;
  for (let t = 0; t <= 1000; t += 33) v = f.filter(t < 500 ? 0 : 1, t);
  assert.ok(v > 0.95, `quedó en ${v}`);
});

// --- reglas ---
test('racha, puntos, capas y afinación', () => {
  const qs = pickRound(BANKS[2], 10, mulberry32(5));
  const g = createGame(10);
  let r = judge(g, qs[0], qs[0].correctDir);
  assert.equal(r.ok, true);
  assert.equal(r.points, 100);
  assert.equal(r.layers, 1);
  r = judge(g, qs[1], qs[1].correctDir);
  assert.equal(r.points, 113);
  const wrong = DIRS.find((d) => d !== qs[2].correctDir);
  r = judge(g, qs[2], wrong);
  assert.equal(r.ok, false);
  assert.equal(r.sour, true);
  assert.equal(r.layers, 0);
  assert.equal(g.harmony, 75);
  assert.equal(g.log[2].picked, qs[2].options[wrong]);
});

test('cuatro fallos seguidos detienen la orquesta; no contestar cuenta como fallo', () => {
  const qs = pickRound(BANKS[1], 4, mulberry32(9));
  const g = createGame(4);
  for (let i = 0; i < 3; i++) assert.equal(judge(g, qs[i], null).over, false);
  assert.equal(judge(g, qs[3], null).over, true);
  assert.equal(grade(g), '—');
});

test('layersFor y grade', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(layersFor), [0, 1, 1, 2, 2, 3, 3]);
  const g = createGame(20);
  g.correct = 19;
  assert.equal(grade(g), 'S');
  g.correct = 15;
  assert.equal(grade(g), 'B');
});

test('StillDetector calibra el descanso solo cuando la mano se queda quieta', () => {
  const s = new StillDetector(900, 0.1);
  let r;
  for (let t = 0; t <= 600; t += 33) r = s.add({ x: 0.4 + (t % 66 ? 0.01 : 0), y: 0.7 }, t);
  assert.equal(r.mean, null);
  r = s.add({ x: 1.2, y: 0.7 }, 633); // se movió: vuelve a empezar
  assert.equal(r.progress, 0);
  for (let t = 666; t <= 1700; t += 33) r = s.add({ x: 1.2, y: 0.71 }, t);
  assert.ok(r.mean && Math.abs(r.mean.x - 1.2) < 0.01);
});
