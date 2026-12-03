import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANKS, LESSONS, prepareQuestion, pickRound, whyFor, mulberry32 } from '../js/questions.js';
import { classSteps, QUIZ_SIZE } from '../js/clase.js';
import { LEVELS } from '../js/game.js';

test('tema I: cada pregunta trae tres gerundios parecidos, bien escritos y distintos de las opciones', () => {
  for (const q of BANKS[1]) {
    assert.equal(q.alt?.length, 3, q.s);
    const ens = q.alt.map(([en]) => en);
    assert.equal(new Set(ens).size, 3, `${q.s}: repetidos`);
    for (const [en, es] of q.alt) {
      assert.match(en, /^[a-z]+ing$/, `${q.s}: ${en}`);
      assert.ok(es && es.length > 2, `${q.s}: falta la traducción de ${en}`);
      assert.notEqual(en, q.ok, `${q.s}: ${en} es la respuesta`);
      assert.ok(!q.bad.includes(en), `${q.s}: ${en} ya es distractor`);
    }
  }
});

test('Difícil y Extremo quitan la pista; Fácil y Medio la dejan', () => {
  const ctx = Object.fromEntries(LEVELS.map((l) => [l.id, !!l.context]));
  assert.deepEqual(ctx, { facil: false, medio: false, dificil: true, extremo: true });
});

test('sin pista: la correcta, su error típico y dos gerundios parecidos', () => {
  const rng = mulberry32(7);
  for (const q of BANKS[1]) {
    const p = prepareQuestion(q, rng, { context: true });
    const opts = Object.values(p.options);
    assert.equal(new Set(opts).size, 4, q.s);
    assert.ok(opts.includes(q.ok) && opts.includes(q.bad[0]), q.s);
    assert.equal(opts.filter((o) => q.alt.some(([en]) => en === o)).length, 2, q.s);
    assert.equal(p.options[p.correctDir], q.ok);
    assert.equal(p.v, null);
    assert.equal(p.base, q.v);
    // con pista, todo como antes
    const n = prepareQuestion(q, rng);
    assert.equal(n.v, q.v);
    assert.deepEqual(Object.values(n.options).sort(), [q.ok, ...q.bad].sort());
  }
});

test('los otros temas no cambian sin pista (no traen alt)', () => {
  for (const l of LESSONS.filter((x) => x.level !== 1)) {
    const round = pickRound(BANKS[l.level], 10, mulberry32(3), { context: true });
    for (const p of round) {
      assert.ok(!p.ctx);
      assert.deepEqual(Object.values(p.options).sort(), [p.ok, ...p.bad].sort());
    }
  }
});

test('la explicación cambia si elegiste un gerundio parecido', () => {
  const q = BANKS[1].find((x) => x.ok === 'beginning');
  assert.equal(whyFor(q, 'begining'), q.why);
  assert.equal(whyFor(q, null), q.why);
  const w = whyFor(q, 'begging');
  assert.match(w, /Significa «rogando»/);
  assert.match(w, /empezando/);
  assert.match(w, /beginning/);
});

test('la clase del tema I: la última pregunta del examen va sin pista; en Difícil, todas', () => {
  const l1 = LESSONS.find((l) => l.level === 1);
  const quiz = (mode) => classSteps(l1, BANKS[1], QUIZ_SIZE, mode).filter((s) => s.type === 'quiz');
  assert.deepEqual(quiz().map((s) => s.ctx), [false, false, true]);
  assert.deepEqual(quiz({ context: true }).map((s) => s.ctx), [true, true, true]);
  for (const s of quiz({ context: true })) {
    assert.equal(new Set(s.opts).size, 4);
    assert.ok(s.opts.includes(s.q.ok));
  }
  // en los otros temas el examen sigue igual
  const l2 = LESSONS.find((l) => l.level === 2);
  assert.ok(classSteps(l2, BANKS[2], QUIZ_SIZE, { context: true }).filter((s) => s.type === 'quiz').every((s) => !s.ctx));
});
