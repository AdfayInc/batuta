import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classSteps, QUIZ_SIZE } from '../js/clase.js';
import { LESSONS, BANKS } from '../js/questions.js';

globalThis.window = globalThis.window || {};
const { speakable } = await import('../js/voice.js');

test('cada clase: bienvenida, una por regla, examen y final', () => {
  for (const l of LESSONS) {
    const steps = classSteps(l, BANKS[l.level]);
    assert.equal(steps[0].type, 'intro');
    assert.equal(steps.at(-1).type, 'end');
    assert.equal(steps.filter((s) => s.type === 'rule').length, l.rules.length);
    const quiz = steps.filter((s) => s.type === 'quiz');
    assert.equal(quiz.length, QUIZ_SIZE);
    for (const q of quiz) {
      assert.equal(q.opts.length, 4);
      assert.ok(q.opts.includes(q.q.ok));
      assert.ok(q.q.s.includes('___'));
    }
    assert.equal(new Set(quiz.map((q) => q.q.s)).size, QUIZ_SIZE, 'sin preguntas repetidas');
  }
});

test('la voz: -ing letra por letra en inglés, natural en español', () => {
  assert.equal(speakable('Verb plus -ing.'), 'Verb plus i n g.');
  assert.equal(speakable('play → playing'), 'play, playing');
  assert.equal(speakable('consonante + vocal (OPen, VISit) y -ing', 'es'), 'consonante más vocal (open, visit) y ing');
  assert.equal(speakable('lie → lying', 'es'), 'lie, lying');
});

test('las frases en español traen lo que se dice y el subtítulo en inglés', async () => {
  const { LINES, spokenText, subtitleText } = await import('../js/voice.js');
  const es = Object.entries(LINES).filter(([, l]) => l.lang === 'es');
  assert.ok(es.length >= 15);
  for (const [id, l] of es) {
    assert.ok(l.es && l.en, id);
    assert.equal(spokenText(l), l.es);
    assert.equal(subtitleText(l), l.en);
  }
  assert.equal(spokenText(LINES['regano-problema']), 'What is your problem, bro?');
});
