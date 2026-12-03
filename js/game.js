// Reglas del juego, sin DOM ni audio.

export const HARMONY = { start: 100, hit: 8, miss: 25 };

// Dificultad: cuántos fallos aguanta la orquesta (la afinación se reparte entre ellos),
// cuánto devuelve un acierto, compases extra para contestar, tempo y si se ve la traducción.
export const LEVELS = [
  { id: 'facil', name: 'Fácil', tries: 12, hit: 12, extraBars: 1, tempo: 1, translate: true, blurb: 'La orquesta aguanta 12 fallos y tienes un compás más para contestar.' },
  { id: 'medio', name: 'Medio', tries: 7, hit: 10, extraBars: 0, tempo: 1, translate: true, blurb: 'La orquesta aguanta 7 fallos.' },
  { id: 'dificil', name: 'Difícil', tries: 4, hit: 8, extraBars: 0, tempo: 1, translate: true, context: true, blurb: 'La orquesta aguanta 4 fallos. En el tema I ya no ves el verbo: hay gerundios parecidos y el contexto decide.' },
  { id: 'extremo', name: 'Extremo', tries: 2, hit: 6, extraBars: 0, tempo: 1.15, translate: false, context: true, blurb: 'Aguanta 2 fallos, la música va más rápido, no ves la traducción ni el verbo: solo el contexto.' },
];
export const DEFAULT_LEVEL = 'medio';

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS.find((l) => l.id === DEFAULT_LEVEL);
}

// La canción ajustada a la dificultad (más compases para contestar, o más rápida).
export function forLevel(song, level) {
  return { ...song, windowBars: song.windowBars + (level.extraBars || 0), bpm: Math.round(song.bpm * (level.tempo || 1)) };
}

// Capas de la orquesta según la racha: 0 = base, 1 = melodía, 2 = arpa y metales, 3 = percusión.
export function layersFor(combo) {
  if (combo >= 5) return 3;
  if (combo >= 3) return 2;
  if (combo >= 1) return 1;
  return 0;
}

export function createGame(total, level = levelById('dificil')) {
  return {
    total,
    level: level.id,
    tries: level.tries,
    miss: HARMONY.start / level.tries,
    hit: level.hit,
    answered: 0,
    correct: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    missStreak: 0,
    harmony: HARMONY.start,
    sour: false,
    over: false,
    log: [],
  };
}

// Evalúa la respuesta a una pregunta preparada (ver prepareQuestion). selectedDir puede ser null (no contestó).
export function judge(g, q, selectedDir) {
  const ok = selectedDir != null && selectedDir === q.correctDir;
  let points = 0;
  g.answered += 1;
  if (ok) {
    g.combo += 1;
    g.missStreak = 0;
    g.correct += 1;
    g.bestCombo = Math.max(g.bestCombo, g.combo);
    points = Math.round(100 * (1 + Math.min(g.combo - 1, 8) * 0.125));
    g.score += points;
    g.harmony = Math.min(HARMONY.start, g.harmony + g.hit);
    g.sour = false;
  } else {
    g.combo = 0;
    g.missStreak += 1;
    g.harmony = Math.max(0, g.harmony - g.miss);
    if (g.harmony < 1e-6) g.harmony = 0;
    g.sour = true;
  }
  g.over = g.harmony <= 0;
  g.log.push({ q, picked: selectedDir ? q.options[selectedDir] : null, ok });
  return { ok, points, layers: layersFor(g.combo), sour: g.sour, over: g.over };
}

// Fallos que todavía aguanta la orquesta antes de detenerse.
export function triesLeft(g) {
  return Math.max(0, Math.ceil(g.harmony / g.miss - 1e-6));
}

// Ánimo de la banda: 0 tranquila, 1 te voltean a ver (un error), 2 algunos dejan de tocar,
// 3 se enojan: avientan su instrumento y se van (también si ya solo aguanta un fallo más),
// 4 la orquesta se detuvo.
export function moodFor(g) {
  if (g.over) return 4;
  if (!g.missStreak) return 0;
  const left = triesLeft(g);
  if (g.missStreak >= 3 || left <= 1) return 3;
  if (g.missStreak === 2 || left <= 2) return 2;
  return 1;
}

export function accuracy(g) {
  return g.answered ? g.correct / g.answered : 0;
}

export function grade(g) {
  if (g.over) return '—';
  const a = g.correct / g.total;
  if (a >= 0.95) return 'S';
  if (a >= 0.85) return 'A';
  if (a >= 0.7) return 'B';
  if (a >= 0.5) return 'C';
  return 'D';
}
