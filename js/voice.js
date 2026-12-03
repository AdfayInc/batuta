// Voces de los personajes.
// Primero busca una grabación en voces/ con el nombre de la frase (por ejemplo voces/regano-problema.mp3,
// hecha con ElevenLabs o con tu propia voz). Si no la encuentra, usa la voz sintética del navegador.
// El guion para grabarlas está en voces/GUION.md.

const Tone = globalThis.Tone;
const BASE = new URL('../voces/', import.meta.url).href;

// Quién habla: el tono y la velocidad de la voz sintética de cada uno.
export const CAST = {
  regano: { name: 'El músico enojón', pitch: 0.7, rate: 1.02 },
  banda: { name: 'La banda', pitch: 1.05, rate: 1.12 },
  maestro: { name: 'El maestro', pitch: 1.12, rate: 0.9 },
  conserje: { name: 'El limpiavidrios', pitch: 0.9, rate: 0.98 },
};

// Frases fijas. id = nombre del archivo (sin extensión). en = lo que dice; es = el subtítulo.
// Muchas usan -ing a propósito: hasta el regaño enseña.
export const LINES = {
  // la escalerita: cuando fallas casi todo
  'regano-hey': { en: 'Hey! Hey, you! Up here!', es: '¡Oye! ¡Oye, tú! ¡Acá arriba!', how: 'Gritando para llamar la atención.' },
  'regano-alto': { en: 'Okay, everybody, stop playing. Stop!', es: 'A ver, todos, dejen de tocar. ¡Alto!', how: 'Mandón, harto.' },
  'regano-problema': { en: 'What is your problem, bro?', es: '¿Cuál es tu problema, bro?', how: 'Incrédulo, como regañando a un amigo.' },
  'regano-cerebro': { en: 'Are you even using your brain?', es: '¿Siquiera estás usando tu cerebro?', how: 'Exasperado, despacio.' },
  'regano-mil': { en: "I've explained it a thousand and one times!", es: '¡Te lo he explicado mil y una veces!', how: 'Desesperado, subiendo el volumen.' },
  'regano-adivinar': { en: 'Stop guessing and start thinking!', es: '¡Deja de adivinar y empieza a pensar!', how: 'Firme, marcando cada palabra.' },
  'regano-cansado': { en: "I'm tired of hearing wrong answers.", es: 'Estoy cansado de oír respuestas equivocadas.', how: 'Cansado, suspirando.' },
  'regano-disfrutas': { en: 'Do you enjoy making us suffer?', es: '¿Disfrutas hacernos sufrir?', how: 'Dramático, ofendido.' },
  'regano-facil': { en: "It's easy! Verb plus -ing. Running. Swimming. Studying!", es: '¡Es fácil! Verbo más -ing. Running. Swimming. Studying!', how: 'Como maestro impaciente, contando con los dedos.' },
  'regano-repasa': { en: 'Go review the lesson. Right now.', es: 'Ve a repasar el tema. Ahorita.', how: 'Seco, señalando.' },
  'regano-basta': { en: "Enough! I'm going home.", es: '¡Ya basta! Me voy a mi casa.', how: 'Explota y se rinde.' },
  'regano-otra': { en: 'Okay. Deep breath. Keep practicing, and try again.', es: 'Bueno. Respira. Sigue practicando e inténtalo otra vez.', how: 'Se calma, casi cariñoso.' },

  // ...y también reclama en español (lang: 'es': es = lo que dice; en = el subtítulo, en inglés)
  'regano-es-oye': { lang: 'es', es: '¡Oye, oye! ¡Tú! ¡Sí, tú! ¡Acá arriba!', en: 'Hey, hey! You! Yes, you! Up here!', how: 'Gritando para llamar la atención.' },
  'regano-es-bro': { lang: 'es', es: '¿Qué onda contigo, bro? ¿Qué te pasa?', en: "What's up with you, bro? What's wrong with you?", how: 'Incrédulo, como regañando a un compa.' },
  'regano-es-mil': { lang: 'es', es: '¡Ya te expliqué mil y una veces cómo funcionan los gerundios!', en: "I've explained how gerunds work a thousand and one times!", how: 'Desesperado, subiendo el volumen.' },
  'regano-es-cerebro': { lang: 'es', es: '¿Estás usando el cerebro, o nomás le estás atinando?', en: 'Are you using your brain, or just guessing?', how: 'Exasperado, despacio.' },
  'regano-es-facil': { lang: 'es', es: '¡Está bien fácil! Al verbo le pones -ing: running, swimming, studying.', en: "It's really easy! Add -ing to the verb: running, swimming, studying.", how: 'Maestro impaciente, contando con los dedos.' },
  'regano-es-orquesta': { lang: 'es', es: '¡Mira nada más! ¡Ya hiciste llorar al violinista!', en: 'Look at that! You made the violinist cry!', how: 'Dramático, señalando.' },
  'regano-es-basta': { lang: 'es', es: '¡Ya basta! ¡Me voy a mi casa!', en: "Enough! I'm going home!", how: 'Explota y se rinde.' },
  'regano-es-otra': { lang: 'es', es: 'Bueno, ya. Respira hondo, repasa el tema y lo vuelves a intentar.', en: 'Okay, fine. Take a deep breath, review the lesson, and try again.', how: 'Se calma, casi cariñoso.' },

  // gritos de la banda mientras tocas
  'banda-enserio': { en: 'Seriously?!', es: '¿En serio?', how: 'Indignado.' },
  'banda-ay': { en: 'Oh, come on!', es: '¡Ay, por favor!', how: 'Frustrado.' },
  'banda-renuncio': { en: "That's it, I quit!", es: '¡Ya estuvo, renuncio!', how: 'Enojado, yéndose.' },
  'banda-quefue': { en: 'What was that?', es: '¿Qué fue eso?', how: 'Confundido.' },
  'banda-no': { en: 'No, no, no, no!', es: '¡No, no, no, no!', how: 'Desesperado.' },
  'banda-eso': { en: "Yeah! That's it!", es: '¡Eso! ¡Así es!', how: 'Contento.' },
  'banda-bravo': { en: 'Bravo!', es: '¡Bravo!', how: 'Aplaudiendo.' },
  'banda-sigue': { en: 'Keep going!', es: '¡Sigue así!', how: 'Animando.' },
  'banda-es-neta': { lang: 'es', es: '¿Neta?', en: 'Seriously?', how: 'Indignado.' },
  'banda-es-nomanches': { lang: 'es', es: '¡No manches!', en: 'No way!', how: 'Frustrado.' },
  'banda-es-renuncio': { lang: 'es', es: '¡Ya estuvo! ¡Renuncio!', en: "That's it! I quit!", how: 'Enojado, yéndose.' },
  'banda-es-quefue': { lang: 'es', es: '¿Qué fue eso?', en: 'What was that?', how: 'Confundido.' },
  'banda-es-eso': { lang: 'es', es: '¡Eso! ¡Así mero!', en: 'Yes! Just like that!', how: 'Contento.' },
  'banda-es-bravo': { lang: 'es', es: '¡Bravo, maestro!', en: 'Bravo, maestro!', how: 'Aplaudiendo.' },

  // el limpiavidrios que repara la pantalla cuando vuelves a acertar
  'conserje-tranquilo': { en: "Don't worry, I'm fixing it.", es: 'No te preocupes, ya lo estoy arreglando.', how: 'Tranquilo, trabajador.' },
  'conserje-sigue': { en: "Keep answering. I'm working here.", es: 'Sigue contestando. Aquí ando trabajando.', how: 'Ocupado, sin voltear.' },
  'conserje-quien': { en: 'Who keeps throwing things at the glass?', es: '¿Quién sigue aventando cosas al vidrio?', how: 'Quejándose.' },
  'conserje-listo': { en: 'All done! Please stop breaking my glass.', es: '¡Listo! Por favor, deja de romper mi vidrio.', how: 'Orgulloso y un poco harto.' },
  'conserje-es-quien': { lang: 'es', es: '¿Quién anda aventando cosas al vidrio?', en: 'Who keeps throwing things at the glass?', how: 'Quejándose.' },
  'conserje-es-tranquilo': { lang: 'es', es: 'Tranquilo, yo lo arreglo. Usted siga contestando.', en: "Relax, I'll fix it. You keep answering.", how: 'Tranquilo, trabajador.' },
  'conserje-es-listo': { lang: 'es', es: '¡Listo! Como nuevo. Ahora no me lo vuelvan a romper.', en: "Done! Good as new. Now don't break it again.", how: 'Orgulloso.' },

  // el maestro de "Repasar el tema"
  'maestro-hola': { en: "Hi! I'm the maestro. Let's learn something before playing.", es: '¡Hola! Soy el maestro. Aprendamos algo antes de tocar.', how: 'Amable, con energía.' },
  'maestro-tema-1': { en: 'Lesson one: making the -ing form. Most verbs just add -ing.', es: 'Tema uno: cómo se forma el -ing. Casi todos los verbos solo agregan -ing.', how: 'Claro, como maestro.' },
  'maestro-tema-2': { en: 'Lesson two: things happening right now. She is running. We were playing.', es: 'Tema dos: lo que está pasando. Ella está corriendo. Estábamos jugando.', how: 'Claro.' },
  'maestro-tema-3': { en: 'Lesson three: the -ing form can be a noun. Swimming is fun!', es: 'Tema tres: el -ing puede ser un sustantivo. ¡Nadar es divertido!', how: 'Claro.' },
  'maestro-tema-4': { en: "Lesson four: after at, in, of, for and by, use -ing. I'm good at cooking.", es: 'Tema cuatro: después de at, in, of, for y by, usa -ing. Soy bueno para cocinar.', how: 'Claro.' },
  'maestro-tema-5': { en: 'Lesson five: some verbs want -ing. I enjoy dancing. I finished eating.', es: 'Tema cinco: algunos verbos piden -ing. Disfruto bailar. Terminé de comer.', how: 'Claro.' },
  'maestro-tema-6': { en: 'Lesson six: -ing or to? I enjoy swimming, but I want to swim.', es: 'Tema seis: ¿-ing o to? Disfruto nadar, pero quiero nadar.', how: 'Claro.' },
  'maestro-tema-7': { en: 'Lesson seven: the tricky ones. Stop, remember, try, and used to.', es: 'Tema siete: las trampas. Stop, remember, try y used to.', how: 'Misterioso.' },
  'maestro-clic': { en: "Click any example and I'll read it for you.", es: 'Dale clic a cualquier ejemplo y te lo leo.', how: 'Servicial.' },
  'maestro-bien': { en: "Nice! You're learning fast.", es: '¡Bien! Aprendes rápido.', how: 'Orgulloso.' },
  'maestro-calma': { en: 'Take your time. Reading is part of learning.', es: 'Tómate tu tiempo. Leer también es aprender.', how: 'Tranquilo.' },
  'maestro-listo': { en: "Ready? Let's start playing!", es: '¿Listo? ¡A tocar!', how: 'Emocionado.' },

  // la clase en el pizarrón (las explicaciones de cada regla, en español, salen de js/questions.js: clase-TEMA-REGLA)
  'maestro-repite': { en: 'Listen and repeat after me.', es: 'Escucha y repite después de mí.', how: 'Como maestro de idiomas, claro y despacio.' },
  'maestro-quiz': { en: "Pop quiz! Let's see what you learned.", es: '¡Examen sorpresa! A ver qué aprendiste.', how: 'Juguetón, frotándose las manos.' },
  'maestro-correcto': { en: 'Correct! Very good.', es: '¡Correcto! Muy bien.', how: 'Contento.' },
  'maestro-exacto': { en: 'Exactly! You got it.', es: '¡Exacto! Le entendiste.', how: 'Orgulloso.' },
  'maestro-casi': { en: 'Not quite. Look at the board.', es: 'Casi. Mira el pizarrón.', how: 'Paciente, sin regañar.' },
  'maestro-perfecto': { en: "Perfect score! You're ready for the stage.", es: '¡Calificación perfecta! Ya estás listo para el escenario.', how: 'Emocionado, aplaudiendo.' },
  'maestro-fin': { en: "Class dismissed! Now let's play some music.", es: '¡Se acabó la clase! Ahora a tocar.', how: 'Alegre, como cuando suena la campana.' },
};

export const speakerOf = (id) => id.split('-')[0];
// Lo que se dice en voz alta y el subtítulo (las frases en español llevan el subtítulo en inglés).
export const spokenText = (line) => (line.lang === 'es' ? line.es : line.en);
export const subtitleText = (line) => (line.lang === 'es' ? line.en : line.es);
// Texto para la voz: sin flechas; en inglés "-ing" letra por letra; en español "+" se dice "más"
// y "OPen" (la fuerza de la voz en mayúsculas) se lee normal.
export const speakable = (text, lang = 'en') => {
  let t = text.replace(/\s*→\s*/g, ', ');
  // "No + -ing" dicho como "No más ing" suena a "nomás"; "be/get" se leería "be barra get".
  if (lang === 'es') t = t.replace(/\bNo \+ -ing\b/g, 'No seguido de ing').replace(/\b(\w+)\/(\w+)\b/g, '$1 o $2').replace(/(^|[\s(])-(ing|ando|iendo)\b/g, '$1$2').replace(/\s\+\s/g, ' más ').replace(/\b([A-Z]{2,}[a-z]+)\b/g, (w) => w.toLowerCase());
  else t = t.replace(/(^|[\s(])-ing\b/g, '$1i n g').replace(/\.?\s+=\s+/g, '. '); // "I love singing. = I love to sing." sin "equals"
  return t.replace(/\s+/g, ' ').trim();
};

export class Voices {
  constructor() {
    this.files = null; // id -> archivo en voces/
    this.on = true;
    this.speaking = false;
    this.who = null;
    this.current = null;
    this.ttsVoice = null;
    this.ttsVoiceEs = null;
    this.ttsLevelAt = 0;
    this.scanning = null;
    if ('speechSynthesis' in window) {
      const pick = () => {
        const all = speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
        this.ttsVoice = all.find((v) => /en-US/i.test(v.lang) && /google|natural|neural/i.test(v.name)) || all.find((v) => /en-US/i.test(v.lang)) || all[0] || null;
        // para las explicaciones en español de la clase
        const es = speechSynthesis.getVoices().filter((v) => /^es(-|_|$)/i.test(v.lang));
        this.ttsVoiceEs = es.find((v) => /es-(MX|US|419)/i.test(v.lang)) || es[0] || null;
      };
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  // Lee qué grabaciones hay en voces/ (la lista de archivos que da el servidor local).
  scan() {
    if (this.scanning) return this.scanning;
    this.scanning = fetch(BASE, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : ''))
      .then((html) => {
        const names = [...html.matchAll(/href="([^"?#]+\.(?:mp3|ogg|wav|m4a))"/gi)].map((m) => decodeURIComponent(m[1]).split('/').pop());
        this.files = new Map(names.map((n) => [n.replace(/\.[^.]+$/, ''), n]));
      })
      .catch(() => {
        this.files = new Map();
      });
    return this.scanning;
  }

  // Qué tan abierta va la boca ahorita (0..1), para que el que habla la mueva.
  get level() {
    if (!this.speaking) return 0;
    if (this.meter) return Math.min(1, Math.max(0, this.meter.getValue() * 3.2));
    // voz sintética: no da volumen, así que la boca va al ritmo de las sílabas
    const t = performance.now() / 1000;
    return 0.25 + 0.75 * Math.abs(Math.sin(t * 11.5) * Math.sin(t * 4.3 + 1));
  }

  stop() {
    const c = this.current;
    this.current = null;
    if (c) c.cancel();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  // Dice una frase (id de LINES, o texto suelto con opts.text). Devuelve una promesa que se cumple al terminar.
  // opts.interrupt: corta lo que se esté diciendo; si no, y ya hay alguien hablando, no dice nada.
  // opts.lang: 'es' para frases en español (la voz sintética cambia a una voz en español).
  async say(id, opts = {}) {
    const line = LINES[id];
    const text = opts.text || (line ? spokenText(line) : '');
    const lang = opts.lang || line?.lang;
    if (!this.on || !text) return;
    if (this.speaking && !opts.interrupt) return;
    this.stop();
    await this.scan();
    const who = opts.who || speakerOf(id);
    const file = this.files.get(id);
    let finish;
    const done = new Promise((resolve) => {
      finish = resolve;
    });
    let over = false;
    const token = {
      cancel: () => end(),
    };
    const end = () => {
      if (over) return;
      over = true;
      if (this.current === token) this.current = null;
      if (this.current === null) {
        this.speaking = false;
        this.who = null;
      }
      token.cleanup?.();
      finish();
    };
    this.current = token;
    this.speaking = true;
    this.who = who;
    if (file && Tone) {
      try {
        if (Tone.getContext().state !== 'running') await Tone.start();
        const player = new Tone.Player();
        await player.load(BASE + encodeURIComponent(file));
        if (over) {
          player.dispose();
          return done;
        }
        const meter = new Tone.Meter({ smoothing: 0.5, normalRange: true });
        player.connect(meter);
        player.toDestination();
        this.meter = meter;
        player.onstop = () => end();
        token.cleanup = () => {
          if (this.meter === meter) this.meter = null;
          try {
            player.stop();
          } catch {
            /* ya se detuvo */
          }
          setTimeout(() => {
            player.dispose();
            meter.dispose();
          }, 100);
        };
        player.start();
        return done;
      } catch (err) {
        console.warn('[batuta] no pude tocar la grabación', file, err);
      }
    }
    // voz sintética del navegador
    const words = text.split(/\s+/).length;
    const guard = setTimeout(end, 900 + words * 400);
    token.cleanup = () => clearTimeout(guard);
    const tts = lang === 'es' ? this.ttsVoiceEs : this.ttsVoice;
    if ('speechSynthesis' in window && tts) {
      const u = new SpeechSynthesisUtterance(speakable(text, lang));
      const cast = CAST[who] || CAST.maestro;
      u.voice = tts;
      u.lang = tts.lang;
      u.pitch = opts.pitch ?? cast.pitch;
      u.rate = opts.rate ?? cast.rate;
      u.onend = end;
      u.onerror = end;
      speechSynthesis.speak(u);
    }
    return done;
  }
}
