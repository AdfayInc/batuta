import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, judge, moodFor, triesLeft, LEVELS, levelById, forLevel } from '../js/game.js';

const Q = { correctDir: 'up', options: { up: 'a', down: 'b', left: 'c', right: 'd' } };

test('la banda se enoja con errores seguidos y se calma con un acierto', () => {
  const g = createGame(20);
  assert.equal(moodFor(g), 0);
  judge(g, Q, 'down');
  assert.equal(g.missStreak, 1);
  assert.equal(moodFor(g), 1);
  judge(g, Q, 'down');
  assert.equal(moodFor(g), 2);
  judge(g, Q, null);
  assert.equal(moodFor(g), 3);
  judge(g, Q, 'up');
  assert.equal(g.missStreak, 0);
  assert.equal(moodFor(g), 0);
});

test('cuatro errores seguidos: la orquesta se detiene (ánimo 4)', () => {
  const g = createGame(20);
  for (let i = 0; i < 4; i++) judge(g, Q, 'left');
  assert.equal(g.over, true);
  assert.equal(moodFor(g), 4);
});

test('si solo aguanta un fallo más, un solo error ya enoja a la banda', () => {
  const g = createGame(20);
  // 100 → 75 → 50 → 58 → 33 → 41 → 16
  for (const d of ['left', 'left', 'up', 'left', 'up', 'left']) judge(g, Q, d);
  assert.ok(g.harmony <= 25 && !g.over, `afinación ${g.harmony}`);
  assert.equal(g.missStreak, 1);
  assert.equal(triesLeft(g), 1);
  assert.equal(moodFor(g), 3);
});

test('cada dificultad aguanta sus fallos seguidos', () => {
  for (const level of LEVELS) {
    const g = createGame(30, level);
    for (let i = 1; i < level.tries; i++) {
      judge(g, Q, 'left');
      assert.equal(g.over, false, `${level.id}: se detuvo en el fallo ${i}`);
      assert.equal(triesLeft(g), level.tries - i);
    }
    judge(g, Q, 'left');
    assert.equal(g.over, true, `${level.id}: no se detuvo en el fallo ${level.tries}`);
  }
  assert.equal(levelById('nada').id, 'medio');
});

test('en fácil la banda se enoja poco a poco; en extremo, al primer error', () => {
  const easy = createGame(30, levelById('facil'));
  const moods = [];
  for (let i = 0; i < 11; i++) {
    judge(easy, Q, null);
    moods.push(moodFor(easy));
  }
  assert.deepEqual(moods.slice(0, 3), [1, 2, 3]);
  assert.equal(moods[10], 3);
  const hard = createGame(30, levelById('extremo'));
  judge(hard, Q, 'down');
  assert.equal(moodFor(hard), 3);
});

test('la dificultad cambia el tiempo y el tempo de la canción', () => {
  const song = { id: 'x', bpm: 100, windowBars: 2 };
  assert.deepEqual([forLevel(song, levelById('facil')).windowBars, forLevel(song, levelById('medio')).windowBars], [3, 2]);
  assert.equal(forLevel(song, levelById('extremo')).bpm, 115);
  assert.equal(song.windowBars, 2);
});
