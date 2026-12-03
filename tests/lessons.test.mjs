import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, BANKS } from '../js/questions.js';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const isText = (x) => typeof x === 'string' && x.trim().length > 0;

test('hay 7 lecciones en orden y cada una tiene su banco', () => {
  assert.equal(LESSONS.length, 7);
  assert.deepEqual(LESSONS.map((l) => l.level), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(LESSONS.map((l) => l.numeral), NUMERALS);
  assert.deepEqual(LESSONS.map((l) => String(l.level)), Object.keys(BANKS));
});

test('títulos y descripciones caben en la tarjeta', () => {
  for (const l of LESSONS) {
    assert.ok(isText(l.title) && l.title.length <= 22, `lección ${l.numeral}: título de ${l.title.length} letras`);
    assert.ok(isText(l.blurb) && l.blurb.length <= 60, `lección ${l.numeral}: descripción de ${l.blurb.length} letras`);
  }
});

test('cada lección tiene de 2 a 4 reglas con 2 o 3 ejemplos [inglés, español]', () => {
  for (const l of LESSONS) {
    assert.ok(Array.isArray(l.rules) && l.rules.length >= 2 && l.rules.length <= 4, `lección ${l.numeral}: ${l.rules?.length} reglas`);
    for (const r of l.rules) {
      const where = `lección ${l.numeral}, regla "${r.title}"`;
      assert.ok(isText(r.title) && isText(r.text), `${where} sin título o texto`);
      assert.ok(Array.isArray(r.examples) && r.examples.length >= 2 && r.examples.length <= 3, `${where}: ${r.examples?.length} ejemplos`);
      for (const ex of r.examples) {
        assert.ok(Array.isArray(ex) && ex.length === 2 && isText(ex[0]) && isText(ex[1]), `${where}: ejemplo mal formado ${JSON.stringify(ex)}`);
      }
    }
  }
});

test('cada banco tiene al menos 30 preguntas bien formadas', () => {
  for (const [level, bank] of Object.entries(BANKS)) {
    assert.ok(bank.length >= 30, `lección ${level}: solo ${bank.length} preguntas`);
    for (const q of bank) {
      const where = `lección ${level}: "${q.s}"`;
      assert.equal(q.s.split('___').length, 2, `${where} debe tener exactamente un ___`);
      assert.ok(q.s.length <= 60, `${where} es muy larga (${q.s.length})`);
      assert.ok(Array.isArray(q.bad) && q.bad.length === 3, `${where} debe tener 3 distractores`);
      const all = [q.ok, ...q.bad];
      assert.ok(all.every(isText), `${where} tiene una opción vacía`);
      assert.equal(new Set(all).size, 4, `${where} tiene opciones repetidas`);
      for (const o of all) assert.ok(o.length <= 22, `${where}: opción muy larga "${o}"`);
      assert.ok(isText(q.es), `${where} sin traducción`);
      assert.ok(isText(q.why) && q.why.length <= 110, `${where}: explicación de ${q.why?.length} letras`);
    }
  }
});

test('ninguna oración se repite entre lecciones', () => {
  const seen = new Map();
  for (const [level, bank] of Object.entries(BANKS)) {
    for (const q of bank) {
      assert.ok(!seen.has(q.s), `"${q.s}" está en la lección ${seen.get(q.s)} y en la ${level}`);
      seen.set(q.s, level);
    }
  }
});

test('las lecciones de solo -ing (I, III, IV, V) siempre responden con -ing', () => {
  for (const level of [1, 3, 4, 5]) {
    for (const q of BANKS[level]) assert.ok(q.ok.endsWith('ing'), `lección ${level}: "${q.s}" responde "${q.ok}"`);
  }
});

test('ningún sujeto ofrece «To + verbo» (también sería correcto)', () => {
  for (const [level, bank] of Object.entries(BANKS)) {
    for (const q of bank) {
      if (!q.s.startsWith('___')) continue;
      assert.ok(!q.bad.some((b) => /^to /i.test(b)), `lección ${level}: "${q.s}" ofrece to como sujeto`);
    }
  }
});
