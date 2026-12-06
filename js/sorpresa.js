// La canción sorpresa: se desbloquea al dar clic en "Visita Adfay" (la empresa que hizo Batuta).
// Sin DOM ni audio, para poder probarla en node: quien llama le pasa el almacenamiento
// (localStorage en el navegador) y los parámetros de la dirección.
//
// El premio se cobra una sola vez: el primer clic lo guarda y avisa (celebración); los demás
// solo abren Adfay. ?sorpresa=1 en la dirección la muestra desbloqueada sin visitar (para probar),
// sin guardar nada.

export const SORPRESA_SONG = 'codigo'; // id de la canción en songs.js
export const SORPRESA_KEY = 'batuta.sorpresa';
export const VISIT_URL = 'https://adfay.io/?utm_source=batuta&utm_medium=juego&utm_campaign=visita';

// ¿Ya la tiene? (guardada, o forzada con ?sorpresa=1)
export function isUnlocked(storage, params) {
  if (params?.get?.('sorpresa') === '1') return true;
  try {
    return !!storage?.getItem(SORPRESA_KEY);
  } catch {
    return false; // sin almacenamiento (modo privado estricto): solo cuenta lo de esta visita
  }
}

// Desbloquea. Devuelve true solo la primera vez (cuando hay que celebrar); si ya estaba guardada,
// no la vuelve a guardar ni a anunciar. Si no se puede guardar, igual cuenta para esta visita.
// shown: false hasta que la celebración se vea (ver markShown).
export function unlock(storage, now = new Date()) {
  try {
    if (storage.getItem(SORPRESA_KEY)) return false;
    storage.setItem(SORPRESA_KEY, JSON.stringify({ at: now.toISOString(), shown: false }));
  } catch {
    // sin almacenamiento: se celebra igual
  }
  return true;
}

function read(storage) {
  try {
    return JSON.parse(storage.getItem(SORPRESA_KEY)) || null;
  } catch {
    return null;
  }
}

// ¿Se desbloqueó pero la celebración no se alcanzó a ver? (por ejemplo, si el navegador abrió
// Adfay en esta misma pestaña). Al volver a Batuta se celebra entonces, una sola vez.
export function pendingCelebration(storage) {
  const s = read(storage);
  return !!s && s.shown === false;
}

// La celebración ya se vio: no se vuelve a anunciar.
export function markShown(storage) {
  const s = read(storage);
  if (!s || s.shown !== false) return;
  try {
    storage.setItem(SORPRESA_KEY, JSON.stringify({ ...s, shown: true }));
  } catch {
    // sin almacenamiento: no pasa nada
  }
}

// Canciones que se pueden tocar ahora (la sorpresa con candado no).
export function playable(songs, unlocked) {
  return songs.filter((s) => !s.surprise || unlocked);
}
