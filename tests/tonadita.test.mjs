import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TONADITA, TONADITA_KEYS, syllables, noteMidi, tonaditaShape } from '../js/tonadita.js';

const PA = (n) => Array(n).fill('pa');

test('la tonadita sigue el ritmo pedido: pam, pa pa pa pa pam...', () => {
  assert.deepEqual(TONADITA.map(syllables), [
    ['pam'],
    [...PA(4), 'pam'],
    [...PA(4), 'pam'],
    [...PA(4), 'pam', 'pam', 'pam', 'pam'],
    ['pam', ...PA(4), 'pam'],
    [...PA(4), 'pam', 'pam', 'pam', 'pam'],
  ]);
});

test('solo la última frase cierra (con arpa) y termina en la tónica, sol', () => {
  assert.deepEqual(TONADITA.map((p) => !!p.end), [false, false, false, false, false, true]);
  const last = TONADITA.at(-1).mel.at(-1)[1];
  assert.equal(noteMidi(last) % 12, 7);
});

test('todas las notas están en sol mayor y en el registro de las muestras', () => {
  const G_MAJOR = new Set([7, 9, 11, 0, 2, 4, 6]);
  for (const p of TONADITA) {
    const notes = [...p.mel.map((e) => e[1]), ...(p.bass || []).map((e) => e[1]), ...(p.chord || []).flatMap((e) => e[1])];
    for (const n of notes) assert.ok(G_MAJOR.has(noteMidi(n) % 12), `${n} fuera de tono`);
    const top = Math.max(...p.mel.map((e) => noteMidi(e[1])));
    assert.ok(top + Math.max(...TONADITA_KEYS) <= noteMidi('C5') + 4, 'melodía demasiado aguda para el piano');
  }
});

test('las notas en pantalla van de 0 a 1', () => {
  const s = tonaditaShape();
  assert.equal(s.length, TONADITA.length);
  assert.equal(Math.min(...s), 0);
  assert.equal(Math.max(...s), 1);
});

test('noteMidi lee sostenidos y bemoles', () => {
  assert.equal(noteMidi('C4'), 60);
  assert.equal(noteMidi('F#4'), 66);
  assert.equal(noteMidi('Bb3'), 58);
});
