// La tonadita de "Probar la batuta": cada acierto seguido toca la siguiente frase; un fallo la
// regresa al principio. Seis aciertos seguidos la tocan completa y la siguiente vuelta sube un tono.
//
// El ritmo:  pam · pa pa pa pa pam · pa pa pa pa pam · pa pa pa pa pam pam pam pam ·
//            pam pa pa pa pa pam · pa pa pa pa pam pam pam pam
// Melodía original en sol mayor. Los "pa" son semicorcheas; los "pam", notas largas con acento.
//
// Cada frase: mel = [pulso, nota, duración en pulsos], bass = contrabajo, chord = mano izquierda
// del piano, clap = pulsos con palmas. end = la última (al final suena el arpa).

export const TONADITA_BPM = 116;
export const TONADITA_KEYS = [0, 2, 4]; // semitonos: cada vuelta completa sube un tono (y luego regresa)

export const TONADITA = [
  // pam
  { mel: [[0, 'D4', 1.5]], bass: [[0, 'G2', 1.5]], chord: [[0, ['G3', 'B3'], 1.5]] },
  // pa pa pa pa pam
  {
    mel: [[0, 'B3', 0.25], [0.25, 'C4', 0.25], [0.5, 'D4', 0.25], [0.75, 'E4', 0.25], [1, 'D4', 1]],
    bass: [[1, 'G2', 1]],
    chord: [[1, ['G3', 'B3'], 1]],
  },
  // pa pa pa pa pam
  {
    mel: [[0, 'C4', 0.25], [0.25, 'D4', 0.25], [0.5, 'E4', 0.25], [0.75, 'F#4', 0.25], [1, 'E4', 1]],
    bass: [[1, 'C3', 1]],
    chord: [[1, ['G3', 'C4'], 1]],
  },
  // pa pa pa pa pam pam pam pam
  {
    mel: [[0, 'D4', 0.25], [0.25, 'E4', 0.25], [0.5, 'F#4', 0.25], [0.75, 'G4', 0.25], [1, 'A4', 0.5], [1.5, 'F#4', 0.5], [2, 'D4', 0.5], [2.5, 'A3', 0.75]],
    bass: [[1, 'D3', 1], [2, 'A2', 1]],
    chord: [[1, ['F#3', 'A3'], 0.5], [2, ['F#3', 'C4'], 0.5]],
    clap: [1, 1.5, 2, 2.5],
  },
  // pam pa pa pa pa pam
  {
    mel: [[0, 'B4', 0.75], [1, 'A4', 0.25], [1.25, 'G4', 0.25], [1.5, 'F#4', 0.25], [1.75, 'E4', 0.25], [2, 'D4', 1]],
    bass: [[0, 'E3', 1], [2, 'B2', 1]],
    chord: [[0, ['G3', 'B3'], 0.75], [2, ['G3', 'B3'], 1]],
  },
  // pa pa pa pa pam pam pam pam
  {
    mel: [[0, 'E4', 0.25], [0.25, 'F#4', 0.25], [0.5, 'G4', 0.25], [0.75, 'A4', 0.25], [1, 'B4', 0.5], [1.5, 'A4', 0.5], [2, 'F#4', 0.5], [2.5, 'G4', 1.5]],
    bass: [[1, 'C3', 0.5], [1.5, 'A2', 0.5], [2, 'D3', 0.5], [2.5, 'G2', 1.5]],
    chord: [[1, ['E3', 'G3'], 0.5], [2, ['F#3', 'C4'], 0.5], [2.5, ['G3', 'B3', 'D4'], 1.5]],
    clap: [1, 1.5, 2, 2.5],
    end: true,
  },
];

// Arpa al completar la tonadita (sol mayor hacia arriba).
export const TONADITA_FIN = ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5'];

// Instrumentos (preset de samples.js y ajuste de volumen en dB).
export const TONADITA_VOICES = { mel: ['piano', 6], chord: ['piano', -1], bass: ['cbass', 3], clap: ['claps', -9], harp: ['harp', 3] };

// "pa" o "pam" de cada nota de la melodía, para comprobar el ritmo.
export const syllables = (phrase) => phrase.mel.map(([, , d]) => (d >= 0.5 ? 'pam' : 'pa'));

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteMidi(n) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  return (Number(m[3]) + 1) * 12 + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

// Altura (0 abajo .. 1 arriba) de la última nota de cada frase: así se dibujan las notas en pantalla.
export function tonaditaShape() {
  const last = TONADITA.map((p) => noteMidi(p.mel[p.mel.length - 1][1]));
  const lo = Math.min(...last);
  const hi = Math.max(...last);
  return last.map((m) => (hi === lo ? 0.5 : (m - lo) / (hi - lo)));
}
