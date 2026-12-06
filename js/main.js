import { BANKS, LESSONS, DIRS, pickRound, whyFor } from './questions.js';
import {
  readHands, pickHand, neutralFor, roomFrom, reachFor, cursorFrom, toImage, zoneAt,
  OneEuro, DwellSelector, PointerTracker, StillDetector, DEFAULT_NEUTRAL, DEAD,
} from './pointer.js';
import { createGame, judge, layersFor, grade, moodFor, triesLeft, LEVELS, DEFAULT_LEVEL, levelById, forLevel } from './game.js';
import { SONGS, windowSeconds, questionCount, speedLabel, INTRO_BARS, OUTRO_BARS } from './songs.js';
import { Orchestra } from './music.js';
import { PoseTracker, drawPreview } from './camera.js';
import { Band, Maestro } from './band.js';
import { createClassroom } from './clase.js';
import { Baton } from './baton.js';
import { Voices, LINES, spokenText, subtitleText } from './voice.js';
import { coverSVG } from './covers.js';
import { TONADITA, TONADITA_KEYS, tonaditaShape } from './tonadita.js';
import { SORPRESA_SONG, isUnlocked, unlock, playable, pendingCelebration, markShown } from './sorpresa.js';

// ?preguntas=6 en la dirección: partidas cortas para practicar rápido. ?regano=1: siempre sale la escalerita al perder.
// ?sorpresa=1: la canción sorpresa desbloqueada sin visitar Adfay (no guarda nada).
const PARAMS = new URLSearchParams(location.search);
const FORCE_LECTURE = PARAMS.has('regano');
const SHORT_ROUND = Math.max(0, Math.min(24, Number(new URLSearchParams(location.search).get('preguntas')) || 0));

const Tone = window.Tone;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeJSON = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
const secs = (song) => windowSeconds(song).toLocaleString('es-MX', { maximumFractionDigits: 1 });

// ---------- ajustes guardados ----------
const SETTINGS_KEY = 'batuta.settings';
const BEST_KEY = 'batuta.best';
const SEEN_KEY = 'batuta.lessonsSeen'; // temas cuyas reglas ya leyó
// neutral = posición de descanso del dedo (mano derecha; la izquierda es el espejo), la calibra "Probar la batuta".
const settings = Object.assign({ control: 'camera', hand: 'auto', sens: 1, neutral: null, lesson: 1, level: DEFAULT_LEVEL, voices: true }, safeJSON(localStorage.getItem(SETTINGS_KEY)));
const best = safeJSON(localStorage.getItem(BEST_KEY)) || {};
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
const seen = new Set(safeJSON(localStorage.getItem(SEEN_KEY)) || []);
const markSeen = (level) => {
  seen.add(level);
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
};

// ---------- piezas ----------
const band = new Band($('#stage'));
const baton = new Baton($('#baton'));
const orchestra = new Orchestra();
// Si un músico se va o deja de tocar, su instrumento se calla.
orchestra.silent = () => band.silentRoles();
const voices = new Voices();
voices.on = settings.voices !== false;
voices.scan();
const video = $('#video');
const tracker = new PoseTracker(video);
const camEl = $('#cam');
const camCanvas = $('#camCanvas');
camCanvas.width = 480;
camCanvas.height = 360;
const optEl = Object.fromEntries(DIRS.map((d) => [d, $(`.opt[data-dir="${d}"]`)]));
const DIR_POS = { up: { x: 0.5, y: 0.16 }, down: { x: 0.5, y: 0.88 }, left: { x: 0.1, y: 0.5 }, right: { x: 0.9, y: 0.5 } };
const DIR_ES = { up: 'arriba', down: 'abajo', left: 'izquierda', right: 'derecha' };
const TO_ES = { up: 'hacia arriba', down: 'hacia abajo', left: 'a la izquierda', right: 'a la derecha' };
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- vidrio roto: cuando un músico avienta su instrumento contra la pantalla ----------
const crackCanvas = document.createElement('canvas');
crackCanvas.id = 'crack';
crackCanvas.setAttribute('aria-hidden', 'true');
document.body.appendChild(crackCanvas);
const crackCtx = crackCanvas.getContext('2d');
// Las grietas se quedan hasta que el limpiavidrios las repara (repair: 0 = rota, 1 = como nueva).
const cracks = [];
let crackDirty = false;
let shakeTimer = null;
const MAX_CRACKS = 6;

function crackAt(nx, ny) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = nx * w;
  const y = ny * h;
  const R = Math.min(w, h) * (0.17 + Math.random() * 0.07);
  const n = 11 + Math.floor(Math.random() * 5);
  const rays = [];
  for (let i = 0; i < n; i++) {
    let a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const len = R * (0.5 + Math.random() * 0.75);
    const steps = 4 + Math.floor(Math.random() * 3);
    const pts = [[x, y]];
    for (let k = 1; k <= steps; k++) {
      a += (Math.random() - 0.5) * 0.38;
      const r = (len * k) / steps;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    rays.push({ pts, width: 1.1 + Math.random() * 1.5 });
  }
  // anillos rotos entre rayos vecinos
  const rings = [];
  for (const f of [0.3, 0.6]) {
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.3) continue;
      const A = rays[i].pts;
      const Bp = rays[(i + 1) % n].pts;
      const p = A[Math.max(1, Math.round(f * (A.length - 1)))];
      const q = Bp[Math.max(1, Math.round(f * (Bp.length - 1)))];
      const mid = [(p[0] + q[0]) / 2 + (Math.random() - 0.5) * 10, (p[1] + q[1]) / 2 + (Math.random() - 0.5) * 10];
      rings.push({ pts: [p, mid, q], width: 0.8 + Math.random() * 0.7 });
    }
  }
  const hole = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const r = R * (0.05 + Math.random() * 0.04);
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
  cracks.push({ rays, rings, hole, at: performance.now(), nx, ny, repair: 0, fixed: false });
  if (cracks.length > MAX_CRACKS) cracks.splice(cracks.findIndex((c) => c !== repairing), 1);
}

function strokePath(pts, upto) {
  crackCtx.beginPath();
  crackCtx.moveTo(pts[0][0], pts[0][1]);
  const last = Math.max(1, Math.ceil(upto * (pts.length - 1)));
  for (let k = 1; k <= last; k++) crackCtx.lineTo(pts[k][0], pts[k][1]);
  crackCtx.stroke();
}

function drawCracks(now) {
  if (!cracks.length && !crackDirty) return;
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(window.innerWidth * pr);
  const H = Math.round(window.innerHeight * pr);
  if (crackCanvas.width !== W || crackCanvas.height !== H) {
    crackCanvas.width = W;
    crackCanvas.height = H;
  }
  crackCtx.setTransform(pr, 0, 0, pr, 0, 0);
  crackCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  crackDirty = cracks.length > 0;
  for (let i = cracks.length - 1; i >= 0; i--) {
    const c = cracks[i];
    const t = now - c.at;
    if (c.fixed) {
      cracks.splice(i, 1);
      continue;
    }
    const grow = Math.min(1, t / 110);
    crackCtx.globalAlpha = Math.max(0, 1 - c.repair);
    crackCtx.strokeStyle = '#000';
    crackCtx.lineCap = 'round';
    crackCtx.lineJoin = 'round';
    for (const r of c.rays) {
      crackCtx.lineWidth = r.width;
      strokePath(r.pts, grow);
    }
    if (grow >= 1) {
      for (const r of c.rings) {
        crackCtx.lineWidth = r.width;
        strokePath(r.pts, 1);
      }
    }
    crackCtx.beginPath();
    c.hole.forEach(([hx, hy], k) => (k ? crackCtx.lineTo(hx, hy) : crackCtx.moveTo(hx, hy)));
    crackCtx.closePath();
    crackCtx.fillStyle = '#fff';
    crackCtx.fill();
    crackCtx.lineWidth = 2;
    crackCtx.stroke();
  }
  crackCtx.globalAlpha = 1;
}

function clearCracks() {
  cracks.length = 0;
  crackDirty = true;
  repairing = null;
  band.janitorLeave(true);
}

// ---------- el limpiavidrios: cuando vuelves a acertar, baja a reparar las grietas ----------
let repairing = null;
if (band.jan) band.jan.talk = () => (voices.who === 'conserje' ? voices.level : 0);
function maybeRepair() {
  if (repairing || mode !== 'play' || !game || game.missStreak > 0 || band.lecturing) return;
  const c = cracks.find((x) => !x.fixed);
  if (!c) return;
  const arriving = !band.janitorBusy && (!band.jan || band.jan.phase === 'off' || band.jan.phase === 'up');
  repairing = c;
  if (arriving) setTimeout(() => voices.say(enOrEs(['conserje-tranquilo', 'conserje-sigue', 'conserje-quien'], ['conserje-es-tranquilo', 'conserje-es-quien'])), 1100);
  band.repairAt(c.nx, c.ny, (t) => {
    c.repair = Math.max(c.repair, t);
  }).then((done) => {
    if (repairing === c) repairing = null;
    if (!done) return;
    c.fixed = true;
    if (!cracks.some((x) => !x.fixed)) setTimeout(() => voices.say(enOrEs(['conserje-listo'], ['conserje-es-listo'])), 300);
    maybeRepair();
  });
}

function shake() {
  if (REDUCED) return;
  document.body.classList.remove('shake');
  void document.body.offsetWidth; // reinicia la animación
  document.body.classList.add('shake');
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => document.body.classList.remove('shake'), 450);
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
// Los músicos a veces reclaman en español.
// Casi siempre en inglés (es para practicarlo); de vez en cuando se les sale en español.
const enOrEs = (en, es, pEs = 0.15) => pickOne(Math.random() < pEs ? es : en);
band.onImpact = (x, y) => {
  crackAt(x, y);
  shake();
  orchestra.impact();
  setTimeout(() => voices.say(enOrEs(['banda-enserio', 'banda-ay', 'banda-quefue', 'banda-no'], ['banda-es-neta', 'banda-es-nomanches', 'banda-es-quefue', 'banda-es-renuncio'])), 250);
};

// ---------- la escalerita: si pierdes fallando casi todo, el más enojón te regaña ----------
// Cada regaño sale en inglés, en español o mezclado (spanglish).
function lectureLines() {
  // casi siempre en inglés; de vez en cuando mezclado o en español
  const r = Math.random();
  const mode = r < 0.8 ? 'en' : r < 0.92 ? 'mix' : 'es';
  const slot = (en, es) => pickOne(mode === 'en' ? en : mode === 'es' ? es : Math.random() < 0.5 ? en : es);
  return [
    slot(['regano-hey', 'regano-alto'], ['regano-es-oye']),
    slot(['regano-problema'], ['regano-es-bro']),
    slot(['regano-cerebro', 'regano-mil', 'regano-adivinar', 'regano-cansado', 'regano-disfrutas', 'regano-facil'], ['regano-es-mil', 'regano-es-cerebro', 'regano-es-facil', 'regano-es-orquesta']),
    slot(['regano-repasa', 'regano-basta', 'regano-otra'], ['regano-es-basta', 'regano-es-otra']),
  ];
}

function showBubble(id) {
  const el = $('#bubble');
  const line = id && LINES[id];
  if (!line) {
    el.hidden = true;
    return;
  }
  $('#bubbleEn').innerHTML = markIng(spokenText(line));
  $('#bubbleEn').lang = line.lang || 'en';
  $('#bubbleEs').textContent = subtitleText(line);
  el.hidden = false;
  placeBubble();
}

function placeBubble() {
  const el = $('#bubble');
  if (el.hidden) return;
  const p = band.speakerScreen();
  if (!p) return;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const bw = el.offsetWidth;
  const bh = el.offsetHeight;
  const hx = p.x * W;
  const hy = p.y * H;
  // a la derecha de la cabeza si cabe; si no, a la izquierda
  const left = hx + 24 + bw < W - 12;
  const x = left ? hx + 10 - 26 : hx - bw - 10 + 26 + 22;
  el.classList.toggle('left', !left);
  el.style.transform = `translate(${Math.round(Math.max(12, Math.min(W - bw - 12, x)))}px, ${Math.round(Math.max(12, Math.min(H - bh - 12, hy - bh - 26)))}px)`;
}

function endLecture() {
  band.skipLecture();
  voices.stop();
  document.body.classList.remove('lecture');
  $('#bubble').hidden = true;
  $('#lectureSkip').hidden = true;
}

async function gameOverScene(rid) {
  const mostlyWrong = game.correct < game.answered * 0.5;
  if ((mostlyWrong || FORCE_LECTURE) && band.ok && band.visible) {
    band.stopPlaying();
    document.body.classList.add('lecture');
    $('#lectureSkip').hidden = false;
    await band.lecture({
      lines: lectureLines(),
      // aunque no haya voz (o termine muy rápido), cada globo dura lo que tarda en leerse
      say: async (id) => {
        const t0 = performance.now();
        await voices.say(id, { interrupt: true });
        const line = LINES[id];
        const n = `${line ? spokenText(line) : ''} ${line ? subtitleText(line) : ''}`.trim().split(/\s+/).length;
        const need = 900 + n * 190 - (performance.now() - t0);
        if (need > 0) await wait(need);
      },
      level: () => voices.level,
      onLine: showBubble,
      knock: () => orchestra.knock(),
    });
    if (rid !== runId) return;
    endLecture();
  }
  if (rid === runId) showGameOver();
}
$('#lectureSkip').addEventListener('click', () => band.skipLecture());

// ---------- la mente de los músicos (tecla M) ----------
let showMinds = PARAMS.has('mente');
function drawMinds() {
  const box = $('#minds');
  const on = showMinds && mode === 'play';
  box.hidden = !on;
  if (!on) return;
  const list = band.minds();
  while (box.children.length < list.length) box.appendChild(document.createElement('div')).className = 'mind';
  [...box.children].forEach((el, i) => {
    const d = list[i];
    el.hidden = !d;
    if (!d) return;
    const html = `<b>${esc(d.doing)}</b><span>${esc(d.traits)}</span>${d.looking ? `<span>${esc(d.looking)}</span>` : ''}`;
    if (el.dataset.html !== html) {
      el.innerHTML = html;
      el.dataset.html = html;
    }
    el.style.left = `${(d.x * 100).toFixed(2)}%`;
    el.style.top = `${(d.y * 100).toFixed(2)}%`;
  });
}

// ---------- entrada (cámara, ratón, teclado) ----------
const input = {
  camCursor: null,
  hand: null,
  fx: new OneEuro(),
  fy: new OneEuro(),
  mouse: null,
  mouseAt: 0,
  keyCursor: null,
  keyAt: 0,
  zone: null,
  lastPoseAt: 0,
  body: null, // punto del dedo en unidades del cuerpo
  src: null, // finger | estimate | pose | wrist
  pointImg: null, // punto del dedo en la imagen (para la vista de la cámara)
  handLm: null,
  room: null,
};
const pointers = new PointerTracker();
const selector = new DwellSelector(150);
let mode = 'idle'; // idle | tune | play
let acceptInput = false;
let questionAt = 0;

const neutralNow = (side) => neutralFor(side, settings.neutral || DEFAULT_NEUTRAL);

tracker.onResult = (lm, hands, t) => {
  if (lm) input.lastPoseAt = t;
  const read = readHands(lm, hands, tracker.aspect);
  if (!read) {
    input.camCursor = null;
    input.body = null;
    input.pointImg = null;
    input.handLm = null;
    input.fx.reset();
    input.fy.reset();
    return;
  }
  input.hand = pickHand(read, settings.hand, input.hand);
  const p = pointers.point(read[input.hand], input.hand, t);
  const n = neutralNow(input.hand);
  input.room = roomFrom(read.frame, n);
  const c = cursorFrom(p, n, reachFor(input.room, settings.sens));
  input.body = p;
  input.src = p.src;
  input.pointImg = toImage(read.frame, p);
  input.handLm = read[input.hand].hand;
  input.camCursor = { x: input.fx.filter(c.x, t), y: input.fy.filter(c.y, t) };
};

window.addEventListener('pointermove', (e) => {
  input.mouse = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight };
  input.mouseAt = performance.now();
});

const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) showMinds = !showMinds;
  if (band.lecturing && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    band.skipLecture();
    return;
  }
  if (e.code === 'Escape' && mode === 'play') {
    e.preventDefault();
    togglePause();
    return;
  }
  const d = KEYMAP[e.code];
  if (d && (mode === 'play' || mode === 'tune') && acceptInput && !paused) {
    e.preventDefault();
    selector.set(d);
    input.keyCursor = DIR_POS[d];
    input.keyAt = performance.now();
  }
});

DIRS.forEach((d) => {
  optEl[d].addEventListener('click', () => {
    if (mode === 'play' && acceptInput && !paused) selector.set(d);
  });
});

function currentCursor(now) {
  if (input.keyCursor && now - input.keyAt < 500) return input.keyCursor;
  if (settings.control === 'camera' && tracker.running) return input.camCursor;
  if (settings.control === 'pointer' && input.mouse) {
    // En el juego el ratón cuenta solo si se movió durante esta pregunta.
    if (mode === 'play' && input.mouseAt < questionAt) return null;
    return input.mouse;
  }
  return null;
}

// ---------- bucle de dibujo ----------
let camStatusAt = 0;
function frame(now) {
  const cur = currentCursor(now);
  const interactive = mode === 'play' || mode === 'tune';
  input.zone = cur && interactive ? zoneAt(cur.x, cur.y, DEAD, input.zone) : null;
  if (interactive && acceptInput && !paused) {
    selector.dwellMs = settings.control === 'camera' ? 150 : 80;
    selector.update(input.zone, now);
  }
  if (mode === 'play') updateOptions();
  if (mode === 'tune') updateTune(now);

  if (tracker.running && !camEl.hidden) drawPreview(camCanvas, video, tracker.landmarks, input.pointImg, input.handLm);
  if (tracker.running && now - camStatusAt > 400) {
    camStatusAt = now;
    updateCamStatus(now);
  }
  band.setPointer(mode === 'play' && cur ? cur : null);
  band.draw(now);
  if (maestro) maestro.draw(now);
  drawCracks(now);
  placeBubble();
  drawMinds();
  const showBaton = (interactive && !(mode === 'tune' && tunePhase === 'rest')) || (mode === 'idle' && settings.control === 'camera' && tracker.running);
  baton.draw(showBaton ? cur : null, now, !!input.zone);
  requestAnimationFrame(frame);
}

function updateCamStatus(now) {
  const el = $('#camStatus');
  el.className = 'cam-status';
  if (!tracker.landmarks || now - input.lastPoseAt > 800) {
    el.textContent = 'No te veo. Aléjate un poco para que se vean tus hombros y tus manos.';
    el.classList.add('bad');
  } else if (!input.camCursor) {
    el.textContent = 'Veo tu cara, pero no tus hombros. Aléjate un poco o inclina la pantalla.';
    el.classList.add('warn');
  } else if (tracker.camFps && tracker.camFps < 18) {
    el.textContent = `La cámara va a ${Math.round(tracker.camFps)} imágenes por segundo porque hay poca luz. Enciende una luz frente a ti.`;
    el.classList.add('warn');
  } else if (tracker.detectFps && tracker.detectFps < 12) {
    el.textContent = `Tu compu solo alcanza a revisar ${Math.round(tracker.detectFps)} imágenes por segundo. Cierra otras pestañas o programas pesados.`;
    el.classList.add('warn');
  } else if (settings.neutral && input.room && input.room.down < 0.3 && !(mode === 'tune' && tunePhase === 'rest')) {
    el.textContent = 'Casi no queda espacio para abajo. Inclina la pantalla un poco hacia ti o aléjate, para que se vea más abajo de tu pecho.';
    el.classList.add('warn');
  } else {
    const side = input.hand === 'left' ? 'izquierda' : 'derecha';
    el.textContent = input.src === 'finger' ? `Te veo. Sigo tu dedo índice de la mano ${side}.` : `Te veo. No distingo tus dedos: sigo tu mano ${side}.`;
  }
}

// ---------- pantallas ----------
const listen = { on: false, id: 0, timer: null, total: 0 }; // solo escuchar (ver abajo)
function show(id) {
  if (id !== 'home') {
    stopListening();
    hideUnlockToast();
  }
  $$('.screen').forEach((s) => {
    s.hidden = s.id !== id;
  });
  document.body.dataset.screen = id;
  mode = id === 'play' ? 'play' : id === 'tune' ? 'tune' : 'idle';
  // La banda solo aparece durante la canción; en las demás pantallas no hay nada al fondo.
  band.show(id === 'play');
  if (id !== 'play') clearCracks();
  if (maestro) maestro.show(id === 'learn');
  if (id !== 'learn') {
    classroom.stop(true);
    showMBubble(null);
    clearTimeout(tutor.idleTimer);
    if (voices.who === 'maestro' && !(id === 'play' || id === 'tune')) voices.stop();
  }
  placeCam(id);
  const focusTarget = $(`#${id} [data-autofocus]:not([disabled])`) || $(`#${id} .btn:not([disabled])`);
  if (focusTarget && id !== 'play' && id !== 'home') focusTarget.focus({ preventScroll: true });
}

function placeCam(id) {
  const slot = { home: '#homeCamSlot', tune: '#tuneCamSlot', play: '#playCamSlot' }[id];
  if (!tracker.running || !slot || settings.control !== 'camera') {
    camEl.hidden = true;
    return;
  }
  $(slot).appendChild(camEl);
  camEl.hidden = false;
}

// ---------- inicio ----------
const lessonNow = () => LESSONS.find((l) => l.level === settings.lesson) || LESSONS[0];
const levelNow = () => levelById(settings.level);
const bestKey = (s) => `${s.id}:${settings.lesson}`;

function renderLessons() {
  $('#lessonList').innerHTML = LESSONS.map(
    (l) => `<button type="button" role="radio" class="chip" data-lesson="${l.level}" aria-checked="${l.level === settings.lesson}" title="${esc(l.title)}" aria-label="Tema ${l.numeral}: ${esc(l.title)}">${l.numeral}</button>`,
  ).join('');
  $$('#lessonList [data-lesson]').forEach((b) => b.addEventListener('click', () => selectLesson(Number(b.dataset.lesson))));
  showLesson();
}

function showLesson() {
  const l = lessonNow();
  $('#lessonTitle').innerHTML = keepIng(esc(l.title));
  $('#lessonBlurb').textContent = l.blurb;
  $('#learnBtn').textContent = `Repasar el tema ${l.numeral}`;
}

function selectLesson(level) {
  settings.lesson = level;
  saveSettings();
  setRadio('lesson', String(level));
  showLesson();
  renderSongs();
}

// ---------- aprende: las reglas del tema ----------
// Resalta las formas en -ing de los ejemplos (sin tocar palabras como thing o morning).
const NOT_ING = new Set(['thing', 'something', 'nothing', 'anything', 'everything', 'morning', 'evening', 'king', 'ring', 'sing', 'bring', 'spring', 'string', 'during', 'ceiling', 'wing', 'swing', 'sting']);
const markIng = (en) =>
  esc(en)
    .replace(/\b([A-Za-z]+ing)\b/g, (w) => (NOT_ING.has(w.toLowerCase()) ? w : `<b>${w}</b>`))
    .replace(/(^|[^\w>])-ing\b/g, '$1<span class="nw">-ing</span>');

// Que "+ -ing" o "-iendo" no se partan al final del renglón.
const keepIng = (html) => html.replace(/(\+ )?-(ing|ando|iendo)\b/g, '<span class="nw">$&</span>');

let learnSong = null; // canción que espera a que termines de leer

function openLearn(level, songAfter = learnSong) {
  learnSong = songAfter;
  if (level !== settings.lesson) selectLesson(level);
  const l = lessonNow();
  const i = LESSONS.indexOf(l);
  $('#learnNum').textContent = l.numeral;
  $('#learnStep').textContent = `Tema ${i + 1} de ${LESSONS.length}`;
  $('#learnTitle').textContent = l.title;
  $('#learnBlurb').textContent = l.blurb;
  $('#learnRules').innerHTML = (l.rules || [])
    .map(
      (r, ri) => `
    <section class="rule">
      <h3>${keepIng(esc(r.title))}</h3>
      <p>${keepIng(esc(r.text))}</p>
      <ul class="examples">${r.examples.map(([en, es], ei) => `<li><button type="button" class="ex" data-r="${ri}" data-e="${ei}" aria-label="Escuchar: ${esc(en)}"><span class="ex-en" lang="en">${markIng(en)}</span><span class="ex-es">${esc(es)}</span></button></li>`).join('')}</ul>
    </section>`,
    )
    .join('');
  $('#learnGo').textContent = learnSong ? `Empezar «${learnSong.title}»` : 'Elegir canción';
  $('#learnPrev').hidden = i === 0;
  $('#learnNext').hidden = i === LESSONS.length - 1;
  setLearnView('class');
  show('learn');
  window.scrollTo(0, 0);
  startLearn(l);
}

// Al entrar a "Repasar el tema" empieza la clase en el pizarrón. "Ver todas las reglas" cambia a las tarjetas.
const learnView = () => $('#learn').dataset.view;
function setLearnView(v) {
  $('#learn').dataset.view = v;
  $('#learnView').textContent = v === 'class' ? 'Ver todas las reglas' : 'Volver a la clase';
}
function startLearn(l) {
  ensureMaestro();
  orchestra.init().catch(() => {});
  tutor.seq += 1;
  if (learnView() === 'class') {
    clearTimeout(tutor.idleTimer);
    tutor.greeted = true;
    classroom.start(l, BANKS[l.level] || [], { context: !!levelNow().context });
  } else tutorIntro(l.level);
}

// ---------- el maestro: su "mente" ----------
// No es IA de verdad: reglas sencillas. Saluda la primera vez, presenta el tema, te dice que
// puedes darle clic a los ejemplos, los lee en voz alta, te felicita cada tantos, y si llevas
// rato sin moverte te dice que te tomes tu tiempo.
let maestro = null;
const tutor = { greeted: false, hinted: false, seq: 0, clicks: 0, idleTimer: null, calmed: false };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const classroom = createClassroom({
  board: $('#board'),
  stepLabel: $('#classStep'),
  pauseBtn: $('#classPause'),
  voices,
  maestro: () => maestro,
  lines: LINES,
  markIng,
  esc,
  keepIng,
  bubble: (line) => showMBubble(line),
  sfx: { bell: () => orchestra.bell(), chalk: (ms) => orchestra.chalk(ms), blip: (ok) => orchestra.blip(ok) },
  active: () => document.body.dataset.screen === 'learn' && learnView() === 'class',
  onEnd: () => {
    markSeen(settings.lesson);
    $('#learnGo').focus({ preventScroll: true });
  },
});
$('#classPrev').addEventListener('click', () => classroom.prev());
$('#classNext').addEventListener('click', () => classroom.next());
$('#classPause').addEventListener('click', () => classroom.togglePause());
$('#board').addEventListener('click', (e) => {
  const ex = e.target.closest('.b-ex');
  if (ex) classroom.readExample(Number(ex.dataset.r), Number(ex.dataset.e));
  const opt = e.target.closest('.b-opt');
  if (opt && !opt.disabled) classroom.answer(Number(opt.dataset.k));
});
document.addEventListener('keydown', (e) => {
  if (document.body.dataset.screen !== 'learn' || learnView() !== 'class' || e.ctrlKey || e.metaKey || e.altKey) return;
  const digit = /^(Digit|Numpad)([1-4])$/.exec(e.code);
  if (digit && classroom.inQuiz) {
    e.preventDefault();
    classroom.answer(Number(digit[2]) - 1);
  } else if (e.code === 'ArrowRight') {
    e.preventDefault();
    classroom.next();
  } else if (e.code === 'ArrowLeft') {
    e.preventDefault();
    classroom.prev();
  }
});
$('#learnView').addEventListener('click', () => {
  tutor.seq += 1;
  if (learnView() === 'class') {
    classroom.stop();
    setLearnView('cards');
    if (!tutor.hinted) {
      tutor.hinted = true;
      tutorScript([{ id: 'maestro-clic', gesture: 'point' }]);
    }
    tutor.calmed = false;
    tutorWake();
  } else {
    clearTimeout(tutor.idleTimer);
    voices.stop();
    showMBubble(null);
    setLearnView('class');
    classroom.resume();
  }
});

function ensureMaestro() {
  if (!maestro) {
    maestro = new Maestro($('#maestroCanvas'));
    maestro.talk = () => (voices.who === 'maestro' ? voices.level : 0);
    maestro.show(document.body.dataset.screen === 'learn');
  }
  return maestro;
}

function showMBubble(line) {
  const el = $('#mBubble');
  if (!line) {
    el.hidden = true;
    return;
  }
  el.querySelector('.bubble-en').innerHTML = markIng(line.en);
  el.querySelector('.bubble-es').textContent = line.es || '';
  el.hidden = false;
}

// Dice varias frases seguidas; si llega otra orden (un clic), la anterior se corta.
async function tutorScript(items) {
  const seq = ++tutor.seq;
  voices.stop();
  for (const { id, line, gesture } of items) {
    if (seq !== tutor.seq || document.body.dataset.screen !== 'learn') return;
    const l = line || LINES[id];
    showMBubble(l);
    ensureMaestro().gesture(gesture || 'explain', 60000);
    const words = l.en.split(' ').length;
    await Promise.all([voices.say(id, { interrupt: true, text: l.en, who: 'maestro' }), voices.on ? null : wait(1300 + words * 300)]);
    if (seq !== tutor.seq) return;
    await wait(350);
  }
  if (seq !== tutor.seq) return;
  maestro?.gesture('idle', 0);
  await wait(1600);
  if (seq === tutor.seq) showMBubble(null);
}

function tutorIntro(level) {
  ensureMaestro();
  const items = [];
  if (!tutor.greeted) items.push({ id: 'maestro-hola', gesture: 'wave' });
  tutor.greeted = true;
  if (LINES[`maestro-tema-${level}`]) items.push({ id: `maestro-tema-${level}`, gesture: 'explain' });
  if (!tutor.hinted) items.push({ id: 'maestro-clic', gesture: 'point' });
  tutor.hinted = true;
  tutor.calmed = false;
  tutorScript(items);
  tutorWake();
}

// Si llevas rato sin hacer nada en las reglas, el maestro te habla (una vez por tema).
function tutorWake() {
  clearTimeout(tutor.idleTimer);
  if (document.body.dataset.screen !== 'learn' || learnView() !== 'cards' || tutor.calmed) return;
  tutor.idleTimer = setTimeout(() => {
    if (document.body.dataset.screen !== 'learn' || voices.speaking) return tutorWake();
    tutor.calmed = true;
    tutorScript([{ id: 'maestro-calma', gesture: 'think' }]);
  }, 28000);
}
['pointerdown', 'keydown', 'wheel', 'scroll'].forEach((ev) => window.addEventListener(ev, () => tutorWake(), { passive: true }));

$('#learnRules').addEventListener('click', (e) => {
  const b = e.target.closest('.ex');
  if (!b) return;
  const l = lessonNow();
  const ri = Number(b.dataset.r);
  const ei = Number(b.dataset.e);
  const [en, es] = l.rules[ri].examples[ei];
  $$('#learnRules .ex').forEach((x) => x.classList.toggle('reading', x === b));
  tutor.clicks += 1;
  const items = [{ id: `ej-${l.level}-${ri + 1}-${ei + 1}`, line: { en, es }, gesture: 'point' }];
  if (tutor.clicks % 4 === 0) items.push({ id: 'maestro-bien', gesture: 'wave' });
  orchestra.init().catch(() => {});
  tutorScript(items).then(() => b.classList.remove('reading'));
});

function renderVoiceToggle() {
  $('#voiceToggle').textContent = voices.on ? 'Silenciar voces' : 'Activar voces';
  $('#voiceToggle').setAttribute('aria-pressed', String(!voices.on));
}
$('#voiceToggle').addEventListener('click', () => {
  voices.on = !voices.on;
  settings.voices = voices.on;
  saveSettings();
  if (!voices.on) voices.stop();
  renderVoiceToggle();
});
renderVoiceToggle();

$('#learnBtn').addEventListener('click', () => openLearn(settings.lesson, null));
$('#learnPrev').addEventListener('click', () => openLearn(LESSONS[LESSONS.indexOf(lessonNow()) - 1].level));
$('#learnNext').addEventListener('click', () => openLearn(LESSONS[LESSONS.indexOf(lessonNow()) + 1].level));
$('#learnBack').addEventListener('click', () => {
  learnSong = null;
  show('home');
});
$('#learnGo').addEventListener('click', () => {
  markSeen(settings.lesson);
  const next = learnSong;
  learnSong = null;
  classroom.stop();
  if (next) {
    tutor.seq += 1;
    maestro?.gesture('conduct', 2000);
    voices.say('maestro-listo', { interrupt: true });
    chooseSong(next);
    return;
  }
  show('home');
  $('#songsLabel').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const two = (n) => String(n).padStart(2, '0');
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
// Lo que dura la pieza completa con la dificultad elegida (entrada + preguntas + cierre).
function songLength(s, live) {
  const sec = Math.round(questionCount(s) * windowSeconds(live) + ((INTRO_BARS + OUTRO_BARS) * 4 * 60) / live.bpm);
  return `${Math.floor(sec / 60)}:${two(sec % 60)}`;
}
const songById = (id) => SONGS.find((s) => s.id === id);
const songNow = () => songById(settings.song) || SONGS[0];

// ---------- la canción sorpresa (js/sorpresa.js) ----------
// Con candado hasta que das clic en "Visita Adfay". fresh: se acaba de desbloquear (lleva "Nueva").
const sorpresa = { unlocked: isUnlocked(localStorage, PARAMS), fresh: false };
const isLocked = (s) => !!s?.surprise && !sorpresa.unlocked;
const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';

function renderSongs() {
  const cur = songNow();
  $('#songList').innerHTML = SONGS.map((s, i) => {
    if (isLocked(s)) {
      // el disco misterioso: sin nombre ni duración, con candado en vez del botón de dirigir
      return `
    <li class="track locked" aria-current="${s === cur}">
      <button type="button" class="track-pick" data-pick="${s.id}" aria-label="Canción sorpresa, con candado: visita Adfay para desbloquearla. Ponerla en el tocadiscos"></button>
      <span class="track-num" aria-hidden="true">${two(i + 1)}</span>
      <span class="track-cover">${coverSVG('sorpresa')}</span>
      <span class="track-name"><span class="track-title">Canción sorpresa</span><span class="track-genre">Visita Adfay para desbloquearla</span></span>
      <span class="track-speed"></span>
      <span class="track-best"></span>
      <span class="track-time" aria-hidden="true">?:??</span>
      <span class="track-lock" aria-hidden="true">${LOCK_SVG}</span>
    </li>`;
    }
    const live = forLevel(s, levelNow());
    const grade = best[bestKey(s)]?.grade;
    const fresh = s.surprise && sorpresa.fresh;
    return `
    <li class="track" aria-current="${s === cur}" data-song="${s.id}">
      <button type="button" class="track-pick" data-pick="${s.id}" aria-label="Poner ${esc(s.title)} en el tocadiscos"></button>
      <span class="track-num" aria-hidden="true">${two(i + 1)}</span>
      <span class="track-cover">${coverSVG(s.id)}</span>
      <span class="track-name"><span class="track-title">${esc(s.title)}${fresh ? ' <span class="track-new">Nueva</span>' : ''}</span><span class="track-genre">${esc(s.genre)}</span></span>
      <span class="track-speed">${speedLabel(live)}</span>
      <span class="track-best"${grade ? ' title="Tu mejor calificación en este tema"' : ''}>${grade ? esc(grade) : ''}</span>
      <span class="track-time" title="Duración">${songLength(s, live)}</span>
      <button type="button" class="track-play" data-song="${s.id}" aria-label="Dirigir ${esc(s.title)}, ${esc(s.genre)}">${PLAY_SVG}</button>
    </li>`;
  }).join('');
  $$('#songList [data-pick]').forEach((b) => {
    b.addEventListener('click', () => selectSong(b.dataset.pick));
    b.addEventListener('dblclick', () => !isLocked(songById(b.dataset.pick)) && chooseSong(songById(b.dataset.pick)));
  });
  $$('#songList .track-play').forEach((b) => b.addEventListener('click', () => chooseSong(songById(b.dataset.song))));
  showNow(false);
}

// El disco que está en el tocadiscos.
function showNow(animate) {
  const s = songNow();
  const i = SONGS.indexOf(s);
  const live = forLevel(s, levelNow());
  const locked = isLocked(s);
  // con candado: el disco misterioso, sin Dirigir ni Solo escuchar (el botón de Adfay queda abajo)
  $('.turntable').classList.toggle('locked', locked);
  $('#playBtn').disabled = locked;
  $('#listenBtn').disabled = locked;
  if (locked) {
    $('#recordLabel').innerHTML = coverSVG('sorpresa');
    $('#nowNum').textContent = 'Pista secreta';
    $('#nowTitle').textContent = 'Canción sorpresa';
    $('#nowMeta').textContent = 'Visita Adfay para desbloquearla: se abre en otra pestaña y la canción se queda aquí, lista para tocar.';
  } else {
    $('#recordLabel').innerHTML = coverSVG(s.id);
    $('#nowNum').textContent = `Pista ${i + 1} de ${SONGS.length}`;
    $('#nowTitle').textContent = s.title;
    $('#nowMeta').textContent = `${s.genre}. ${speedLabel(live)}: ${secs(live)} s por pregunta, ${songLength(s, live)} en total.`;
  }
  const play = $('#playBtn');
  play.dataset.song = s.id;
  play.setAttribute('aria-label', `Dirigir ${s.title}, ${s.genre}`);
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rec = $('#record');
    rec.classList.remove('swap');
    void rec.offsetWidth; // reinicia la animación
    rec.classList.add('swap');
  }
}

function selectSong(id) {
  if (id === songNow().id) return;
  settings.song = id;
  saveSettings();
  $$('#songList .track').forEach((li) => li.setAttribute('aria-current', String(li.querySelector('[data-pick]').dataset.pick === id)));
  showNow(true);
  if (listen.on && !isLocked(songById(id))) startListening(songById(id));
  else if (listen.on) stopListening();
  else listenUI();
  // el disco con candado: que se vea el botón de Adfay (en el celular queda arriba de la lista)
  if (isLocked(songById(id))) {
    const r = $('#visitBtn').getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) $('#visitBtn').scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' });
  }
}

$('#playBtn').addEventListener('click', () => chooseSong(songNow()));

// ---------- solo escuchar ----------
// Suena la canción completa (sin preguntas ni metrónomo), el brazo baja, el disco gira y
// late con el pulso. Cambiar de disco cambia la música; dirigir o salir del inicio la detiene.
const clock = (sec) => `${Math.floor(sec / 60)}:${two(Math.floor(sec % 60))}`;
function listenUI() {
  const btn = $('#listenBtn');
  const s = songNow();
  btn.setAttribute('aria-pressed', String(listen.on));
  btn.querySelector('.listen-text').textContent = listen.on ? 'Detener' : 'Solo escuchar';
  btn.setAttribute('aria-label', listen.on ? `Detener ${s.title}` : `Escuchar ${s.title} sin jugar`);
  $('.turntable').classList.toggle('listening', listen.on);
  $('.turntable').classList.toggle('playing', listen.on);
  $('#record').classList.toggle('spin', listen.on);
  if (!listen.on) $('#listenTime').textContent = '';
}
function listenTick() {
  const t = Math.min(listen.total, Math.max(0, Tone.getTransport().seconds));
  $('#listenTime').textContent = `${clock(t)} / ${clock(listen.total)}`;
}
async function startListening(s = songNow()) {
  if (isLocked(s)) return;
  const id = ++listen.id;
  listen.on = true;
  listenUI();
  $('#listenTime').textContent = 'Cargando…';
  await orchestra.init();
  await orchestra.prepare(s);
  if (id !== listen.id || document.body.dataset.screen !== 'home') return;
  const n = questionCount(s);
  listen.total = n * windowSeconds(s) + ((INTRO_BARS + OUTRO_BARS) * 4 * 60) / s.bpm;
  orchestra.listen(s, n, {
    onBeat(bar, beat) {
      if (id !== listen.id) return;
      const rec = $('#record');
      rec.classList.remove('pulse', 'pulse-down');
      void rec.offsetWidth;
      rec.classList.add('pulse');
      if (beat === 0) rec.classList.add('pulse-down');
    },
    onEnd() {
      if (id === listen.id) stopListening(false);
    },
  });
  clearInterval(listen.timer);
  listen.timer = setInterval(listenTick, 250);
  listenTick();
}
function stopListening(stopAudio = true) {
  listen.id += 1;
  clearInterval(listen.timer);
  if (!listen.on) return;
  listen.on = false;
  if (stopAudio) orchestra.stop();
  listenUI();
}
$('#listenBtn').addEventListener('click', () => (listen.on ? stopListening() : startListening()));

// Al acercarse al botón, el brazo baja al disco y el disco empieza a girar.
{
  const deck = $('.turntable');
  const rec = $('#record');
  const on = () => {
    deck.classList.add('playing');
    rec.classList.add('spin');
  };
  const off = () => {
    if (listen.on) return; // mientras escuchas, el disco sigue girando
    deck.classList.remove('playing');
    rec.classList.remove('spin');
  };
  const play = $('#playBtn');
  play.addEventListener('pointerenter', on);
  play.addEventListener('pointerleave', off);
  play.addEventListener('focus', on);
  play.addEventListener('blur', off);
  rec.addEventListener('animationend', (e) => {
    if (e.animationName === 'swap') rec.classList.remove('swap');
    if (e.animationName === 'reveal-ring') rec.classList.remove('reveal');
  });
}

// ---------- Visita Adfay: desbloquea la canción sorpresa ----------
// El botón es un enlace de verdad (target=_blank): la pestaña de Adfay la abre el navegador y aquí no
// se detiene. El primer clic guarda el desbloqueo y pone la canción en el tocadiscos; la celebración
// se ve al regresar a Batuta (Adfay se abre al frente). Los clics que siguen solo abren Adfay.
const visitBtn = $('#visitBtn');
const unlockFx = { at: -1e9, replay: false, hideTimer: null };
function renderVisit() {
  visitBtn.classList.toggle('done', sorpresa.unlocked);
  visitBtn.setAttribute('aria-label', sorpresa.unlocked ? 'Visita Adfay, los creadores de Batuta (se abre en otra pestaña)' : 'Visita Adfay y desbloquea una canción sorpresa (se abre en otra pestaña)');
}
function onVisit(e) {
  if (e.type === 'auxclick' && e.button !== 1) return; // el clic con la rueda también abre la pestaña
  if (sorpresa.unlocked) return;
  const first = unlock(localStorage);
  sorpresa.unlocked = true;
  sorpresa.fresh = first;
  stopListening();
  settings.song = SORPRESA_SONG;
  saveSettings();
  renderSongs();
  renderVisit();
  if (first) whenVisible(() => celebrate());
}
visitBtn.addEventListener('click', onVisit);
visitBtn.addEventListener('auxclick', onVisit);

// Corre fn cuando esta pestaña se ve (al dar clic, Adfay se abre al frente y Batuta queda atrás).
function whenVisible(fn, delay = 300) {
  setTimeout(() => {
    if (!document.hidden) return fn();
    const go = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', go);
      setTimeout(fn, 250);
    };
    document.addEventListener('visibilitychange', go);
  }, delay);
}

// La celebración: el disco nuevo entra al tocadiscos con un destello magenta, revientan pixeles de
// colores, suena un "power-up" de consola y un aviso ofrece escucharla o dirigirla.
// again: solo lo que se mueve (si la pestaña se fue al fondo justo cuando empezaba).
function celebrate(again = false) {
  const s = songById(SORPRESA_SONG);
  if (!s || document.body.dataset.screen !== 'home') return;
  unlockFx.at = performance.now();
  showNow(true);
  const rec = $('#record');
  rec.classList.remove('reveal');
  void rec.offsetWidth;
  rec.classList.add('reveal');
  // la pista nueva de la lista se ilumina (una vez: al redibujar la lista ya no parpadea)
  const row = $(`#songList .track[data-song="${SORPRESA_SONG}"]`);
  if (row && !REDUCED) row.animate([{ backgroundColor: 'rgba(225, 0, 82, 0.3)' }, { backgroundColor: 'rgba(225, 0, 82, 0)' }], { duration: 1400, iterations: 2, easing: 'ease-out' });
  burst();
  playFanfare();
  // ya se vio (1.5 s a la vista); si la página se fue antes, se celebra al volver
  setTimeout(() => !document.hidden && markShown(localStorage), 1500);
  if (again) return;
  showUnlockToast(s);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(unlockFx.hideTimer);
    if (performance.now() - unlockFx.at < 1500) unlockFx.replay = true;
    return;
  }
  if (unlockFx.replay) {
    unlockFx.replay = false;
    setTimeout(() => celebrate(true), 250);
  }
  if (!$('#unlockToast').hidden) armToastTimer();
});

// Pixeles magenta, rosas, carbón y blancos que salen del centro del disco y caen.
function burst() {
  if (REDUCED) return;
  const r = $('#recordLabel').getBoundingClientRect();
  const seen = r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  const ox = seen ? r.left + r.width / 2 : innerWidth / 2;
  const oy = seen ? r.top + r.height / 2 : innerHeight * 0.35;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const kinds = ['m', 'm', 'p', 'c', 'w'];
  const n = innerWidth < 600 ? 56 : 90;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('span');
    const size = 6 + 3 * Math.floor(Math.random() * 3);
    b.className = `bit ${kinds[i % kinds.length]}`;
    b.style.cssText = `left:${ox}px;top:${oy}px;width:${size}px;height:${size}px`;
    box.appendChild(b);
    const ang = Math.random() * Math.PI * 2;
    const v = 140 + Math.random() * 300;
    const dx = Math.cos(ang) * v * 1.2;
    const rise = -Math.abs(Math.sin(ang)) * v - 80;
    const fall = innerHeight * (0.45 + Math.random() * 0.5);
    const turn = (Math.random() - 0.5) * 720;
    b.animate(
      [
        { transform: 'translate(-50%, -50%)', opacity: 1, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translate(-50%, -50%) translate(${dx * 0.65}px, ${rise}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.32, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${rise + fall}px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 1500 + Math.random() * 900, delay: Math.random() * 140, fill: 'both' },
    );
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2800);
}

async function playFanfare() {
  // el navegador solo deja sonar si ya diste algún clic en la página (y no encima de otra canción)
  if (listen.on || !navigator.userActivation?.hasBeenActive) return;
  try {
    await orchestra.init();
    orchestra.fanfare();
  } catch {
    // sin sonido: la celebración se ve igual
  }
}

function showUnlockToast(s) {
  $('#unlockCover').innerHTML = coverSVG(s.id);
  $('#unlockTitle').textContent = s.title;
  $('#unlockSub').textContent = `${s.genre}. Gracias por visitar Adfay: ya está en tu lista y en el tocadiscos.`;
  const t = $('#unlockToast');
  t.hidden = false;
  t.classList.remove('in');
  void t.offsetWidth;
  t.classList.add('in');
  armToastTimer();
}
// Se quita sola a los 14 s (contando solo el tiempo que se ve, y no mientras la tocas o la usas con el teclado).
function armToastTimer() {
  clearTimeout(unlockFx.hideTimer);
  const t = $('#unlockToast');
  if (t.matches(':hover, :focus-within')) return;
  unlockFx.hideTimer = setTimeout(hideUnlockToast, 14000);
}
function hideUnlockToast() {
  clearTimeout(unlockFx.hideTimer);
  $('#unlockToast').hidden = true;
}
{
  const t = $('#unlockToast');
  t.addEventListener('pointerenter', () => clearTimeout(unlockFx.hideTimer));
  t.addEventListener('focusin', () => clearTimeout(unlockFx.hideTimer));
  t.addEventListener('pointerleave', () => !t.hidden && setTimeout(armToastTimer));
  t.addEventListener('focusout', () => !t.hidden && setTimeout(armToastTimer));
  document.addEventListener('keydown', (e) => e.code === 'Escape' && !t.hidden && hideUnlockToast());
}
$('#unlockClose').addEventListener('click', hideUnlockToast);
$('#unlockListen').addEventListener('click', () => {
  hideUnlockToast();
  selectSong(SORPRESA_SONG);
  if (!listen.on) startListening(songById(SORPRESA_SONG));
});
$('#unlockPlay').addEventListener('click', () => {
  hideUnlockToast();
  chooseSong(songById(SORPRESA_SONG));
});

function setRadio(groupAttr, value) {
  $$(`[data-${groupAttr}]`).forEach((b) => b.setAttribute('aria-checked', String(b.dataset[groupAttr] === value)));
}

function selectLevel(id) {
  settings.level = levelById(id).id;
  saveSettings();
  setRadio('level', settings.level);
  $('#levelBlurb').textContent = levelNow().blurb;
  renderSongs();
}

function bindSetup() {
  selectLevel(settings.level);
  $$('[data-level]').forEach((b) => b.addEventListener('click', () => selectLevel(b.dataset.level)));
  setRadio('control', settings.control);
  setRadio('hand', settings.hand);
  $('#sens').value = settings.sens;
  $('#cameraSetup').hidden = settings.control !== 'camera';

  $$('[data-control]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.control = b.dataset.control;
      saveSettings();
      setRadio('control', settings.control);
      $('#cameraSetup').hidden = settings.control !== 'camera';
      if (settings.control !== 'camera' && tracker.running) tracker.stop();
      placeCam('home');
      updateCamButton();
    }),
  );
  $$('[data-hand]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.hand = b.dataset.hand;
      input.hand = null;
      saveSettings();
      setRadio('hand', settings.hand);
    }),
  );
  $('#sens').addEventListener('input', (e) => {
    settings.sens = Number(e.target.value);
    saveSettings();
  });
  $('#camBtn').addEventListener('click', async () => {
    if (tracker.running) {
      tracker.stop();
      placeCam('home');
      updateCamButton();
      return;
    }
    await startCamera();
  });
  $('#tuneBtn').addEventListener('click', async () => {
    await orchestra.init();
    if (!tracker.running && !(await startCamera())) return;
    openTune(null);
  });
}

function updateCamButton() {
  $('#camBtn').textContent = tracker.running ? 'Apagar cámara' : 'Activar cámara';
  $('#cameraSetup').classList.toggle('on', tracker.running);
}
// Los menús de la barra de arriba se cierran al dar clic fuera de ellos o con Esc.
document.addEventListener('pointerdown', (e) => {
  $$('details.pop[open]').forEach((menu) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
});
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape') return;
  $$('details.pop[open]').forEach((menu) => {
    menu.open = false;
    menu.querySelector('summary').focus();
  });
});

async function startCamera() {
  const hint = $('#camHint');
  hint.classList.remove('warn');
  hint.textContent = 'Encendiendo la cámara y cargando el detector…';
  $('#camBtn').disabled = true;
  try {
    await tracker.start();
    hint.textContent = 'La cámara se usa solo en tu compu. No se graba ni se envía nada.';
    placeCam(document.body.dataset.screen);
    return true;
  } catch (err) {
    console.error('[batuta] cámara', err);
    hint.classList.add('warn');
    if (document.body.dataset.screen === 'home') $('#cameraSetup').open = true; // que se vea el aviso
    const name = err && err.name;
    if (!window.isSecureContext || !navigator.mediaDevices)
      hint.textContent = 'La cámara solo funciona si la página se abre con https:// (o en localhost). Puedes jugar con teclado o ratón.';
    else if (name === 'NotAllowedError') hint.textContent = 'No diste permiso para usar la cámara. Actívalo en el candado de la barra de direcciones o juega con teclado o ratón.';
    else if (name === 'NotReadableError') hint.textContent = 'Otra aplicación está usando la cámara (por ejemplo, la app Cámara). Ciérrala y vuelve a intentarlo.';
    else if (name === 'NotFoundError') hint.textContent = 'No encontré ninguna cámara conectada.';
    else hint.textContent = `No pude encender la cámara (${name || 'error desconocido'}). Puedes jugar con teclado o ratón.`;
    return false;
  } finally {
    $('#camBtn').disabled = false;
    updateCamButton();
  }
}

// Al terminar la canción (o si la orquesta se detiene) se apaga la cámara y el detector:
// ya no hay nada que dirigir. Se vuelve a encender sola al elegir otra canción.
function restCamera() {
  if (!tracker.running) return;
  tracker.stop();
  input.camCursor = null;
  input.body = null;
  input.pointImg = null;
  input.handLm = null;
  input.zone = null;
  input.fx.reset();
  input.fy.reset();
  camEl.hidden = true;
  updateCamButton();
  const hint = $('#camHint');
  hint.classList.remove('warn');
  hint.textContent = 'La cámara se apagó al terminar la canción. Se enciende sola cuando eliges otra.';
}

let tunedThisSession = false;
async function chooseSong(song) {
  if (!song || isLocked(song)) return;
  stopListening();
  // La primera vez con un tema, primero se leen sus reglas.
  if (!seen.has(settings.lesson)) {
    openLearn(settings.lesson, song);
    return;
  }
  await orchestra.init();
  orchestra.prepare(song); // empieza a cargar las muestras mientras se prepara la cámara
  if (settings.control === 'camera') {
    if (!tracker.running && !(await startCamera())) return;
    if (!tunedThisSession) {
      openTune(() => startSong(song));
      return;
    }
  }
  startSong(song);
}

// ---------- prueba de la batuta ----------
// rest: aprende el descanso; dirs: cada lado una vez; practice: lados al azar, todas las veces que quieras.
let tuneDone = new Set();
let afterTune = null;
let tuneLeaving = false;
let tunePhase = 'rest';
let tuneNeedCenter = false;
let tuneAsk = null;
let tuneAskAt = 0;
const tuneStats = { hits: 0, tries: 0, streak: 0, best: 0, times: [] };
const still = new StillDetector(900, 0.1);

// La tonadita: cada acierto seguido toca la siguiente frase; un fallo la regresa al principio.
const tonadita = { step: 0, round: 0, doneTimer: null };
$('#tnStaff').innerHTML = tonaditaShape()
  .map((y, i) => `<span class="tn" style="--x:${i};--y:${y.toFixed(2)}"></span>`)
  .join('');
function renderTonadita(msg) {
  $$('#tnStaff .tn').forEach((n, i) => n.classList.toggle('on', i < tonadita.step));
  $('#tnCap').textContent =
    msg || (tonadita.step ? `Frase ${tonadita.step} de ${TONADITA.length}. Si fallas, vuelve a empezar.` : `La tonadita: ${TONADITA.length} aciertos seguidos la tocan completa.`);
}
function tonaditaHit() {
  orchestra.tonadita(tonadita.step, TONADITA_KEYS[tonadita.round % TONADITA_KEYS.length]);
  tonadita.step += 1;
  const last = $$('#tnStaff .tn')[tonadita.step - 1];
  last?.classList.remove('pop');
  void last?.offsetWidth;
  last?.classList.add('pop');
  if (tonadita.step < TONADITA.length) return renderTonadita();
  // completa: se queda iluminada un momento y la siguiente vuelta sube un tono
  tonadita.round += 1;
  renderTonadita('¡Tonadita completa! La siguiente vuelta va un tono más arriba.');
  $('.tonadita').classList.add('done');
  clearTimeout(tonadita.doneTimer);
  tonadita.doneTimer = setTimeout(() => {
    $('.tonadita').classList.remove('done');
    tonadita.step = 0;
    renderTonadita('¡Tonadita completa! La siguiente vuelta va un tono más arriba.');
  }, 1600);
}
function tonaditaMiss() {
  if (tonadita.step === 0 || tonadita.step === TONADITA.length) return;
  tonadita.step = 0;
  renderTonadita('Se cortó. Empieza otra vez desde la primera nota.');
}

function setTunePhase(phase) {
  tunePhase = phase;
  $('#tune').dataset.phase = phase;
  if (phase === 'rest') {
    $('#tuneTitle').textContent = 'Deja la mano quieta frente al pecho';
    $('#tuneSub').textContent = 'Con el dedo índice estirado. Así aprendo dónde está tu descanso.';
    acceptInput = false;
  } else if (phase === 'dirs') {
    $('#tuneTitle').textContent = 'Ahora apunta hacia cada lado';
    $('#tuneSub').textContent = 'Mueve el dedo desde el descanso y vuelve al centro entre uno y otro.';
    selector.reset();
    acceptInput = true;
  } else {
    Object.assign(tuneStats, { hits: 0, tries: 0, streak: 0, best: 0, times: [] });
    $$('.tune-target').forEach((t) => t.classList.remove('done'));
    clearTimeout(tonadita.doneTimer);
    $('.tonadita').classList.remove('done');
    Object.assign(tonadita, { step: 0, round: 0 });
    renderTonadita();
    tuneAsk = null;
    nextTuneAsk(performance.now());
    updateTuneStats();
    selector.reset();
    acceptInput = true;
  }
}

function nextTuneAsk(now) {
  const options = DIRS.filter((d) => d !== tuneAsk);
  tuneAsk = options[Math.floor(Math.random() * options.length)];
  tuneAskAt = now;
  $$('.tune-target').forEach((t) => t.classList.toggle('ask', t.dataset.dir === tuneAsk));
  $('#tuneTitle').textContent = `Apunta ${TO_ES[tuneAsk]}`;
}

function updateTuneStats() {
  const { hits, tries, streak, best: top, times } = tuneStats;
  const ready = afterTune ? 'Cuando quieras, presiona Empezar.' : 'Practica lo que quieras.';
  if (!tries) {
    $('#tuneSub').textContent = `Sigue el lado que se ilumina y vuelve al centro entre uno y otro. ${ready}`;
    return;
  }
  const recent = times.slice(-8);
  const avg = recent.length ? recent.reduce((x, y) => x + y, 0) / recent.length / 1000 : 0;
  const speed = recent.length ? ` Tardas ${avg.toLocaleString('es-MX', { maximumFractionDigits: 1 })} s en promedio.` : '';
  $('#tuneSub').textContent = `${hits} de ${tries} bien. Racha de ${streak} (mejor: ${top}).${speed} ${ready}`;
}

function flashTarget(el, cls) {
  el.classList.remove('hit', 'miss');
  void el.offsetWidth;
  el.classList.add(cls);
}

function openTune(next) {
  afterTune = next;
  tuneDone = new Set();
  tuneLeaving = false;
  tuneNeedCenter = false;
  tuneAsk = null;
  still.reset();
  orchestra.prepareTonadita();
  $('#restFill').style.width = '0%';
  $$('.tune-target').forEach((t) => t.classList.remove('done', 'dwell', 'ask', 'hit', 'miss'));
  $('#tuneDone').disabled = true;
  $('#tuneDone').textContent = next ? 'Empezar' : 'Listo';
  show('tune');
  setTunePhase('rest');
}

function updateTune(now) {
  if (tunePhase === 'rest') {
    if (!input.body || now - input.lastPoseAt > 300) {
      still.reset();
      $('#restFill').style.width = '0%';
      return;
    }
    // Se guarda como mano derecha; la izquierda se refleja.
    const canon = input.hand === 'left' ? { x: -input.body.x, y: input.body.y } : { x: input.body.x, y: input.body.y };
    const r = still.add(canon, now);
    $('#restFill').style.width = `${Math.round(r.progress * 100)}%`;
    if (r.mean) {
      settings.neutral = { x: r.mean.x, y: r.mean.y };
      saveSettings();
      input.fx.reset();
      input.fy.reset();
      orchestra.blip(true);
      setTunePhase('dirs');
    }
    return;
  }
  // entre un intento y otro hay que volver al centro
  if (tuneNeedCenter) {
    if (!input.zone) tuneNeedCenter = false;
    selector.reset();
  }
  const sel = tuneNeedCenter ? null : selector.selected;
  if (sel) {
    selector.reset();
    tuneNeedCenter = true;
  }
  if (tunePhase === 'dirs') {
    if (sel && !tuneDone.has(sel)) {
      tuneDone.add(sel);
      orchestra.blip(true);
      $(`.tune-target[data-dir="${sel}"]`).classList.add('done');
    }
    if (tuneDone.size === 4 && !tuneLeaving) {
      tuneLeaving = true;
      tunedThisSession = true;
      $('#tuneDone').disabled = false;
      $('#tuneDone').focus({ preventScroll: true });
      setTimeout(() => mode === 'tune' && tunePhase === 'dirs' && setTunePhase('practice'), 700);
    }
  } else if (sel) {
    const el = $(`.tune-target[data-dir="${sel}"]`);
    tuneStats.tries += 1;
    if (sel === tuneAsk) {
      tuneStats.hits += 1;
      tuneStats.streak += 1;
      tuneStats.best = Math.max(tuneStats.best, tuneStats.streak);
      tuneStats.times.push(now - tuneAskAt);
      if (tonadita.step === TONADITA.length) {
        // otra vuelta antes de que se apague la anterior
        clearTimeout(tonadita.doneTimer);
        $('.tonadita').classList.remove('done');
        tonadita.step = 0;
      }
      tonaditaHit();
      flashTarget(el, 'hit');
      nextTuneAsk(now);
    } else {
      tuneStats.streak = 0;
      orchestra.blip(false);
      tonaditaMiss();
      flashTarget(el, 'miss');
    }
    updateTuneStats();
  }
  $$('.tune-target').forEach((t) => t.classList.toggle('dwell', !tuneNeedCenter && !t.classList.contains('done') && t.dataset.dir === input.zone));
}

function finishTune() {
  tunedThisSession = true;
  acceptInput = false;
  const next = afterTune;
  afterTune = null;
  if (next) next();
  else show('home');
}

$('#tuneDone').addEventListener('click', finishTune);
$('#tuneSkip').addEventListener('click', finishTune);
$('#tuneRedo').addEventListener('click', () => openTune(afterTune));

// ---------- juego ----------
let song = null;
let live = null; // la canción ajustada a la dificultad
let level = levelNow();
let round = [];
let game = null;
let playing = false;
let paused = false;
let runId = 0;
let feedbackTimer = null;

function renderBeats() {
  const n = live.windowBars * 4;
  $('#beats').innerHTML = Array.from({ length: n }, (_, i) => `<span class="beat${i >= n - 2 ? ' cue' : ''}"></span>`).join('');
}

function updateHud() {
  $('#hudScore').textContent = game.score;
  $('#hudCombo').textContent = game.combo;
  const fill = $('#hudHarmony');
  fill.style.width = `${game.harmony}%`;
  fill.classList.toggle('low', game.harmony <= 50);
  const left = triesLeft(game);
  $('#hudTries').textContent = left === 0 ? 'Sin intentos' : left === 1 ? 'Último intento' : `Aguanta ${left} fallos`;
}

function showCountIn(big, small = '') {
  const el = $('#countIn');
  el.innerHTML = `${esc(big)}${small ? `<small>${esc(small)}</small>` : ''}`;
  el.hidden = false;
}

function startSong(s) {
  runId += 1;
  endLecture();
  clearCracks();
  const rid = runId;
  song = s;
  level = levelNow();
  live = forLevel(s, level);
  round = pickRound(BANKS[settings.lesson], SHORT_ROUND || questionCount(s), Math.random, { context: !!level.context });
  game = createGame(round.length, level);
  $('.tuning .meter').style.setProperty('--tries', level.tries);
  playing = true;
  paused = false;
  acceptInput = false;
  selector.reset();
  band.setSong(live);
  show('play');
  $('#hudSong').textContent = s.title;
  $('#hudProgress').textContent = `${round.length} preguntas`;
  $('#sentence').textContent = '';
  $('#translation').textContent = '';
  $('#feedback').hidden = true;
  $('#overLayer').hidden = true;
  document.body.classList.remove('over-shown');
  $('#pauseLayer').hidden = true;
  DIRS.forEach((d) => {
    optEl[d].className = 'opt';
    optEl[d].querySelector('.opt-text').textContent = '';
    optEl[d].hidden = true;
  });
  renderBeats();
  updateHud();
  showCountIn('Prepárate', `${s.genre}. ${lessonNow().title}. ${level.name}: tienes ${secs(live)} segundos por pregunta y la orquesta aguanta ${level.tries} fallos.`);

  const draw = Tone.getDraw();
  // Las muestras suelen estar listas (se cargan en segundo plano); si no, el "Prepárate" espera.
  orchestra.prepare(s).then(() => rid === runId && orchestra.play(live, round.length, {
    onDownbeat(w, time) {
      let info = { layers: layersFor(game.combo), sour: game.sour };
      if (w > 0) {
        const q = round[w - 1];
        const picked = selector.selected;
        const r = judge(game, q, picked);
        info = { judged: true, ok: r.ok, layers: r.layers, sour: r.sour, over: r.over, mood: moodFor(game) };
        draw.schedule(() => rid === runId && showJudgement(q, picked, r), time);
      }
      if (info.over) {
        draw.schedule(() => rid === runId && gameOverScene(rid), time + 1.4);
      } else if (w < round.length) {
        draw.schedule(() => {
          if (rid !== runId) return;
          if (w === 0) showQuestion(0);
          else setTimeout(() => rid === runId && showQuestion(w), 380);
        }, time);
      }
      return info;
    },
    onBeat(bar, beat, pos) {
      if (rid !== runId) return;
      band.beat(bar, beat);
      if (bar < INTRO_BARS) {
        if (bar === INTRO_BARS - 1) showCountIn(String(4 - beat));
        return;
      }
      if (!pos) return;
      const k = pos.i * 4 + beat;
      $$('#beats .beat').forEach((el, i) => el.classList.toggle('on', i <= k));
    },
    // Ya contestaste (y no la cambiaste en el último cuarto de segundo): pasa a la siguiente.
    canAdvance() {
      return rid === runId && acceptInput && !paused && !!selector.selected && performance.now() - selectedAt >= 250;
    },
    onEnd() {
      if (rid !== runId) return;
      playing = false;
      showResults();
    },
  }));
}

function showQuestion(w) {
  if (!playing) return;
  const q = round[w];
  $('#countIn').hidden = true;
  selector.reset();
  input.zone = null;
  acceptInput = true;
  questionAt = performance.now();
  const [a, b] = q.s.split('___');
  $('#sentence').innerHTML = `${esc(a)}<span class="gap" id="gap"></span>${esc(b)}${q.v ? `<span class="verb">(${esc(q.v)})</span>` : ''}`;
  $('#translation').textContent = level.translate ? q.es : '';
  DIRS.forEach((d) => {
    const el = optEl[d];
    el.className = 'opt';
    el.hidden = false;
    el.style.setProperty('--dwell', 0);
    el.querySelector('.opt-text').textContent = q.options[d];
    el.setAttribute('aria-label', `${DIR_ES[d]}: ${q.options[d]}`);
  });
  $('#hudProgress').textContent = `Pregunta ${w + 1} de ${round.length}. Tema ${lessonNow().numeral}: ${lessonNow().title}`;
  $$('#beats .beat').forEach((el) => el.classList.remove('on'));
}

let lastSelected = null;
let selectedAt = 0;
function updateOptions() {
  if (selector.selected !== lastSelected) {
    lastSelected = selector.selected;
    selectedAt = performance.now();
  }
  if (!acceptInput) return;
  DIRS.forEach((d) => {
    const el = optEl[d];
    el.classList.toggle('selected', selector.selected === d);
    const dwell = selector.candidate === d && selector.selected !== d ? selector.progress : 0;
    el.style.setProperty('--dwell', dwell.toFixed(3));
  });
}

function filled(q) {
  const [a, b] = q.s.split('___');
  return `${esc(a)}<mark>${esc(q.ok)}</mark>${esc(b)}`;
}

function showJudgement(q, picked, r) {
  acceptInput = false;
  DIRS.forEach((d) => {
    const el = optEl[d];
    el.classList.remove('selected');
    el.style.setProperty('--dwell', 0);
    if (d === q.correctDir) el.classList.add('correct');
    else if (d === picked && !r.ok) el.classList.add('wrong');
    else el.classList.add('dim');
  });
  const gap = $('#gap');
  if (gap) gap.textContent = q.ok;
  band.layers = r.layers;
  band.sour = r.sour;
  if (r.ok) band.good();
  else band.bad();
  if (r.ok) maybeRepair();
  // si ya estaban enojados y vuelves a fallar, otro avienta algo o se va
  const mood = moodFor(game);
  if (!r.ok && mood === 3 && band.mood === 3) band.escalate();
  else band.setMood(mood);
  if (r.ok && game.combo % 5 === 0) {
    band.celebrate();
    voices.say(enOrEs(['banda-bravo', 'banda-eso', 'banda-sigue'], ['banda-es-eso', 'banda-es-bravo']));
  }
  updateHud();

  const fb = $('#feedback');
  clearTimeout(feedbackTimer);
  if (r.ok) {
    fb.className = 'feedback';
    fb.innerHTML = `<p class="fb-line">${filled(q)}</p><p class="fb-why">+${r.points} puntos</p>`;
    feedbackTimer = setTimeout(() => {
      fb.hidden = true;
    }, 2200);
  } else {
    fb.className = 'feedback bad';
    const pickedLine = picked ? `Elegiste «${esc(q.options[picked])}».` : 'No elegiste ninguna a tiempo.';
    fb.innerHTML = `<p class="fb-line">${filled(q)}</p><p class="fb-why">${pickedLine} ${esc(whyFor(q, picked ? q.options[picked] : null))}</p>`;
    // da tiempo de leerla, pero no se queda encima de las preguntas que siguen
    feedbackTimer = setTimeout(() => {
      fb.hidden = true;
    }, Math.min(5000, Math.max(2600, windowSeconds(live) * 900)));
  }
  fb.hidden = false;
}

function reviewHTML(entries) {
  return entries
    .map(
      (e) => `
      <div class="review-item">
        <p class="r-sentence">${filled(e.q)}</p>
        <p class="r-picked">${e.picked ? `Elegiste «${esc(e.picked)}».` : 'No elegiste ninguna a tiempo.'}</p>
        <p class="r-why">${esc(whyFor(e.q, e.picked))}</p>
      </div>`,
    )
    .join('');
}

function showGameOver() {
  playing = false;
  acceptInput = false;
  const misses = game.log.filter((e) => !e.ok).slice(-Math.min(4, game.tries));
  $('#overReview').innerHTML = reviewHTML(misses);
  $('#overText').textContent = `En ${level.name} la orquesta aguanta ${level.tries} fallos y ya se acabaron. Repasa tus errores y vuelve a intentarlo.`;
  document.body.classList.add('over-shown'); // el vidrio roto no tapa el cuadro
  $('#overLayer').hidden = false;
  band.stopPlaying();
  restCamera();
  $('#retryBtn').focus({ preventScroll: true });
}

const GRADE_TITLE = {
  S: 'Ovación de pie.',
  A: 'Gran concierto.',
  B: 'Buen concierto.',
  C: 'La orquesta te siguió a ratos.',
  D: 'Hay que ensayar más.',
};

function showResults() {
  const g = grade(game);
  $('#resGrade').textContent = g;
  $('#resTitle').textContent = GRADE_TITLE[g];
  $('#resStats').textContent = `${song.title} con el tema ${lessonNow().numeral}: ${game.correct} de ${game.total} correctas, ${game.score} puntos, mejor racha de ${game.bestCombo}.`;
  const misses = game.log.filter((e) => !e.ok);
  $('#reviewTitle').textContent = misses.length ? 'Para repasar' : 'Sin errores en esta pieza.';
  $('#review').innerHTML = reviewHTML(misses);
  const prev = best[bestKey(song)];
  if (!prev || game.score > prev.score) {
    best[bestKey(song)] = { grade: g, score: game.score };
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
    renderSongs();
  }
  const next = nextSong(song);
  $('#nextBtn').hidden = !next;
  if (next) $('#nextBtn').textContent = `Siguiente canción: ${next.title}`;
  restCamera();
  show('results');
}

// La que sigue en la lista (la sorpresa, solo si ya se desbloqueó).
function nextSong(s) {
  const list = playable(SONGS, sorpresa.unlocked);
  return list[list.indexOf(s) + 1];
}

function togglePause() {
  if (!playing) return;
  if (paused) {
    paused = false;
    $('#pauseLayer').hidden = true;
    orchestra.resume();
  } else {
    paused = true;
    orchestra.pause();
    $('#pauseLayer').hidden = false;
    $('#resumeBtn').focus({ preventScroll: true });
  }
}

function quitToMenu() {
  runId += 1;
  document.body.classList.remove('over-shown');
  endLecture();
  playing = false;
  paused = false;
  acceptInput = false;
  orchestra.stop();
  clearTimeout(feedbackTimer);
  show('home');
}

$('#pauseBtn').addEventListener('click', togglePause);
$('#resumeBtn').addEventListener('click', togglePause);
$('#quitBtn').addEventListener('click', quitToMenu);
$('#retryBtn').addEventListener('click', () => chooseSong(song));
$('#overMenuBtn').addEventListener('click', quitToMenu);
$('#againBtn').addEventListener('click', () => chooseSong(song));
$('#menuBtn').addEventListener('click', () => show('home'));
$('#nextBtn').addEventListener('click', () => {
  const next = nextSong(song);
  if (next) chooseSong(next);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing && !paused) togglePause();
});

// ---------- arranque ----------
renderLessons();
renderSongs();
renderVisit();
bindSetup();
updateCamButton();
show('home');
requestAnimationFrame(frame);
// Se desbloqueó pero no se alcanzó a celebrar (el navegador abrió Adfay en esta misma pestaña): ahora.
if (sorpresa.unlocked && pendingCelebration(localStorage)) {
  sorpresa.fresh = true;
  settings.song = SORPRESA_SONG;
  saveSettings();
  renderSongs();
  whenVisible(() => celebrate(), 700);
}

// Para pruebas desde la consola.
window.batuta = { settings, selector, tracker, orchestra, band, input, crackAt, tune: { open: openTune, phase: setTunePhase }, get tunePhase() { return tunePhase; }, get tuneAsk() { return tuneAsk; }, get game() { return game; }, get round() { return round; }, get live() { return live; } };
