// La clase: "Repasar el tema" se vuelve un salón. El maestro escribe cada regla en el pizarrón,
// la explica en español, lee los ejemplos ("Listen and repeat", con tiempo para que repitas)
// y al final hace un examen sorpresa de 3 preguntas. Campana al empezar y al terminar.
//
// Como los músicos, no es IA de verdad: es un guion por pasos. Avanza solo cuando termina de
// hablar; puedes ir hacia atrás, adelante o pausarlo, y en el examen espera tu respuesta.

import { optionsFor, whyFor } from './questions.js';

const CANCEL = Symbol('cancel');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const words = (t) => String(t).trim().split(/\s+/).length;
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const QUIZ_SIZE = 3;

// Los pasos de una clase: bienvenida, una por regla, el examen y el final.
// En el tema I la última pregunta del examen va sin pista del verbo (gerundios parecidos: el
// contexto decide); en Difícil y Extremo (context) van así las tres.
export function classSteps(lesson, bank = [], n = QUIZ_SIZE, { context = false } = {}) {
  const steps = [{ type: 'intro' }];
  (lesson.rules || []).forEach((r, ri) => steps.push({ type: 'rule', ri }));
  shuffle([...bank])
    .slice(0, n)
    .forEach((q, qi) => {
      const { texts, ctx } = optionsFor(q, { context: context || qi === n - 1 });
      steps.push({ type: 'quiz', qi, q, ctx, opts: shuffle(texts) });
    });
  steps.push({ type: 'end' });
  return steps;
}

/**
 * ctx: {
 *   board, stepLabel, pauseBtn: elementos del DOM
 *   voices, maestro(): el muñeco 3D, lines: LINES, banks: BANKS
 *   markIng(en), esc(s), keepIng(html): formato del texto
 *   bubble(line|null): el globo del maestro
 *   sfx: { bell(), chalk(ms), blip(ok) }
 *   active(): true si la clase se ve en pantalla
 *   onEnd(score, total): al terminar
 * }
 */
export function createClassroom(ctx) {
  const { board, voices, esc, markIng, keepIng } = ctx;
  const st = { lesson: null, bank: [], mode: {}, steps: [], i: 0, seq: 0, paused: false, score: 0, answers: {}, greeted: false, repeatSaid: false };

  const step = () => st.steps[st.i];
  const alive = (seq) => seq === st.seq && ctx.active();

  // Dice una línea (o un texto suelto) y espera a que termine. Si la clase cambió de paso, corta.
  async function say(seq, id, { text, lang, bubble = true, gesture } = {}) {
    if (!alive(seq)) throw CANCEL;
    const line = ctx.lines[id];
    const en = text || line?.en || '';
    if (gesture) ctx.maestro()?.gesture(gesture, 60000);
    if (bubble && line) ctx.bubble(line);
    const t0 = performance.now();
    await voices.say(id, { interrupt: true, text: en, who: 'maestro', lang });
    if (!alive(seq)) throw CANCEL;
    // sin voz (o si terminó muy rápido): deja tiempo para leer
    const need = 700 + words(en) * 330 - (performance.now() - t0);
    if (need > 0) await pause(seq, need);
    if (bubble && line) ctx.bubble(null);
  }
  async function pause(seq, ms) {
    await wait(ms);
    if (!alive(seq)) throw CANCEL;
  }

  // Escribe con gis: el renglón aparece de izquierda a derecha y suena el gis.
  function write(el, ms) {
    if (!el) return 0;
    const len = el.textContent.length;
    const dur = ms || Math.min(1400, 180 + len * 22);
    el.style.setProperty('--wt', `${dur}ms`);
    el.classList.add('w');
    ctx.sfx.chalk(dur);
    return dur;
  }

  async function wipe(seq) {
    if (board.childElementCount) {
      board.classList.add('wipe');
      await wait(260);
      board.classList.remove('wipe');
    }
    if (!alive(seq)) throw CANCEL;
  }

  function label() {
    const s = step();
    const rules = st.lesson.rules.length;
    const quiz = st.steps.filter((x) => x.type === 'quiz').length;
    let t = '';
    if (s.type === 'intro') t = 'Bienvenida';
    else if (s.type === 'rule') t = `Regla ${s.ri + 1} de ${rules}: ${st.lesson.rules[s.ri].title}`;
    else if (s.type === 'quiz') t = `Examen sorpresa: pregunta ${s.qi + 1} de ${quiz}`;
    else t = 'Fin de la clase';
    ctx.stepLabel.textContent = t;
    ctx.stepLabel.style.setProperty('--p', (st.i / (st.steps.length - 1)).toFixed(3));
    // al final, el botón de pausa sirve para repetir la clase
    const over = s.type === 'end';
    ctx.pauseBtn.textContent = over ? 'Repetir la clase' : st.paused ? 'Seguir' : 'Pausa';
    ctx.pauseBtn.setAttribute('aria-pressed', String(!over && st.paused));
  }

  // ---------- cada tipo de paso ----------
  const L = () => st.lesson;

  async function intro(seq) {
    const l = L();
    board.innerHTML = `
      <p class="b-num ink">${esc(l.numeral)}</p>
      <h3 class="b-title ink">${keepIng(esc(l.title))}</h3>
      <p class="b-text ink">${keepIng(esc(l.blurb))}</p>`;
    ctx.sfx.bell();
    const [num, title, text] = board.children;
    write(num, 300);
    await pause(seq, 250);
    write(title);
    await pause(seq, 500);
    write(text);
    if (!st.greeted) {
      st.greeted = true;
      await say(seq, 'maestro-hola', { gesture: 'wave' });
    }
    if (ctx.lines[`maestro-tema-${l.level}`]) await say(seq, `maestro-tema-${l.level}`, { gesture: 'explain' });
  }

  async function rule(seq, ri) {
    const l = L();
    const r = l.rules[ri];
    board.innerHTML = `
      <h3 class="b-rule ink">${keepIng(esc(r.title))}</h3>
      <p class="b-text ink">${keepIng(esc(r.text))}</p>
      <ul class="b-examples">${r.examples
        .map(
          ([en, es], ei) =>
            `<li class="pending"><button type="button" class="b-ex ink" data-r="${ri}" data-e="${ei}" aria-label="Escuchar: ${esc(en)}"><span class="b-en" lang="en">${markIng(en)}</span><span class="b-es">${esc(es)}</span></button><span class="b-rep" aria-hidden="true">Repite</span></li>`,
        )
        .join('')}</ul>`;
    const [title, text] = board.children;
    const items = [...board.querySelectorAll('.b-examples li')];
    await pause(seq, write(title) * 0.7);
    write(text, Math.min(2200, 300 + r.text.length * 9));
    // explica la regla en español (el texto ya está en el pizarrón, así que sin globo)
    await say(seq, `clase-${l.level}-${ri + 1}`, { text: r.text, lang: 'es', bubble: false, gesture: 'explain' });
    if (!st.repeatSaid) {
      st.repeatSaid = true;
      await say(seq, 'maestro-repite', { gesture: 'explain' });
    }
    for (const [ei, li] of items.entries()) {
      const [en] = r.examples[ei];
      li.classList.remove('pending');
      items.forEach((x) => x.classList.toggle('now', x === li));
      await pause(seq, write(li.querySelector('.b-ex')) * 0.6);
      await say(seq, `ej-${l.level}-${ri + 1}-${ei + 1}`, { text: en, bubble: false, gesture: 'point' });
      // tu turno: repítelo en voz alta
      li.classList.add('repeat');
      ctx.maestro()?.gesture('idle', 0);
      await pause(seq, 900 + words(en) * 450);
      li.classList.remove('repeat', 'now');
      li.classList.add('done');
    }
  }

  async function quiz(seq, s) {
    const { q, qi, opts } = s;
    const noHint = s.ctx;
    const answered = st.answers[qi];
    // sin pista: ni el verbo ni la traducción hasta que contestes
    board.innerHTML = `
      <p class="b-kicker">Examen sorpresa, pregunta ${qi + 1}${noHint ? '. Sin pista: ¿cuál tiene sentido aquí?' : ''}</p>
      <p class="b-q ink" lang="en">${esc(q.s).replace('___', '<span class="b-blank">&nbsp;</span>')}</p>
      <p class="b-es"${noHint ? ' hidden' : ''}>${esc(q.es)}${q.v && !noHint ? `  (verbo: <i lang="en">${esc(q.v)}</i>)` : ''}</p>
      <div class="b-opts" role="group" aria-label="Respuestas">${opts
        .map((o, k) => `<button type="button" class="b-opt" data-k="${k}" lang="en"><span class="b-key" aria-hidden="true">${k + 1}</span>${esc(o)}</button>`)
        .join('')}</div>
      <p class="b-why ink" hidden></p>`;
    write(board.querySelector('.b-q'));
    if (answered) {
      mark(s, answered.k);
      return;
    }
    if (qi === 0) await say(seq, 'maestro-quiz', { gesture: 'wave' });
    ctx.maestro()?.gesture('think', 600000);
    board.querySelector('.b-opt')?.focus({ preventScroll: true });
    throw WAITING;
  }
  const WAITING = Symbol('waiting');

  function mark(s, k) {
    const ok = s.opts[k] === s.q.ok;
    const blank = board.querySelector('.b-blank');
    if (blank) {
      blank.textContent = s.q.ok;
      blank.classList.add('filled');
    }
    board.querySelectorAll('.b-opt').forEach((b, i) => {
      b.disabled = true;
      if (s.opts[i] === s.q.ok) b.classList.add('right');
      else if (i === k) b.classList.add('wrong');
    });
    board.querySelector('.b-es').hidden = false;
    if (!ok) {
      const why = board.querySelector('.b-why');
      why.innerHTML = keepIng(esc(whyFor(s.q, s.opts[k])));
      why.hidden = false;
      write(why);
    }
    return ok;
  }

  // Contestar el examen (clic o teclas 1 a 4).
  async function answer(k) {
    const s = step();
    if (!s || s.type !== 'quiz' || st.answers[s.qi] || k < 0 || k >= s.opts.length) return;
    const seq = ++st.seq;
    const ok = mark(s, k);
    st.answers[s.qi] = { k, ok };
    if (ok) st.score += 1;
    ctx.sfx.blip(ok);
    try {
      if (ok) await say(seq, s.qi % 2 ? 'maestro-exacto' : 'maestro-correcto', { gesture: 'wave' });
      else {
        await say(seq, 'maestro-casi', { gesture: 'point' });
        await pause(seq, 800 + words(s.q.why) * 260);
      }
      await advance(seq);
    } catch (e) {
      if (e !== CANCEL) throw e;
    }
  }

  async function end(seq) {
    const total = st.steps.filter((x) => x.type === 'quiz').length;
    board.innerHTML = `
      <p class="b-kicker ink" lang="en">Class dismissed!</p>
      <h3 class="b-title ink">Se acabó la clase</h3>
      <p class="b-score ink">Examen sorpresa: ${st.score} de ${total}</p>
      <p class="b-text ink">${st.score === total ? 'Ya estás listo para el escenario.' : 'Ahora practícalo con la música; también puedes repetir la clase.'}</p>`;
    ctx.sfx.bell();
    [...board.children].forEach((el, i) => setTimeout(() => write(el), i * 300));
    ctx.onEnd(st.score, total);
    await say(seq, st.score === total ? 'maestro-perfecto' : 'maestro-fin', { gesture: 'conduct' });
    ctx.maestro()?.gesture('idle', 0);
  }

  async function advance(seq) {
    if (!alive(seq) || st.paused) return;
    await pause(seq, 900);
    if (st.i < st.steps.length - 1) go(st.i + 1);
  }

  // ---------- control ----------
  async function go(i) {
    st.i = Math.max(0, Math.min(st.steps.length - 1, i));
    const seq = ++st.seq;
    voices.stop();
    ctx.bubble(null);
    label();
    const s = step();
    try {
      await wipe(seq);
      if (s.type === 'intro') await intro(seq);
      else if (s.type === 'rule') await rule(seq, s.ri);
      else if (s.type === 'quiz') {
        await quiz(seq, s);
        // ya estaba contestada: sigue de largo
        await pause(seq, 1500);
      } else {
        await end(seq);
        return;
      }
      ctx.maestro()?.gesture('idle', 0);
      await advance(seq);
    } catch (e) {
      if (e !== CANCEL && e !== WAITING) throw e;
    }
  }

  return {
    get running() {
      return !!st.lesson;
    },
    get score() {
      return st.score;
    },
    start(lesson, bank = st.bank, mode = st.mode) {
      st.lesson = lesson;
      st.bank = bank;
      st.mode = mode;
      st.steps = classSteps(lesson, bank, QUIZ_SIZE, mode);
      st.score = 0;
      st.answers = {};
      st.paused = false;
      go(0);
    },
    // Deja de hablar y de avanzar (al salir de la pantalla o al ver las tarjetas).
    stop(keepVoice = false) {
      st.seq += 1;
      if (!keepVoice) voices.stop();
      ctx.bubble(null);
    },
    resume() {
      if (!st.lesson) return;
      st.paused = false;
      go(st.i);
    },
    next() {
      if (st.lesson && st.i < st.steps.length - 1) {
        st.paused = false;
        go(st.i + 1);
      }
    },
    prev() {
      if (st.lesson && st.i > 0) {
        st.paused = false;
        go(st.i - 1);
      }
    },
    togglePause() {
      if (!st.lesson) return;
      if (step().type === 'end') {
        this.start(st.lesson);
        return;
      }
      st.paused = !st.paused;
      if (st.paused) {
        st.seq += 1;
        voices.stop();
        ctx.bubble(null);
        ctx.maestro()?.gesture('idle', 0);
        label();
      } else go(st.i);
    },
    // Clic en un ejemplo del pizarrón: lo vuelve a leer (y pausa la clase para que no se adelante).
    async readExample(ri, ei) {
      const l = st.lesson;
      const ex = l?.rules[ri]?.examples[ei];
      if (!ex) return;
      st.paused = true;
      const seq = ++st.seq;
      label();
      try {
        await say(seq, `ej-${l.level}-${ri + 1}-${ei + 1}`, { text: ex[0], bubble: false, gesture: 'point' });
        ctx.maestro()?.gesture('idle', 0);
      } catch (e) {
        if (e !== CANCEL) throw e;
      }
    },
    answer,
    get inQuiz() {
      const s = st.lesson && step();
      return !!s && s.type === 'quiz' && !st.answers[s.qi];
    },
  };
}
