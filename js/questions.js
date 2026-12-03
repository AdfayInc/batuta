// Contenido para aprender la forma -ing del inglés (gerundios y tiempos continuos).
//
// LESSONS: las 7 lecciones en orden. Cada una trae sus reglas para la tarjeta «Aprende».
// BANKS: preguntas por lección. Cada pregunta: s = oración con ___, ok = respuesta correcta,
// bad = 3 distractores, es = traducción, why = explicación corta (se muestra al fallar),
// v = verbo base (en la lección I siempre; se muestra como pista en Fácil y Medio).
// alt = (lección I) tres gerundios bien escritos, parecidos, que NO tienen sentido en esa oración,
// con su traducción. En Difícil y Extremo se quita la pista del verbo y dos de ellos entran como
// opciones: hay que leer el contexto para saber cuál va.
//
// Regla de oro al escribir preguntas: solo UNA opción puede ser correcta en esa oración.
// Ojo con «'s ___» (puede ser has + participio), con «To + verbo» como sujeto (también es
// correcto) y con like/love/hate/start/begin/continue (aceptan -ing y to).

export const LESSONS = [
  {
    level: 1,
    numeral: 'I',
    title: 'Cómo se forma el -ing',
    blurb: 'Cómo se escribe: running, making, lying, studying.',
    rules: [
      {
        title: 'La regla básica',
        text: 'Casi siempre solo le agregas -ing al verbo. Es como el -ando o -iendo del español.',
        examples: [['play → playing', 'jugar → jugando'], ['read → reading', 'leer → leyendo'], ['go → going', 'ir → yendo']],
      },
      {
        title: 'Adiós a la e muda',
        text: 'Si el verbo termina en una e que no suena, la quitas. Pero si termina en ee, o es be, la e se queda.',
        examples: [['make → making', 'hacer → haciendo'], ['dance → dancing', 'bailar → bailando'], ['see → seeing', 'ver → viendo']],
      },
      {
        title: 'Letra doble',
        text: 'Si termina en consonante + vocal + consonante y la fuerza de la voz va al final, doblas la última letra. Si la fuerza va al inicio (OPen, VISit) o termina en w, x o y, no se dobla.',
        examples: [['run → running', 'correr → corriendo'], ['begin → beginning', 'empezar → empezando'], ['open → opening', 'abrir → abriendo']],
      },
      {
        title: 'ie, y y c',
        text: 'ie cambia a y: lie → lying. La y del final se queda: study → studying. Y si termina en c, le agregas k: panic → panicking.',
        examples: [['die → dying', 'morir → muriendo'], ['cry → crying', 'llorar → llorando'], ['panic → panicking', 'entrar en pánico → entrando en pánico']],
      },
    ],
  },
  {
    level: 2,
    numeral: 'II',
    title: 'El -ing en acción',
    blurb: 'Lo que está pasando: she is running, we were playing.',
    rules: [
      {
        title: 'Está pasando ahora',
        text: 'Para algo que pasa en este momento usas am, is o are + -ing. No se te olvide el am, is o are.',
        examples: [['She is running.', 'Ella está corriendo.'], ['We are eating.', 'Estamos comiendo.'], ["I'm not sleeping.", 'No estoy durmiendo.']],
      },
      {
        title: 'Estaba y estará',
        text: 'Para algo que estaba pasando usas was o were + -ing. Para algo que estará pasando, will be + -ing.',
        examples: [
          ['I was reading when you called.', 'Estaba leyendo cuando llamaste.'],
          ['They were playing outside.', 'Estaban jugando afuera.'],
          ['Tomorrow at 5 I will be swimming.', 'Mañana a las 5 voy a estar nadando.'],
        ],
      },
      {
        title: 'Verbos sin -ing',
        text: 'Algunos verbos no son acciones sino lo que sabes, quieres o tienes: know, want, need, understand, believe, belong. Con ellos no se usa -ing.',
        examples: [['I know his name.', 'Me sé su nombre.'], ['She wants a dog.', 'Quiere un perro.'], ['This pen belongs to me.', 'Esta pluma es mía.']],
      },
      {
        title: 'have: tener o hacer',
        text: 'have como «tener» no lleva -ing: I have a dog. Pero cuando es una actividad, sí: having lunch, having fun.',
        examples: [['I have a cat.', 'Tengo un gato.'], ['We are having breakfast.', 'Estamos desayunando.'], ['They are having a great time.', 'Se la están pasando súper bien.']],
      },
    ],
  },
  {
    level: 3,
    numeral: 'III',
    title: '-ing como sustantivo',
    blurb: 'Swimming is fun, my hobby is drawing, no smoking.',
    rules: [
      {
        title: 'La acción como sujeto',
        text: 'Cuando una acción es de lo que hablas, va con -ing. En español dices «nadar es divertido»; en inglés, swimming is fun.',
        examples: [['Swimming is fun.', 'Nadar es divertido.'], ['Reading helps you learn.', 'Leer te ayuda a aprender.'], ['Is cooking hard?', '¿Es difícil cocinar?']],
      },
      {
        title: 'Después de is',
        text: 'Para decir cuál es tu pasatiempo, tu deporte o tu tarea, también usas -ing después de is.',
        examples: [['My hobby is painting.', 'Mi pasatiempo es pintar.'], ['His favorite sport is boxing.', 'Su deporte favorito es el box.']],
      },
      {
        title: 'Letreros y cosas',
        text: 'En los letreros, No + -ing significa «prohibido». Y el -ing también nombra para qué sirve algo: swimming pool.',
        examples: [['No parking.', 'Prohibido estacionarse.'], ['No running in the halls.', 'No correr en los pasillos.'], ['a swimming pool', 'una alberca']],
      },
      {
        title: 'Lo que te gusta hacer',
        text: 'Después de like, love y hate, el -ing es lo que te gusta o no te gusta hacer. Con ellos también se vale to.',
        examples: [['I love dancing.', 'Me encanta bailar.'], ['She hates waking up early.', 'Odia levantarse temprano.']],
      },
    ],
  },
  {
    level: 4,
    numeral: 'IV',
    title: 'Después de at, in, of',
    blurb: 'good at cooking, thanks for helping, by studying.',
    rules: [
      {
        title: 'Preposición + -ing',
        text: 'Después de una preposición (at, in, of, for, about...) el verbo va con -ing. Nunca con to ni en forma base.',
        examples: [["I'm good at drawing.", 'Soy bueno para dibujar.'], ['Thanks for calling.', 'Gracias por llamar.'], ['She is afraid of falling.', 'Le da miedo caerse.']],
      },
      {
        title: 'Antes, después, sin...',
        text: 'before, after, without e instead of también son preposiciones. Igual que while (mientras), van con -ing.',
        examples: [
          ['Wash your hands before eating.', 'Lávate las manos antes de comer.'],
          ['He left without paying.', 'Se fue sin pagar.'],
          ['We walked instead of taking the bus.', 'Caminamos en vez de tomar el camión.'],
        ],
      },
      {
        title: 'by + -ing',
        text: 'by + -ing explica cómo logras algo. En español usas -ando o -iendo: by reading = leyendo.',
        examples: [['You learn by doing.', 'Se aprende haciendo.'], ['I got better by reading every day.', 'Mejoré leyendo todos los días.']],
      },
      {
        title: 'Propuestas y ganas',
        text: 'How about y What about + -ing proponen algo. feel like + -ing es «tener ganas de».',
        examples: [['How about going to the park?', '¿Qué tal si vamos al parque?'], ['What about making tacos?', '¿Y si hacemos tacos?'], ['I feel like dancing.', 'Tengo ganas de bailar.']],
      },
    ],
  },
  {
    level: 5,
    numeral: 'V',
    title: 'Verbos que piden -ing',
    blurb: 'enjoy, finish, avoid, keep... + -ing. Y go swimming.',
    rules: [
      {
        title: 'Verbos + -ing',
        text: 'Después de estos verbos, la otra acción va con -ing: enjoy, finish, avoid, mind, keep, practice, miss, imagine.',
        examples: [['I enjoy playing soccer.', 'Disfruto jugar futbol.'], ['She finished eating.', 'Terminó de comer.'], ['Do you mind sharing?', '¿Te molesta compartir?']],
      },
      {
        title: 'Más verbos + -ing',
        text: "También suggest, consider, deny, risk, quit, give up y can't stand. Aunque en español digas «sugiero ir», en inglés es I suggest going.",
        examples: [['I suggest going early.', 'Sugiero ir temprano.'], ["I can't stand losing.", 'No soporto perder.'], ['He gave up eating junk food.', 'Dejó de comer comida chatarra.']],
      },
      {
        title: 'go + -ing',
        text: 'Para deportes y actividades de diversión se dice go + -ing, sin to: go swimming, go shopping.',
        examples: [["Let's go swimming!", '¡Vamos a nadar!'], ['They go bowling on Fridays.', 'Van al boliche los viernes.']],
      },
      {
        title: 'Tu tiempo + -ing',
        text: 'spend time, waste time, have fun y be busy también van con -ing: I spent the day drawing.',
        examples: [['I spent hours drawing.', 'Me pasé horas dibujando.'], ['We had fun singing.', 'Nos divertimos cantando.'], ["I'm busy studying.", 'Estoy ocupado estudiando.']],
      },
    ],
  },
  {
    level: 6,
    numeral: 'VI',
    title: '¿-ing o to?',
    blurb: 'I enjoy swimming, pero I want to swim.',
    rules: [
      {
        title: 'Verbos + to',
        text: 'Estos verbos van con to + verbo: want, need, decide, hope, plan, learn, agree, promise, refuse. Casi siempre hablan de algo que todavía no pasa.',
        examples: [['I want to win.', 'Quiero ganar.'], ['We decided to stay.', 'Decidimos quedarnos.'], ['She promised to come.', 'Prometió venir.']],
      },
      {
        title: 'Verbos + -ing',
        text: 'Los de la lección V (enjoy, finish, avoid, mind, keep, miss, suggest...) siguen pidiendo -ing. Apréndetelos en dos listas.',
        examples: [['I enjoy reading.', 'Disfruto leer.'], ['He avoids eating meat.', 'Evita comer carne.']],
      },
      {
        title: 'Alguien + to',
        text: 'Con want, ask y tell puedes poner a una persona antes de to: My mom wants me to study.',
        examples: [['My mom wants me to study.', 'Mi mamá quiere que estudie.'], ['He asked me to wait.', 'Me pidió que esperara.'], ['She told us to sit down.', 'Nos dijo que nos sentáramos.']],
      },
      {
        title: 'Se valen los dos',
        text: 'like, love, hate, start, begin y continue aceptan las dos formas sin cambiar el significado.',
        examples: [['I love singing. = I love to sing.', 'Me encanta cantar.'], ['It started raining. = It started to rain.', 'Empezó a llover.']],
      },
    ],
  },
  {
    level: 7,
    numeral: 'VII',
    title: 'Las trampas',
    blurb: 'stop, remember, try, used to, look forward to...',
    rules: [
      {
        title: 'stop, remember, forget, regret',
        text: 'Con -ing hablas de algo que ya hacías o que ya pasó. Con to, de algo que haces o vas a hacer después.',
        examples: [['I stopped eating candy.', 'Dejé de comer dulces.'], ['I stopped to eat.', 'Me paré a comer.'], ['Remember to call me.', 'Acuérdate de llamarme.']],
      },
      {
        title: 'try: intentar o probar',
        text: 'try + to es esforzarte por hacer algo difícil. try + -ing es probar algo para ver si funciona.',
        examples: [["I'm trying to sleep.", 'Estoy tratando de dormir.'], ['Try drinking warm milk.', 'Prueba tomar leche tibia.']],
      },
      {
        title: 'Cuando to es preposición',
        text: 'En look forward to, be/get used to, object to, addicted to y when it comes to, el to es preposición, así que sigue -ing. Ojo: used to + verbo base significa «antes hacía».',
        examples: [
          ['I look forward to meeting you.', 'Tengo muchas ganas de conocerte.'],
          ["I'm used to waking up early.", 'Estoy acostumbrado a levantarme temprano.'],
          ['I used to have long hair.', 'Antes tenía el pelo largo.'],
        ],
      },
      {
        title: 'Frases fijas con -ing',
        text: "it's worth, can't help y there's no point in siempre van con -ing.",
        examples: [["It's worth trying.", 'Vale la pena intentarlo.'], ["I can't help yawning.", 'No puedo evitar bostezar.'], ["There's no point in crying.", 'No tiene caso llorar.']],
      },
    ],
  },
];

export const BANKS = {
  // I. Cómo se forma el -ing (ortografía). Siempre con v.
  1: [
    { s: 'She is ___ in the park.', v: 'run', ok: 'running', bad: ['runing', 'run', 'ran'], alt: [['raining', 'lloviendo'], ['ruining', 'arruinando'], ['rubbing', 'frotando']], es: 'Ella está corriendo en el parque.', why: 'run: consonante + vocal + consonante, así que se dobla la n: running.' },
    { s: 'They are ___ a cake.', v: 'make', ok: 'making', bad: ['makeing', 'make', 'made'], alt: [['waking', 'despertando'], ['raking', 'rastrillando'], ['aching', 'doliendo']], es: 'Están haciendo un pastel.', why: 'make termina en e muda: se quita la e y queda making.' },
    { s: 'I am ___ English right now.', v: 'study', ok: 'studying', bad: ['studing', 'studiing', 'studied'], alt: [['staying', 'quedándose'], ['stuffing', 'rellenando'], ['standing', 'parándose']], es: 'Estoy estudiando inglés ahorita.', why: 'study: la y del final se queda y se agrega -ing: studying.' },
    { s: 'He is ___ on the sofa.', v: 'lie', ok: 'lying', bad: ['lieing', 'liing', 'lie'], alt: [['tying', 'amarrando'], ['denying', 'negando'], ['lining', 'forrando']], es: 'Está acostado en el sillón.', why: 'lie: la terminación ie cambia a y: lying.' },
    { s: 'I think he is ___ to us.', v: 'lie', ok: 'lying', bad: ['lieing', 'lie', 'lied'], alt: [['tying', 'amarrando'], ['buying', 'comprando'], ['frying', 'friendo']], es: 'Creo que nos está mintiendo.', why: 'lie (mentir): la terminación ie cambia a y: lying.' },
    { s: 'We are ___ soccer after school.', v: 'play', ok: 'playing', bad: ['plaing', 'play', 'played'], alt: [['praying', 'rezando'], ['paying', 'pagando'], ['placing', 'colocando']], es: 'Estamos jugando futbol después de clases.', why: 'play termina en vocal + y: la y se queda y se agrega -ing: playing.' },
    { s: 'The kids are ___ in the pool.', v: 'swim', ok: 'swimming', bad: ['swiming', 'swim', 'swam'], alt: [['swinging', 'columpiándose'], ['sweeping', 'barriendo'], ['sewing', 'cosiendo']], es: 'Los niños están nadando en la alberca.', why: 'swim: consonante + vocal + consonante, se dobla la m: swimming.' },
    { s: 'Take an umbrella. It is ___.', v: 'rain', ok: 'raining', bad: ['rainning', 'rains', 'rained'], alt: [['training', 'entrenando'], ['ruining', 'arruinando'], ['running', 'corriendo']], es: 'Llévate un paraguas. Está lloviendo.', why: 'rain tiene dos vocales antes de la n, así que no se dobla: raining.' },
    { s: 'My mom is ___ dinner.', v: 'cook', ok: 'cooking', bad: ['cookking', 'cook', 'cooked'], alt: [['looking', 'mirando'], ['coughing', 'tosiendo'], ['kicking', 'pateando']], es: 'Mi mamá está haciendo la cena.', why: 'cook tiene dos vocales antes de la k, así que no se dobla: cooking.' },
    { s: 'I am ___ a story for class.', v: 'write', ok: 'writing', bad: ['writting', 'writeing', 'wrote'], alt: [['waiting', 'esperando'], ['riding', 'montando'], ['biting', 'mordiendo']], es: 'Estoy escribiendo un cuento para la clase.', why: 'write: se quita la e muda y la t no se dobla: writing.' },
    { s: 'Why are you ___?', v: 'cry', ok: 'crying', bad: ['criing', 'cry', 'cried'], alt: [['tying', 'amarrando'], ['denying', 'negando'], ['burying', 'enterrando']], es: '¿Por qué estás llorando?', why: 'cry: la y del final se queda antes de -ing: crying.' },
    { s: 'She is ___ the window.', v: 'open', ok: 'opening', bad: ['openning', 'open', 'opened'], alt: [['hoping', 'deseando'], ['happening', 'pasando'], ['going', 'yendo']], es: 'Está abriendo la ventana.', why: 'Se dice O-pen, con la fuerza al inicio, así que no se dobla: opening.' },
    { s: 'The driver is ___ the bus.', v: 'stop', ok: 'stopping', bad: ['stoping', 'stop', 'stoped'], alt: [['shopping', 'comprando'], ['stepping', 'pisando'], ['sleeping', 'durmiendo']], es: 'El chofer está parando el camión.', why: 'stop: consonante + vocal + consonante, se dobla la p: stopping.' },
    { s: 'He is ___ to music.', v: 'listen', ok: 'listening', bad: ['listenning', 'listen', 'listened'], alt: [['listing', 'enlistando'], ['licking', 'lamiendo'], ['lighting', 'encendiendo']], es: 'Está escuchando música.', why: 'Se dice LIS-ten, con la fuerza al inicio, así que no se dobla: listening.' },
    { s: 'We are ___ for the bus.', v: 'wait', ok: 'waiting', bad: ['waitting', 'wait', 'waited'], alt: [['wanting', 'queriendo'], ['writing', 'escribiendo'], ['wasting', 'desperdiciando']], es: 'Estamos esperando el camión.', why: 'wait tiene dos vocales antes de la t, así que no se dobla: waiting.' },
    { s: "They're ___ a movie.", v: 'watch', ok: 'watching', bad: ['waching', 'watch', 'watched'], alt: [['washing', 'lavando'], ['waking', 'despertando'], ['walking', 'caminando']], es: 'Están viendo una película.', why: 'watch: solo se agrega -ing, sin quitar nada: watching.' },
    { s: 'The dog is ___ by the door.', v: 'sit', ok: 'sitting', bad: ['siting', 'sit', 'sits'], alt: [['setting', 'poniendo'], ['fitting', 'quedando'], ['hitting', 'golpeando']], es: 'El perro está sentado junto a la puerta.', why: 'sit: consonante + vocal + consonante, se dobla la t: sitting.' },
    { s: 'He is ___ his bike to school.', v: 'ride', ok: 'riding', bad: ['rideing', 'ridding', 'rode'], alt: [['hiding', 'escondiendo'], ['writing', 'escribiendo'], ['reading', 'leyendo']], es: 'Se está yendo en bici a la escuela.', why: 'ride termina en e muda: se quita la e y queda riding, con una sola d.' },
    { s: 'We are ___ new sneakers.', v: 'buy', ok: 'buying', bad: ['buing', 'buy', 'bought'], alt: [['bowing', 'haciendo una reverencia'], ['being', 'siendo'], ['boiling', 'hirviendo']], es: 'Estamos comprando tenis nuevos.', why: 'buy termina en vocal + y: la y se queda: buying.' },
    { s: 'The children are ___.', v: 'dance', ok: 'dancing', bad: ['danceing', 'dance', 'danced'], alt: [['denting', 'abollando'], ['placing', 'colocando'], ['bringing', 'trayendo']], es: 'Los niños están bailando.', why: 'dance termina en e muda: se quita y queda dancing.' },
    { s: 'She is ___ her phone in class.', v: 'use', ok: 'using', bad: ['useing', 'use', 'used'], alt: [['amusing', 'divirtiendo'], ['musing', 'reflexionando'], ['sleeping', 'durmiendo']], es: 'Está usando su celular en clase.', why: 'use termina en e muda: se quita y queda using.' },
    { s: "I'm ___ a shower.", v: 'take', ok: 'taking', bad: ['takeing', 'take', 'took'], alt: [['talking', 'hablando'], ['baking', 'horneando'], ['waking', 'despertando']], es: 'Me estoy bañando.', why: 'take termina en e muda: se quita y queda taking.' },
    { s: 'Someone is ___ at the door.', v: 'knock', ok: 'knocking', bad: ['knoking', 'knockking', 'knock'], alt: [['knowing', 'sabiendo'], ['locking', 'cerrando con llave'], ['needing', 'necesitando']], es: 'Alguien está tocando la puerta.', why: 'knock termina en -ck: solo se agrega -ing: knocking.' },
    { s: 'My phone is ___. I need a charger.', v: 'die', ok: 'dying', bad: ['dieing', 'die', 'died'], alt: [['drying', 'secando'], ['tying', 'amarrando'], ['lying', 'mintiendo']], es: 'Mi celular se está quedando sin pila. Necesito un cargador.', why: 'die: la terminación ie cambia a y: dying.' },
    { s: 'We are ___ a picture.', v: 'draw', ok: 'drawing', bad: ['drawwing', 'draw', 'drew'], alt: [['drowning', 'ahogando'], ['driving', 'manejando'], ['drinking', 'tomando']], es: 'Estamos haciendo un dibujo.', why: 'Si termina en w nunca se dobla: drawing.' },
    { s: 'The movie is ___ now!', v: 'begin', ok: 'beginning', bad: ['begining', 'begin', 'began'], alt: [['begging', 'rogando'], ['bringing', 'trayendo'], ['being', 'siendo']], es: '¡Ya está empezando la película!', why: 'Se dice be-GIN, con la fuerza al final, así que se dobla la n: beginning.' },
    { s: 'The baby is ___.', v: 'sleep', ok: 'sleeping', bad: ['sleepping', 'sleep', 'slept'], alt: [['keeping', 'guardando'], ['seeking', 'buscando'], ['putting', 'poniendo']], es: 'El bebé está durmiendo.', why: 'sleep tiene dos vocales antes de la p, así que no se dobla: sleeping.' },
    { s: 'My dad is ___ around the block.', v: 'jog', ok: 'jogging', bad: ['joging', 'jog', 'jogged'], alt: [['jotting', 'apuntando'], ['joining', 'uniéndose'], ['judging', 'juzgando']], es: 'Mi papá está trotando alrededor de la cuadra.', why: 'jog: consonante + vocal + consonante, se dobla la g: jogging.' },
    { s: 'My uncle is ___ the car.', v: 'fix', ok: 'fixing', bad: ['fixxing', 'fix', 'fixed'], alt: [['mixing', 'mezclando'], ['faxing', 'mandando por fax'], ['fizzing', 'burbujeando']], es: 'Mi tío está arreglando el coche.', why: 'Si termina en x nunca se dobla: fixing.' },
    { s: 'I am ___ my cousins this weekend.', v: 'see', ok: 'seeing', bad: ['seing', 'see', 'saw'], alt: [['sewing', 'cosiendo'], ['saying', 'diciendo'], ['skiing', 'esquiando']], es: 'Voy a ver a mis primos este fin de semana.', why: 'see termina en ee: la e no se quita: seeing.' },
    { s: 'You are ___ very quiet today.', v: 'be', ok: 'being', bad: ['beeing', 'bing', 'be'], alt: [['bringing', 'trayendo'], ['buying', 'comprando'], ['boiling', 'hirviendo']], es: 'Estás muy callado hoy.', why: 'be: solo se agrega -ing, sin quitar la e: being.' },
    { s: 'Stay calm! Why is everyone ___?', v: 'panic', ok: 'panicking', bad: ['panicing', 'paniking', 'panic'], alt: [['picnicking', 'de día de campo'], ['picking', 'escogiendo'], ['parking', 'estacionándose']], es: '¡Calma! ¿Por qué todos están en pánico?', why: 'panic termina en c: se agrega una k antes de -ing: panicking.' },
    { s: 'Thanks for ___ to help me!', v: 'agree', ok: 'agreeing', bad: ['agreing', 'agree', 'agreed'], alt: [['arguing', 'discutiendo'], ['greeting', 'saludando'], ['aging', 'envejeciendo']], es: '¡Gracias por aceptar ayudarme!', why: 'agree termina en ee: la e no se quita: agreeing.' },
    { s: 'We are ___ in the mountains.', v: 'ski', ok: 'skiing', bad: ['sking', 'skieing', 'ski'], alt: [['saying', 'diciendo'], ['seeing', 'viendo'], ['sending', 'enviando']], es: 'Estamos esquiando en las montañas.', why: 'ski: solo se agrega -ing, aunque queden dos i juntas: skiing.' },
    { s: 'He is ___ his shoes.', v: 'tie', ok: 'tying', bad: ['tieing', 'tiing', 'tie'], alt: [['lying', 'mintiendo'], ['crying', 'llorando'], ['flying', 'volando']], es: 'Se está amarrando las agujetas.', why: 'tie: la terminación ie cambia a y: tying.' },
    { s: 'The kids are ___ on one foot.', v: 'hop', ok: 'hopping', bad: ['hoping', 'hopeing', 'hop'], alt: [['shopping', 'comprando'], ['chopping', 'picando'], ['hugging', 'abrazando']], es: 'Los niños están saltando en un pie.', why: 'hop: consonante + vocal + consonante, se dobla la p: hopping. (hoping viene de hope).' },
    { s: 'I am ___ my team wins today.', v: 'hope', ok: 'hoping', bad: ['hopping', 'hopeing', 'hope'], alt: [['helping', 'ayudando'], ['hosting', 'recibiendo'], ['holding', 'sosteniendo']], es: 'Espero que mi equipo gane hoy.', why: 'hope termina en e muda: se quita y queda hoping. (hopping viene de hop, saltar).' },
    { s: 'We are ___ my grandma on Sunday.', v: 'visit', ok: 'visiting', bad: ['visitting', 'visit', 'visited'], alt: [['waiting', 'esperando'], ['voting', 'votando'], ['sitting', 'sentando']], es: 'Vamos a visitar a mi abuela el domingo.', why: 'Se dice VIS-it, con la fuerza al inicio, así que no se dobla: visiting.' },
    { s: 'You are ___ your backpack!', v: 'forget', ok: 'forgetting', bad: ['forgeting', 'forget', 'forgot'], alt: [['forgiving', 'perdonando'], ['forging', 'falsificando'], ['fretting', 'preocupándote']], es: '¡Se te está olvidando tu mochila!', why: 'Se dice for-GET, con la fuerza al final, así que se dobla la t: forgetting.' },
    { s: 'What is ___ here?', v: 'happen', ok: 'happening', bad: ['happenning', 'happen', 'happened'], alt: [['having', 'teniendo'], ['hating', 'odiando'], ['handing', 'entregando']], es: '¿Qué está pasando aquí?', why: 'Se dice HAP-pen, con la fuerza al inicio, así que no se dobla: happening.' },
    { s: 'It is ___ dark outside.', v: 'get', ok: 'getting', bad: ['geting', 'get', 'got'], alt: [['letting', 'dejando'], ['putting', 'poniendo'], ['meeting', 'conociendo']], es: 'Ya está oscureciendo.', why: 'get: consonante + vocal + consonante, se dobla la t: getting.' },
    { s: 'My sister is ___ at the mall.', v: 'shop', ok: 'shopping', bad: ['shoping', 'shop', 'shopped'], alt: [['shipping', 'enviando'], ['shaping', 'dando forma'], ['chopping', 'picando']], es: 'Mi hermana está de compras en la plaza.', why: 'shop: consonante + vocal + consonante, se dobla la p: shopping.' },
    { s: 'Wait for me, I am ___!', v: 'come', ok: 'coming', bad: ['comming', 'comeing', 'come'], alt: [['becoming', 'volviéndome'], ['costing', 'costando'], ['claiming', 'reclamando']], es: '¡Espérame, ya voy!', why: 'come termina en e muda: se quita y queda coming, con una sola m.' },
    { s: 'I am ___ my best.', v: 'try', ok: 'trying', bad: ['triing', 'tring', 'tried'], alt: [['tying', 'amarrando'], ['crying', 'llorando'], ['frying', 'friendo']], es: 'Estoy dando lo mejor de mí.', why: 'try: la y del final se queda antes de -ing: trying.' },
    { s: 'We are ___ a trip to the beach.', v: 'plan', ok: 'planning', bad: ['planing', 'plan', 'planned'], alt: [['planting', 'sembrando'], ['placing', 'colocando'], ['playing', 'jugando']], es: 'Estamos planeando un viaje a la playa.', why: 'plan: consonante + vocal + consonante, se dobla la n: planning.' },
    { s: 'Our team is ___ the game!', v: 'win', ok: 'winning', bad: ['wining', 'win', 'won'], alt: [['whining', 'quejándose'], ['winding', 'dando cuerda'], ['waiting', 'esperando']], es: '¡Nuestro equipo va ganando el partido!', why: 'win: consonante + vocal + consonante, se dobla la n: winning.' },
    { s: 'Everyone in the photo is ___.', v: 'smile', ok: 'smiling', bad: ['smileing', 'smilling', 'smile'], alt: [['smelling', 'oliendo'], ['slicing', 'rebanando'], ['spilling', 'derramando']], es: 'Todos en la foto están sonriendo.', why: 'smile termina en e muda: se quita y queda smiling.' },
    { s: 'He is ___ a heavy box.', v: 'carry', ok: 'carrying', bad: ['carring', 'carriing', 'carry'], alt: [['marrying', 'casándose con'], ['caring', 'cuidando'], ['scaring', 'asustando']], es: 'Está cargando una caja pesada.', why: 'carry: la y del final se queda antes de -ing: carrying.' },
    { s: 'My brothers are ___ again.', v: 'argue', ok: 'arguing', bad: ['argueing', 'argue', 'argued'], alt: [['arranging', 'acomodando'], ['arresting', 'arrestando'], ['attaching', 'pegando']], es: 'Mis hermanos están discutiendo otra vez.', why: 'argue termina en e muda: se quita y queda arguing.' },
  ],

  // II. El -ing en acción: tiempos continuos y verbos que no llevan -ing.
  2: [
    { s: 'Shh! The baby ___.', ok: 'is sleeping', bad: ['sleeping', 'is sleep', 'are sleeping'], es: '¡Shh! El bebé está durmiendo.', why: 'Algo que pasa ahora: is + -ing. No se te olvide el is: the baby is sleeping.' },
    { s: 'Right now, my friends ___ video games.', ok: 'are playing', bad: ['playing', 'is playing', 'are play'], es: 'Ahorita mis amigos están jugando videojuegos.', why: 'my friends son varios, así que va are + -ing: are playing.' },
    { s: 'Look! The dog ___ the ball.', ok: 'is chasing', bad: ['chasing', 'is chase', 'are chasing'], es: '¡Mira! El perro está persiguiendo la pelota.', why: 'Algo que pasa ahora: is + -ing: the dog is chasing.' },
    { s: 'I ___ my homework at the moment.', ok: 'am doing', bad: ['doing', 'is doing', 'am do'], es: 'Estoy haciendo mi tarea en este momento.', why: 'Con I se usa am + -ing: I am doing.' },
    { s: 'Can you call later? I ___ dinner.', ok: 'am eating', bad: ['eating', 'is eating', 'am eat'], es: '¿Me llamas al rato? Estoy cenando.', why: 'Con I se usa am + -ing: I am eating.' },
    { s: 'We ___ for our pizza right now.', ok: 'are waiting', bad: ['waiting', 'is waiting', 'are wait'], es: 'Estamos esperando nuestra pizza ahorita.', why: 'Con we se usa are + -ing: we are waiting.' },
    { s: 'Are you ___ to me?', ok: 'listening', bad: ['listen', 'listens', 'listened'], es: '¿Me estás escuchando?', why: 'En la pregunta también va -ing: Are you listening?' },
    { s: 'I ___ attention. Can you repeat that?', ok: "wasn't paying", bad: ["didn't paying", "wasn't pay", "weren't paying"], es: 'No estaba poniendo atención. ¿Lo puedes repetir?', why: "Algo que no estaba pasando: wasn't + -ing. Con I va was, no were: I wasn't paying." },
    { s: 'I ___ when you called me.', ok: 'was sleeping', bad: ['sleeping', 'were sleeping', 'was sleep'], es: 'Estaba durmiendo cuando me llamaste.', why: 'Algo que estaba pasando: was + -ing. Con I va was: I was sleeping.' },
    { s: 'We ___ soccer when it started to rain.', ok: 'were playing', bad: ['was playing', 'playing', 'were play'], es: 'Estábamos jugando futbol cuando empezó a llover.', why: 'Algo que estaba pasando: were + -ing. Con we va were: we were playing.' },
    { s: 'What were you ___ at 8 last night?', ok: 'doing', bad: ['do', 'did', 'done'], es: '¿Qué estabas haciendo anoche a las 8?', why: 'Pasado continuo: were + -ing: What were you doing?' },
    { s: 'She was ___ a video when her mom came in.', ok: 'watching', bad: ['watch', 'watched', 'watches'], es: 'Estaba viendo un video cuando entró su mamá.', why: 'Algo que estaba pasando: was + -ing: she was watching.' },
    { s: 'They ___ in the pool when the lights went out.', ok: 'were swimming', bad: ['was swimming', 'swimming', 'were swim'], es: 'Estaban nadando en la alberca cuando se fue la luz.', why: 'Con they va were + -ing: they were swimming.' },
    { s: 'This time tomorrow, we ___ to Cancún.', ok: 'will be flying', bad: ['will flying', 'will be fly', 'will be flew'], es: 'Mañana a esta hora vamos a estar volando a Cancún.', why: 'Algo que estará pasando: will be + -ing: will be flying.' },
    { s: "Don't call at 9. I'll be ___ my exam.", ok: 'taking', bad: ['take', 'took', 'taken'], es: 'No me llames a las 9. Voy a estar haciendo mi examen.', why: "Algo que estará pasando: will be + -ing: I'll be taking." },
    { s: 'At noon tomorrow, they will be ___ lunch.', ok: 'having', bad: ['have', 'had', 'has'], es: 'Mañana a mediodía van a estar comiendo.', why: 'will be + -ing: will be having. Aquí have es «comer», una actividad.' },
    { s: 'Next Saturday at 3, I will be ___ in the final.', ok: 'playing', bad: ['play', 'plays', 'to play'], es: 'El próximo sábado a las 3 voy a estar jugando la final.', why: 'Algo que estará pasando: will be + -ing: I will be playing.' },
    { s: 'I ___ the answer!', ok: 'know', bad: ['am knowing', 'knowing', 'knows'], es: '¡Me sé la respuesta!', why: 'know no va con -ing: se dice I know, no I am knowing.' },
    { s: 'I ___ what this word means.', ok: "don't know", bad: ['am not knowing', 'not knowing', "don't knowing"], es: 'No sé qué significa esta palabra.', why: "know no va con -ing, ni en negativo: I don't know." },
    { s: 'She ___ a new phone for her birthday.', ok: 'wants', bad: ['is wanting', 'wanting', 'want'], es: 'Quiere un celular nuevo para su cumpleaños.', why: 'want no va con -ing: she wants, no she is wanting.' },
    { s: 'We ___ more chairs for the party.', ok: 'need', bad: ['are needing', 'needing', 'needs'], es: 'Necesitamos más sillas para la fiesta.', why: 'need no va con -ing: we need, no we are needing.' },
    { s: 'This backpack ___ to my brother.', ok: 'belongs', bad: ['is belonging', 'belonging', 'belong'], es: 'Esta mochila es de mi hermano.', why: 'belong (ser de alguien) no va con -ing: it belongs to, no it is belonging.' },
    { s: 'I ___ what you mean.', ok: 'understand', bad: ['am understanding', 'understanding', 'understands'], es: 'Entiendo lo que quieres decir.', why: 'understand no va con -ing: I understand, no I am understanding.' },
    { s: 'I ___ you. You are my best friend.', ok: 'believe', bad: ['am believing', 'believing', 'believes'], es: 'Te creo. Eres mi mejor amigo.', why: 'believe no va con -ing: I believe you, no I am believing.' },
    { s: 'My uncle ___ three cars.', ok: 'owns', bad: ['is owning', 'owning', 'own'], es: 'Mi tío tiene tres coches.', why: 'own (ser dueño) no va con -ing: he owns, no he is owning.' },
    { s: 'I ___ two sisters and a dog.', ok: 'have', bad: ['am having', 'having', 'has'], es: 'Tengo dos hermanas y un perro.', why: 'have como «tener» no va con -ing: I have two sisters.' },
    { s: 'Shh! We ___ dinner right now.', ok: 'are having', bad: ['having', 'are have', 'is having'], es: '¡Shh! Estamos cenando ahorita.', why: 'have como «cenar» es una actividad, así que sí va con -ing: we are having.' },
    { s: 'Are you ___ fun?', ok: 'having', bad: ['have', 'has', 'had'], es: '¿Te estás divirtiendo?', why: 'have fun es una actividad, así que sí va con -ing: Are you having fun?' },
    { s: 'Who ___ on the phone right now?', ok: 'is talking', bad: ['talking', 'are talking', 'is talk'], es: '¿Quién está hablando por teléfono ahorita?', why: 'Con who se usa is + -ing: Who is talking?' },
    { s: 'Please be quiet. The teacher ___.', ok: 'is speaking', bad: ['speaking', 'is speak', 'are speaking'], es: 'Guarden silencio, por favor; la maestra está hablando.', why: 'Algo que pasa ahora: is + -ing: the teacher is speaking.' },
    { s: 'It ___ a lot when we left the house.', ok: 'was raining', bad: ['raining', 'were raining', 'was rain'], es: 'Estaba lloviendo mucho cuando salimos de la casa.', why: 'Algo que estaba pasando: was + -ing: it was raining.' },
    { s: "Why are you ___? It isn't funny.", ok: 'laughing', bad: ['laugh', 'laughs', 'laughed'], es: '¿Por qué te estás riendo? No es chistoso.', why: 'Algo que pasa ahora: are + -ing: Why are you laughing?' },
    { s: 'My parents ___ dinner when I got home.', ok: 'were cooking', bad: ['was cooking', 'cooking', 'were cook'], es: 'Mis papás estaban cocinando cuando llegué a la casa.', why: 'my parents son varios: were + -ing: they were cooking.' },
    { s: 'Mom ___ for you. Hurry up!', ok: 'is waiting', bad: ['waiting', 'is wait', 'are waiting'], es: 'Mamá te está esperando. ¡Apúrate!', why: 'Algo que pasa ahora: is + -ing: Mom is waiting.' },
    { s: 'Was she ___ when you saw her?', ok: 'crying', bad: ['cry', 'cried', 'cries'], es: '¿Estaba llorando cuando la viste?', why: 'Pasado continuo en pregunta: Was she + -ing? Was she crying?' },
    { s: "The sun ___. Let's go to the beach!", ok: 'is shining', bad: ['shining', 'is shine', 'are shining'], es: 'Está haciendo sol. ¡Vamos a la playa!', why: 'Algo que pasa ahora: is + -ing: the sun is shining.' },
  ],

  // III. -ing como sustantivo: sujeto, después de is, letreros y nombres de cosas.
  // Nunca ofrecer «To + verbo» como distractor de sujeto o después de is: también sería correcto.
  3: [
    { s: '___ is good for your health.', ok: 'Swimming', bad: ['Swiming', 'Swim', 'Swam'], es: 'Nadar es bueno para la salud.', why: 'Si la acción es el sujeto, va con -ing (y con mm): Swimming is good.' },
    { s: '___ English is fun.', ok: 'Learning', bad: ['Learn', 'Learns', 'Learned'], es: 'Aprender inglés es divertido.', why: 'La acción es el sujeto, así que va con -ing: Learning English is fun.' },
    { s: '___ too much sugar is bad for you.', ok: 'Eating', bad: ['Eat', 'Eats', 'Ate'], es: 'Comer demasiada azúcar te hace daño.', why: 'La acción es el sujeto, así que va con -ing: Eating too much sugar...' },
    { s: '___ video games is my favorite thing.', ok: 'Playing', bad: ['Play', 'Plays', 'Played'], es: 'Jugar videojuegos es lo que más me gusta.', why: 'La acción es el sujeto, así que va con -ing: Playing video games is...' },
    { s: '___ on a test is not OK.', ok: 'Cheating', bad: ['Cheat', 'Cheats', 'Cheated'], es: 'Hacer trampa en un examen no está bien.', why: 'La acción es el sujeto, así que va con -ing: Cheating is not OK.' },
    { s: '___ is not allowed in the library.', ok: 'Shouting', bad: ['Shout', 'Shouts', 'Shouted'], es: 'No se permite gritar en la biblioteca.', why: 'La acción es el sujeto, así que va con -ing: Shouting is not allowed.' },
    { s: '___ a bike is easy once you learn.', ok: 'Riding', bad: ['Rideing', 'Ride', 'Rode'], es: 'Andar en bici es fácil una vez que aprendes.', why: 'La acción es el sujeto, así que va con -ing (sin la e): Riding a bike...' },
    { s: '___ up early is hard for me.', ok: 'Getting', bad: ['Geting', 'Get', 'Got'], es: 'Me cuesta trabajo levantarme temprano.', why: 'La acción es el sujeto, así que va con -ing (con tt): Getting up early...' },
    { s: '___ out with friends makes me happy.', ok: 'Hanging', bad: ['Hang', 'Hangs', 'Hung'], es: 'Salir con mis amigos me hace feliz.', why: 'La acción es el sujeto, así que va con -ing: Hanging out with friends...' },
    { s: 'Is ___ the guitar hard?', ok: 'learning', bad: ['learn', 'learns', 'learned'], es: '¿Es difícil aprender a tocar la guitarra?', why: 'También en preguntas: la acción es el sujeto y va con -ing: Is learning... hard?' },
    { s: '___ makes me tired.', ok: 'Running', bad: ['Runing', 'Run', 'Ran'], es: 'Correr me cansa.', why: 'La acción es el sujeto, así que va con -ing (con nn): Running makes me tired.' },
    { s: '___ in front of people makes me nervous.', ok: 'Speaking', bad: ['Speak', 'Speaks', 'Spoke'], es: 'Hablar frente a la gente me pone nervioso.', why: 'La acción es el sujeto, así que va con -ing: Speaking in front of people...' },
    { s: '___ is my favorite way to relax.', ok: 'Reading', bad: ['Read', 'Reads', 'Readed'], es: 'Leer es mi forma favorita de relajarme.', why: 'La acción es el sujeto, así que va con -ing: Reading is my favorite way...' },
    { s: '___ your teeth twice a day is important.', ok: 'Brushing', bad: ['Brush', 'Brushes', 'Brushed'], es: 'Lavarte los dientes dos veces al día es importante.', why: 'La acción es el sujeto, así que va con -ing: Brushing your teeth is...' },
    { s: '___ while walking is dangerous.', ok: 'Texting', bad: ['Text', 'Texts', 'Texted'], es: 'Mandar mensajes mientras caminas es peligroso.', why: 'La acción es el sujeto, así que va con -ing: Texting while walking is...' },
    { s: '___ new friends is not always easy.', ok: 'Making', bad: ['Makeing', 'Make', 'Made'], es: 'Hacer amigos nuevos no siempre es fácil.', why: 'La acción es el sujeto, así que va con -ing (sin la e): Making new friends...' },
    { s: '___ the dishes is my job at home.', ok: 'Washing', bad: ['Wash', 'Washes', 'Washed'], es: 'Lavar los trastes es mi tarea en la casa.', why: 'La acción es el sujeto, así que va con -ing: Washing the dishes is...' },
    { s: '___ a pet is a big responsibility.', ok: 'Having', bad: ['Haveing', 'Have', 'Had'], es: 'Tener una mascota es una gran responsabilidad.', why: 'La acción es el sujeto, así que va con -ing (sin la e): Having a pet is...' },
    { s: '___ to music helps me study.', ok: 'Listening', bad: ['Listenning', 'Listen', 'Listened'], es: 'Escuchar música me ayuda a estudiar.', why: 'La acción es el sujeto, así que va con -ing: Listening to music helps me.' },
    { s: 'Is ___ fast food every day healthy?', ok: 'eating', bad: ['eat', 'eats', 'ate'], es: '¿Es sano comer comida rápida todos los días?', why: 'También en preguntas: la acción es el sujeto y va con -ing: Is eating... healthy?' },
    { s: 'My favorite hobby is ___ comics.', ok: 'drawing', bad: ['draw', 'draws', 'drew'], es: 'Mi pasatiempo favorito es dibujar cómics.', why: 'Para decir cuál es tu pasatiempo, después de is va -ing: is drawing.' },
    { s: 'Her favorite sport is ___.', ok: 'skating', bad: ['skatting', 'skate', 'skates'], es: 'Su deporte favorito es patinar.', why: 'Para decir cuál es un deporte, después de is va -ing: is skating.' },
    { s: 'The best part of the trip was ___ the ocean.', ok: 'seeing', bad: ['seing', 'see', 'saw'], es: 'Lo mejor del viaje fue ver el mar.', why: 'Para decir qué fue lo mejor, después de was va -ing: was seeing.' },
    { s: 'My job every morning is ___ the dog.', ok: 'walking', bad: ['walk', 'walks', 'walked'], es: 'Mi tarea cada mañana es pasear al perro.', why: 'Para decir cuál es tu tarea, después de is va -ing: is walking the dog.' },
    { s: 'His talent is ___ people laugh.', ok: 'making', bad: ['make', 'makes', 'made'], es: 'Su talento es hacer reír a la gente.', why: 'Para decir cuál es su talento, después de is va -ing: is making.' },
    { s: 'No ___ in the pool area.', ok: 'running', bad: ['runing', 'run', 'to run'], es: 'Prohibido correr en el área de la alberca.', why: 'En letreros, No + -ing significa «prohibido»: No running.' },
    { s: 'No ___ inside the school.', ok: 'smoking', bad: ['smokeing', 'to smoke', 'smoked'], es: 'Prohibido fumar dentro de la escuela.', why: 'En letreros, No + -ing significa «prohibido»: No smoking.' },
    { s: 'Sign at the museum: No ___ photos.', ok: 'taking', bad: ['takeing', 'take', 'to take'], es: 'Letrero en el museo: prohibido tomar fotos.', why: 'En letreros, No + -ing significa «prohibido»: No taking photos.' },
    { s: 'No ___ on the grass, please.', ok: 'walking', bad: ['walk', 'to walk', 'walked'], es: 'No pisar el pasto, por favor.', why: 'En letreros, No + -ing significa «prohibido»: No walking on the grass.' },
    { s: 'No ___ or drinking in class.', ok: 'eating', bad: ['eat', 'to eat', 'ate'], es: 'Prohibido comer o beber en clase.', why: 'En letreros, No + -ing significa «prohibido»: No eating or drinking.' },
    { s: 'I need new ___ shoes for gym class.', ok: 'running', bad: ['run', 'runs', 'ran'], es: 'Necesito tenis nuevos para correr en Educación Física.', why: 'El -ing nombra para qué sirve algo: running shoes = tenis para correr.' },
    { s: 'Our school has a big ___ pool.', ok: 'swimming', bad: ['swim', 'swam', 'swimmer'], es: 'Nuestra escuela tiene una alberca grande.', why: 'El -ing nombra para qué sirve algo: swimming pool = alberca (para nadar).' },
    { s: 'Put your dirty clothes in the ___ machine.', ok: 'washing', bad: ['wash', 'washed', 'washes'], es: 'Pon tu ropa sucia en la lavadora.', why: 'El -ing nombra para qué sirve algo: washing machine = lavadora.' },
    { s: 'We watch TV in the ___ room.', ok: 'living', bad: ['liveing', 'live', 'lived'], es: 'Vemos la tele en la sala.', why: 'El -ing nombra para qué sirve un lugar: living room = sala.' },
    { s: "Don't forget your ___ bag for the camping trip.", ok: 'sleeping', bad: ['sleep', 'slept', 'sleeps'], es: 'No olvides tu bolsa de dormir para el campamento.', why: 'El -ing nombra para qué sirve algo: sleeping bag = bolsa de dormir.' },
  ],

  // IV. Después de preposiciones (y before/after/without/instead of/while, by, how about, feel like).
  4: [
    { s: "I'm good at ___.", ok: 'cooking', bad: ['to cook', 'cook', 'cooked'], es: 'Soy bueno para cocinar.', why: 'Después de una preposición (at) va -ing: good at cooking.' },
    { s: 'She is interested in ___ French.', ok: 'learning', bad: ['to learn', 'learn', 'learned'], es: 'Le interesa aprender francés.', why: 'Después de una preposición (in) va -ing: interested in learning.' },
    { s: 'Thank you for ___ me.', ok: 'helping', bad: ['to help', 'help', 'helped'], es: 'Gracias por ayudarme.', why: 'Después de una preposición (for) va -ing: thank you for helping.' },
    { s: 'Before ___ to bed, I brush my teeth.', ok: 'going', bad: ['to go', 'go', 'went'], es: 'Antes de irme a dormir, me lavo los dientes.', why: 'Después de before va -ing: before going.' },
    { s: 'My cousin is afraid of ___.', ok: 'flying', bad: ['to fly', 'fly', 'flew'], es: 'A mi primo le da miedo volar.', why: 'Después de una preposición (of) va -ing: afraid of flying.' },
    { s: 'How about ___ a movie tonight?', ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: '¿Qué tal si vemos una película hoy en la noche?', why: 'How about + -ing sirve para proponer algo: how about watching?' },
    { s: 'She left without ___ goodbye.', ok: 'saying', bad: ['to say', 'say', 'said'], es: 'Se fue sin despedirse.', why: 'Después de without va -ing: without saying.' },
    { s: "I'm tired of ___ to the same song.", ok: 'listening', bad: ['to listen', 'listen', 'listened'], es: 'Ya me cansé de escuchar la misma canción.', why: 'Después de una preposición (of) va -ing: tired of listening.' },
    { s: "I'm thinking about ___ a new game.", ok: 'buying', bad: ['to buy', 'buy', 'bought'], es: 'Estoy pensando en comprar un juego nuevo.', why: 'Después de una preposición (about) va -ing: thinking about buying.' },
    { s: 'We went out instead of ___ at home.', ok: 'staying', bad: ['to stay', 'stay', 'stayed'], es: 'Salimos en vez de quedarnos en casa.', why: 'Después de instead of va -ing: instead of staying.' },
    { s: 'What about ___ pizza?', ok: 'ordering', bad: ['to order', 'order', 'ordered'], es: '¿Y si pedimos pizza?', why: 'What about + -ing sirve para proponer algo: what about ordering?' },
    { s: 'He is good at ___ jokes.', ok: 'telling', bad: ['to tell', 'tell', 'told'], es: 'Es bueno para contar chistes.', why: 'Después de una preposición (at) va -ing: good at telling.' },
    { s: 'After ___ the news, she called me.', ok: 'hearing', bad: ['to hear', 'hear', 'heard'], es: 'Después de oír la noticia, me llamó.', why: 'Después de after va -ing: after hearing.' },
    { s: "I'm sorry for ___ late.", ok: 'being', bad: ['be', 'was', 'been'], es: 'Perdón por llegar tarde.', why: 'Después de una preposición (for) va -ing: sorry for being late.' },
    { s: 'I learned English by ___ movies with subtitles.', ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: 'Aprendí inglés viendo películas con subtítulos.', why: 'by + -ing explica cómo lo lograste: by watching.' },
    { s: 'He passed the test by ___ every day.', ok: 'studying', bad: ['studing', 'to study', 'study'], es: 'Pasó el examen estudiando todos los días.', why: 'by + -ing explica cómo lo logró: by studying (la y se queda).' },
    { s: 'Are you excited about ___ to the concert?', ok: 'going', bad: ['to go', 'go', 'went'], es: '¿Estás emocionado por ir al concierto?', why: 'Después de una preposición (about) va -ing: excited about going.' },
    { s: 'She is worried about ___ the bus.', ok: 'missing', bad: ['to miss', 'miss', 'missed'], es: 'Le preocupa perder el camión.', why: 'Después de una preposición (about) va -ing: worried about missing.' },
    { s: 'Wash your hands after ___ the bathroom.', ok: 'using', bad: ['useing', 'to use', 'use'], es: 'Lávate las manos después de ir al baño.', why: 'Después de after va -ing: after using (sin la e).' },
    { s: 'Thank you for ___ me to your party!', ok: 'inviting', bad: ['inviteing', 'to invite', 'invite'], es: '¡Gracias por invitarme a tu fiesta!', why: 'Después de una preposición (for) va -ing: thank you for inviting.' },
    { s: 'My sister is bad at ___ secrets.', ok: 'keeping', bad: ['to keep', 'keep', 'kept'], es: 'Mi hermana es mala para guardar secretos.', why: 'Después de una preposición (at) va -ing: bad at keeping.' },
    { s: "I'm proud of ___ the race.", ok: 'finishing', bad: ['to finish', 'finish', 'finished'], es: 'Estoy orgulloso de haber terminado la carrera.', why: 'Después de una preposición (of) va -ing: proud of finishing.' },
    { s: 'He is famous for ___ funny videos.', ok: 'making', bad: ['makeing', 'to make', 'make'], es: 'Es famoso por hacer videos chistosos.', why: 'Después de una preposición (for) va -ing: famous for making.' },
    { s: 'Instead of ___ on your phone, read a book.', ok: 'playing', bad: ['to play', 'play', 'played'], es: 'En vez de jugar en tu celular, lee un libro.', why: 'Después de instead of va -ing: instead of playing.' },
    { s: "Don't go out without ___ a jacket.", ok: 'wearing', bad: ['to wear', 'wear', 'wore'], es: 'No salgas sin ponerte una chamarra.', why: 'Después de without va -ing: without wearing.' },
    { s: 'Do you feel like ___ out tonight?', ok: 'going', bad: ['to go', 'go', 'went'], es: '¿Tienes ganas de salir hoy en la noche?', why: 'feel like (tener ganas de) + -ing: feel like going. Aquí like es preposición.' },
    { s: 'She is into ___ anime characters.', ok: 'drawing', bad: ['to draw', 'draw', 'drew'], es: 'Le encanta dibujar personajes de anime.', why: 'be into (encantarle algo): into es preposición, así que va -ing: into drawing.' },
    { s: 'Who is responsible for ___ the dog?', ok: 'feeding', bad: ['to feed', 'feed', 'fed'], es: '¿Quién se encarga de darle de comer al perro?', why: 'Después de una preposición (for) va -ing: responsible for feeding.' },
    { s: "I'm nervous about ___ in front of the class.", ok: 'speaking', bad: ['to speak', 'speak', 'spoke'], es: 'Me pone nervioso hablar frente al grupo.', why: 'Después de una preposición (about) va -ing: nervous about speaking.' },
    { s: 'Thanks for ___ me your notes.', ok: 'lending', bad: ['to lend', 'lend', 'lent'], es: 'Gracias por prestarme tus apuntes.', why: 'Después de una preposición (for) va -ing: thanks for lending.' },
    { s: 'How about ___ soccer after school?', ok: 'playing', bad: ['to play', 'play', 'played'], es: '¿Qué tal si jugamos futbol después de clases?', why: 'How about + -ing sirve para proponer algo: how about playing?' },
    { s: 'He fell asleep while ___ TV.', ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: 'Se quedó dormido mientras veía la tele.', why: 'Después de while (mientras) va -ing: while watching.' },
    { s: 'She succeeded in ___ the top score.', ok: 'getting', bad: ['geting', 'to get', 'get'], es: 'Logró sacar la puntuación más alta.', why: 'Después de una preposición (in) va -ing: succeeded in getting.' },
    { s: 'He apologized for ___ my controller.', ok: 'breaking', bad: ['to break', 'break', 'broke'], es: 'Se disculpó por romper mi control.', why: 'Después de una preposición (for) va -ing: apologized for breaking.' },
    { s: 'Read the question twice before ___.', ok: 'answering', bad: ['answerring', 'to answer', 'answer'], es: 'Lee la pregunta dos veces antes de contestar.', why: 'Después de before va -ing: before answering.' },
    { s: 'We won by ___ two goals in the last minute.', ok: 'scoring', bad: ['to score', 'score', 'scored'], es: 'Ganamos metiendo dos goles en el último minuto.', why: 'by + -ing explica cómo lo lograron: by scoring.' },
    { s: 'Is anyone interested in ___ the chess club?', ok: 'joining', bad: ['to join', 'join', 'joined'], es: '¿A alguien le interesa entrar al club de ajedrez?', why: 'Después de una preposición (in) va -ing: interested in joining.' },
  ],

  // V. Verbos que piden -ing, go + -ing y spend time + -ing.
  // Ojo: can't stand también acepta to, así que ahí no se ofrece to como distractor.
  5: [
    { s: 'I enjoy ___ in the sea.', ok: 'swimming', bad: ['swiming', 'to swim', 'swim'], es: 'Disfruto nadar en el mar.', why: 'Después de «enjoy» va -ing. En español dices «nadar», pero en inglés: enjoy swimming.' },
    { s: 'She avoids ___ junk food.', ok: 'eating', bad: ['to eat', 'eat', 'ate'], es: 'Evita comer comida chatarra.', why: 'Después de «avoid» (evitar) va -ing: avoids eating.' },
    { s: 'Have you finished ___ your homework?', ok: 'doing', bad: ['to do', 'do', 'did'], es: '¿Ya terminaste de hacer tu tarea?', why: 'Después de «finish» va -ing: finished doing.' },
    { s: 'Do you mind ___ the window?', ok: 'opening', bad: ['openning', 'to open', 'open'], es: '¿Te molesta abrir la ventana?', why: 'Después de «mind» (molestar) va -ing: do you mind opening?' },
    { s: 'He keeps ___ the same mistake.', ok: 'making', bad: ['to make', 'make', 'made'], es: 'Sigue cometiendo el mismo error.', why: '«keep» + -ing significa seguir haciendo algo: keeps making.' },
    { s: 'You should practice ___ English every day.', ok: 'speaking', bad: ['to speak', 'speak', 'spoke'], es: 'Deberías practicar hablar inglés todos los días.', why: 'Después de «practice» va -ing: practice speaking.' },
    { s: 'I miss ___ with my old friends.', ok: 'playing', bad: ['to play', 'play', 'played'], es: 'Extraño jugar con mis amigos de antes.', why: 'Después de «miss» (extrañar) va -ing: I miss playing.' },
    { s: 'My dad gave up ___ last year.', ok: 'smoking', bad: ['smokeing', 'to smoke', 'smoke'], es: 'Mi papá dejó de fumar el año pasado.', why: '«give up» (dejar algo) + -ing: gave up smoking.' },
    { s: 'Imagine ___ on the moon!', ok: 'living', bad: ['liveing', 'to live', 'live'], es: '¡Imagina vivir en la luna!', why: 'Después de «imagine» va -ing: imagine living.' },
    { s: 'I suggest ___ a taxi.', ok: 'taking', bad: ['takeing', 'to take', 'take'], es: 'Sugiero tomar un taxi.', why: 'Después de «suggest» va -ing, aunque en español digas «sugiero tomar»: suggest taking.' },
    { s: 'I quit ___ soda last month.', ok: 'drinking', bad: ['to drink', 'drink', 'drank'], es: 'Dejé de tomar refresco el mes pasado.', why: '«quit» (dejar de) + -ing: quit drinking.' },
    { s: 'He admitted ___ the window.', ok: 'breaking', bad: ['to break', 'break', 'broke'], es: 'Admitió haber roto la ventana.', why: 'Después de «admit» (admitir) va -ing: admitted breaking.' },
    { s: 'Try to avoid ___ late.', ok: 'arriving', bad: ['arriveing', 'to arrive', 'arrive'], es: 'Trata de no llegar tarde.', why: 'Después de «avoid» va -ing, aunque antes haya un to: avoid arriving.' },
    { s: 'Have you considered ___ a tutor?', ok: 'getting', bad: ['geting', 'to get', 'get'], es: '¿Has pensado en conseguir un maestro particular?', why: 'Después de «consider» va -ing: considered getting.' },
    { s: 'My brother denied ___ my cookies.', ok: 'taking', bad: ['to take', 'take', 'took'], es: 'Mi hermano negó haber agarrado mis galletas.', why: 'Después de «deny» (negar) va -ing: denied taking.' },
    { s: "Don't risk ___ your phone at the beach.", ok: 'losing', bad: ['loseing', 'to lose', 'lose'], es: 'No te arriesgues a perder tu celular en la playa.', why: 'Después de «risk» (arriesgarse a) va -ing: risk losing.' },
    { s: "I can't stand ___ in long lines.", ok: 'waiting', bad: ['waitting', 'wait', 'waited'], es: 'No soporto esperar en filas largas.', why: "«can't stand» (no soportar) + -ing: can't stand waiting." },
    { s: "She can't stand ___ to that song again.", ok: 'listening', bad: ['listenning', 'listen', 'listened'], es: 'Ya no soporta volver a escuchar esa canción.', why: "«can't stand» (no soportar) + -ing: can't stand listening." },
    { s: 'We went ___ at the mall on Saturday.', ok: 'shopping', bad: ['shoping', 'to shopping', 'shop'], es: 'Fuimos de compras a la plaza el sábado.', why: 'Para actividades se dice go + -ing, sin to: went shopping.' },
    { s: 'My uncle goes ___ every Sunday.', ok: 'fishing', bad: ['to fishing', 'fish', 'fished'], es: 'Mi tío va a pescar cada domingo.', why: 'Para actividades se dice go + -ing, sin to: goes fishing.' },
    { s: 'Last summer we went ___ in the forest.', ok: 'camping', bad: ['to camping', 'camp', 'camped'], es: 'El verano pasado fuimos de campamento al bosque.', why: 'Para actividades se dice go + -ing, sin to: went camping.' },
    { s: 'She goes ___ every winter.', ok: 'skiing', bad: ['sking', 'to skiing', 'ski'], es: 'Ella va a esquiar cada invierno.', why: 'Para deportes se dice go + -ing, sin to: goes skiing.' },
    { s: 'I spend hours ___ video games.', ok: 'playing', bad: ['to play', 'play', 'played'], es: 'Me paso horas jugando videojuegos.', why: 'spend + tiempo + -ing: spend hours playing.' },
    { s: 'She spent the weekend ___ for her exam.', ok: 'studying', bad: ['studing', 'to study', 'study'], es: 'Se pasó el fin de semana estudiando para su examen.', why: 'spend + tiempo + -ing: spent the weekend studying.' },
    { s: "Don't waste your time ___ silly videos.", ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: 'No pierdas el tiempo viendo videos tontos.', why: 'waste time (perder el tiempo) + -ing: waste your time watching.' },
    { s: 'We had fun ___ at the party.', ok: 'dancing', bad: ['danceing', 'to dance', 'dance'], es: 'Nos divertimos bailando en la fiesta.', why: 'have fun (divertirse) + -ing: had fun dancing.' },
    { s: "I'm busy ___ my room right now.", ok: 'cleaning', bad: ['to clean', 'clean', 'cleaned'], es: 'Estoy ocupado limpiando mi cuarto ahorita.', why: 'be busy (estar ocupado) + -ing: busy cleaning.' },
    { s: 'Would you mind ___ me with this box?', ok: 'helping', bad: ['to help', 'help', 'helped'], es: '¿Te molestaría ayudarme con esta caja?', why: 'Después de «mind» va -ing: would you mind helping?' },
    { s: "Keep ___! You're almost there.", ok: 'running', bad: ['runing', 'to run', 'run'], es: '¡Sigue corriendo! Ya casi llegas.', why: '«keep» + -ing significa seguir haciendo algo: keep running.' },
    { s: 'Did you finish ___ the book?', ok: 'reading', bad: ['to read', 'read', 'reads'], es: '¿Terminaste de leer el libro?', why: 'Después de «finish» va -ing: finish reading.' },
    { s: 'She enjoys ___ with her grandma.', ok: 'cooking', bad: ['to cook', 'cook', 'cooked'], es: 'Disfruta cocinar con su abuela.', why: 'Después de «enjoy» va -ing: enjoys cooking.' },
    { s: 'They suggested ___ a picnic.', ok: 'having', bad: ['to have', 'have', 'had'], es: 'Propusieron hacer un picnic.', why: 'Después de «suggest» va -ing: suggested having.' },
    { s: "I don't mind ___ on the floor.", ok: 'sleeping', bad: ['to sleep', 'sleep', 'slept'], es: 'No me molesta dormir en el piso.', why: "Después de «mind» va -ing: I don't mind sleeping." },
    { s: 'Imagine ___ a million followers!', ok: 'having', bad: ['haveing', 'to have', 'have'], es: '¡Imagina tener un millón de seguidores!', why: 'Después de «imagine» va -ing: imagine having.' },
    { s: 'Avoid ___ your phone before bed.', ok: 'using', bad: ['to use', 'use', 'used'], es: 'Evita usar el celular antes de dormir.', why: 'Después de «avoid» (evitar) va -ing: avoid using.' },
    { s: 'I keep ___ my password.', ok: 'forgetting', bad: ['forgeting', 'to forget', 'forget'], es: 'Se me olvida mi contraseña a cada rato.', why: '«keep» + -ing es hacer algo una y otra vez: keep forgetting.' },
    { s: 'Would you consider ___ our team?', ok: 'joining', bad: ['to join', 'join', 'joined'], es: '¿Te animarías a entrar a nuestro equipo?', why: 'Después de «consider» va -ing: consider joining.' },
    { s: 'The thief denied ___ the money.', ok: 'stealing', bad: ['to steal', 'steal', 'stole'], es: 'El ladrón negó haber robado el dinero.', why: 'Después de «deny» (negar) va -ing: denied stealing.' },
  ],

  // VI. ¿-ing o to? (sin like/love/hate/start/begin/continue: ahí se valen los dos)
  6: [
    { s: 'I want ___ a new phone.', ok: 'to buy', bad: ['buying', 'buy', 'bought'], es: 'Quiero comprar un celular nuevo.', why: 'Después de «want» va to + verbo: I want to buy.' },
    { s: 'Do you want ___ with us?', ok: 'to come', bad: ['coming', 'come', 'came'], es: '¿Quieres venir con nosotros?', why: 'Después de «want» va to + verbo: want to come.' },
    { s: 'We need ___ more water.', ok: 'to drink', bad: ['drinking', 'drink', 'drank'], es: 'Necesitamos tomar más agua.', why: 'Después de «need» va to + verbo: we need to drink.' },
    { s: 'They decided ___ home early.', ok: 'to go', bad: ['going', 'go', 'went'], es: 'Decidieron irse temprano a casa.', why: 'Después de «decide» va to + verbo: decided to go.' },
    { s: 'We decided ___ pizza instead of tacos.', ok: 'to order', bad: ['ordering', 'order', 'ordered'], es: 'Decidimos pedir pizza en vez de tacos.', why: 'Después de «decide» va to + verbo: decided to order.' },
    { s: 'I hope ___ you soon.', ok: 'to see', bad: ['seeing', 'see', 'saw'], es: 'Espero verte pronto.', why: 'Después de «hope» va to + verbo: I hope to see you.' },
    { s: "We're planning ___ Cancún.", ok: 'to visit', bad: ['visiting', 'visit', 'visited'], es: 'Planeamos visitar Cancún.', why: 'Después de «plan» va to + verbo: planning to visit.' },
    { s: 'He promised ___ me later.', ok: 'to call', bad: ['calling', 'call', 'called'], es: 'Prometió llamarme más tarde.', why: 'Después de «promise» va to + verbo: promised to call.' },
    { s: 'She refused ___ sorry.', ok: 'to say', bad: ['saying', 'say', 'said'], es: 'Se negó a pedir perdón.', why: 'Después de «refuse» (negarse a) va to + verbo: refused to say.' },
    { s: 'They agreed ___ us with the project.', ok: 'to help', bad: ['helping', 'help', 'helped'], es: 'Aceptaron ayudarnos con el proyecto.', why: 'Después de «agree» va to + verbo: agreed to help.' },
    { s: 'She is learning ___ the guitar.', ok: 'to play', bad: ['playing', 'play', 'played'], es: 'Está aprendiendo a tocar la guitarra.', why: 'Después de «learn» va to + verbo: learning to play.' },
    { s: 'My little brother learned ___ a bike.', ok: 'to ride', bad: ['riding', 'ride', 'rode'], es: 'Mi hermanito aprendió a andar en bici.', why: 'Después de «learn» va to + verbo: learned to ride.' },
    { s: 'Would you like ___ something?', ok: 'to eat', bad: ['eating', 'eat', 'ate'], es: '¿Quieres comer algo?', why: '«would like» (quisiera) va con to + verbo: would you like to eat?' },
    { s: 'She pretended ___ asleep.', ok: 'to be', bad: ['being', 'be', 'was'], es: 'Fingió estar dormida.', why: 'Después de «pretend» (fingir) va to + verbo: pretended to be.' },
    { s: 'We expect ___ at eight.', ok: 'to arrive', bad: ['arriving', 'arrive', 'arrived'], es: 'Esperamos llegar a las ocho.', why: 'Después de «expect» va to + verbo: we expect to arrive.' },
    { s: 'They managed ___ the last train.', ok: 'to catch', bad: ['catching', 'catch', 'caught'], es: 'Lograron alcanzar el último tren.', why: 'Después de «manage» (lograr) va to + verbo: managed to catch.' },
    { s: 'She offered ___ me a ride.', ok: 'to give', bad: ['giving', 'give', 'gave'], es: 'Se ofreció a darme un aventón.', why: 'Después de «offer» va to + verbo: offered to give.' },
    { s: "I can't wait ___ the new season.", ok: 'to watch', bad: ['watching', 'watch', 'watched'], es: 'Me muero por ver la nueva temporada.', why: "«can't wait» (morirse por) va con to + verbo: can't wait to watch." },
    { s: 'I chose ___ French this year.', ok: 'to study', bad: ['studying', 'study', 'studied'], es: 'Este año elegí estudiar francés.', why: 'Después de «choose» (elegir) va to + verbo: chose to study.' },
    { s: 'My mom wants me ___ my room.', ok: 'to clean', bad: ['cleaning', 'clean', 'cleaned'], es: 'Mi mamá quiere que limpie mi cuarto.', why: 'want + persona + to + verbo: wants me to clean.' },
    { s: 'The coach told us ___ on time.', ok: 'to be', bad: ['being', 'be', 'are'], es: 'El entrenador nos dijo que llegáramos a tiempo.', why: 'tell + persona + to + verbo: told us to be.' },
    { s: 'She asked me ___ her with math.', ok: 'to help', bad: ['helping', 'help', 'helped'], es: 'Me pidió que la ayudara con matemáticas.', why: 'ask + persona + to + verbo: asked me to help.' },
    { s: 'My dad enjoys ___ old movies.', ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: 'Mi papá disfruta ver películas viejas.', why: 'Después de «enjoy» va -ing: enjoys watching.' },
    { s: 'I really enjoy ___ with my friends online.', ok: 'chatting', bad: ['to chat', 'chat', 'chatted'], es: 'Me encanta chatear con mis amigos en línea.', why: 'Después de «enjoy» va -ing: enjoy chatting.' },
    { s: 'Did you finish ___ your essay?', ok: 'writing', bad: ['to write', 'write', 'wrote'], es: '¿Terminaste de escribir tu ensayo?', why: 'Después de «finish» va -ing: finish writing.' },
    { s: 'We avoided ___ through the park at night.', ok: 'walking', bad: ['to walk', 'walk', 'walked'], es: 'Evitamos caminar por el parque en la noche.', why: 'Después de «avoid» va -ing: avoided walking.' },
    { s: 'Do you mind ___ a little longer?', ok: 'waiting', bad: ['to wait', 'wait', 'waited'], es: '¿Te molesta esperar un poco más?', why: 'Después de «mind» va -ing: do you mind waiting?' },
    { s: 'Do you mind ___ the music down?', ok: 'turning', bad: ['to turn', 'turn', 'turned'], es: '¿Te molesta bajarle a la música?', why: 'Después de «mind» va -ing: do you mind turning?' },
    { s: 'He keeps ___ me the same question.', ok: 'asking', bad: ['to ask', 'ask', 'asked'], es: 'Me sigue haciendo la misma pregunta.', why: '«keep» + -ing significa seguir haciendo algo: keeps asking.' },
    { s: 'I miss ___ my grandparents every weekend.', ok: 'seeing', bad: ['to see', 'see', 'saw'], es: 'Extraño ver a mis abuelos cada fin de semana.', why: 'Después de «miss» (extrañar) va -ing: I miss seeing.' },
    { s: 'They suggested ___ the museum.', ok: 'visiting', bad: ['to visit', 'visit', 'visited'], es: 'Sugirieron visitar el museo.', why: 'Después de «suggest» va -ing: suggested visiting.' },
    { s: 'She practices ___ before every concert.', ok: 'singing', bad: ['to sing', 'sing', 'sang'], es: 'Practica cantar antes de cada concierto.', why: 'Después de «practice» va -ing: practices singing.' },
    { s: 'He quit ___ in the band last year.', ok: 'playing', bad: ['to play', 'play', 'played'], es: 'Dejó de tocar en la banda el año pasado.', why: '«quit» (dejar de) + -ing: quit playing.' },
    { s: 'Imagine ___ your favorite singer!', ok: 'meeting', bad: ['to meet', 'meet', 'met'], es: '¡Imagina conocer a tu cantante favorito!', why: 'Después de «imagine» va -ing: imagine meeting.' },
    { s: 'She denied ___ the answers.', ok: 'copying', bad: ['to copy', 'copy', 'copied'], es: 'Negó haber copiado las respuestas.', why: 'Después de «deny» (negar) va -ing: denied copying.' },
    { s: 'Have you considered ___ the school band?', ok: 'joining', bad: ['to join', 'join', 'joined'], es: '¿Has pensado en entrar a la banda de la escuela?', why: 'Después de «consider» va -ing: considered joining.' },
    { s: "Save now. Don't risk ___ your progress.", ok: 'losing', bad: ['to lose', 'lose', 'lost'], es: 'Guarda ya. No te arriesgues a perder tu avance.', why: 'Después de «risk» (arriesgarse a) va -ing: risk losing.' },
  ],

  // VII. Las trampas: el contexto decide entre -ing y to; to como preposición; frases fijas.
  7: [
    { s: "Stop ___! I'm trying to sleep.", ok: 'talking', bad: ['to talk', 'talk', 'talked'], es: '¡Deja de hablar! Estoy tratando de dormir.', why: '«stop» + -ing = dejar de hacer algo: stop talking.' },
    { s: 'Grandpa stopped ___ years ago. Now he feels great.', ok: 'smoking', bad: ['to smoke', 'smoke', 'smoked'], es: 'Mi abuelo dejó de fumar hace años. Ahora se siente súper bien.', why: '«stop» + -ing = dejar de hacer algo: stopped smoking.' },
    { s: 'I saw a friend, so I stopped ___ hello.', ok: 'to say', bad: ['saying', 'say', 'said'], es: 'Vi a un amigo, así que me detuve a saludarlo.', why: '«stop» + to = detenerte para hacer otra cosa: stopped to say hello.' },
    { s: 'We were hungry, so we stopped ___ some tacos.', ok: 'to get', bad: ['getting', 'get', 'got'], es: 'Teníamos hambre, así que nos paramos a comprar unos tacos.', why: '«stop» + to = pararte para hacer otra cosa: stopped to get tacos.' },
    { s: 'Remember ___ the lights before you leave.', ok: 'to turn off', bad: ['turning off', 'turn off', 'turned off'], es: 'Acuérdate de apagar las luces antes de salir.', why: '«remember» + to = acordarte de algo que todavía tienes que hacer: remember to turn off.' },
    { s: 'Please remember ___ your homework tomorrow.', ok: 'to bring', bad: ['bringing', 'bring', 'brought'], es: 'Por favor, acuérdate de traer tu tarea mañana.', why: '«remember» + to = acordarte de algo que todavía tienes que hacer: remember to bring.' },
    { s: 'Remember ___ Grandma a happy birthday.', ok: 'to wish', bad: ['wishing', 'wish', 'wished'], es: 'Acuérdate de felicitar a tu abuela por su cumpleaños.', why: '«remember» + to = acordarte de algo que todavía tienes que hacer: remember to wish.' },
    { s: 'I remember ___ him at a party last year.', ok: 'meeting', bad: ['to meet', 'meet', 'met'], es: 'Me acuerdo de haberlo conocido en una fiesta el año pasado.', why: '«remember» + -ing = recordar algo que ya pasó: I remember meeting him.' },
    { s: 'Do you remember ___ to the beach when we were kids?', ok: 'going', bad: ['to go', 'go', 'went'], es: '¿Te acuerdas de cuando íbamos a la playa de niños?', why: '«remember» + -ing = recordar algo que ya pasó: remember going.' },
    { s: "I don't remember ___ the door open last night.", ok: 'leaving', bad: ['to leave', 'leave', 'left'], es: 'No me acuerdo de haber dejado la puerta abierta anoche.', why: '«remember» + -ing = recordar algo que ya pasó: remember leaving.' },
    { s: "Don't forget ___ the door.", ok: 'to lock', bad: ['locking', 'lock', 'locked'], es: 'No olvides cerrar la puerta con llave.', why: "«forget» + to = olvidar hacer algo: don't forget to lock." },
    { s: 'My phone died because I forgot ___ it.', ok: 'to charge', bad: ['charging', 'charge', 'charged'], es: 'Mi celular se apagó porque se me olvidó cargarlo.', why: '«forget» + to = no hiciste algo que tenías que hacer: forgot to charge.' },
    { s: "I'll never forget ___ to my first concert.", ok: 'going', bad: ['to go', 'go', 'went'], es: 'Nunca voy a olvidar cuando fui a mi primer concierto.', why: '«never forget» + -ing = no olvidar algo que ya viviste: never forget going.' },
    { s: "Please be quiet. I'm trying ___.", ok: 'to concentrate', bad: ['concentrating', 'concentrate', 'concentrated'], es: 'Guarda silencio, por favor. Estoy tratando de concentrarme.', why: '«try» + to = esforzarte por hacer algo: trying to concentrate.' },
    { s: "I'm trying ___ my grades this year.", ok: 'to improve', bad: ['improving', 'improve', 'improved'], es: 'Estoy tratando de subir mis calificaciones este año.', why: '«try» + to = esforzarte por lograr algo: trying to improve.' },
    { s: 'I regret ___ so much candy last night.', ok: 'eating', bad: ['to eat', 'eat', 'ate'], es: 'Me arrepiento de haber comido tantos dulces anoche.', why: '«regret» + -ing = arrepentirte de algo que ya hiciste: regret eating.' },
    { s: 'He regrets ___ rude to his sister.', ok: 'being', bad: ['to be', 'be', 'was'], es: 'Se arrepiente de haber sido grosero con su hermana.', why: '«regret» + -ing = arrepentirte de algo que ya hiciste: regrets being rude.' },
    { s: 'We regret ___ you that the flight is delayed.', ok: 'to inform', bad: ['informing', 'inform', 'informed'], es: 'Lamentamos informarle que el vuelo viene retrasado.', why: '«regret» + to = lamentar dar una mala noticia: we regret to inform you.' },
    { s: "I'm looking forward to ___ you.", ok: 'seeing', bad: ['see', 'saw', 'seen'], es: 'Tengo muchas ganas de verte.', why: 'Trampa: en look forward to, el to es preposición, así que va -ing: looking forward to seeing.' },
    { s: 'He is looking forward to ___ on vacation.', ok: 'going', bad: ['go', 'went', 'gone'], es: 'Tiene muchas ganas de irse de vacaciones.', why: 'look forward to + -ing, no + verbo base: looking forward to going.' },
    { s: 'We look forward to ___ from you.', ok: 'hearing', bad: ['hear', 'heard', 'hears'], es: 'Esperamos tener noticias tuyas pronto.', why: 'look forward to + -ing: el to es preposición: look forward to hearing.' },
    { s: "I'm used to ___ up early.", ok: 'getting', bad: ['get', 'got', 'gets'], es: 'Estoy acostumbrado a levantarme temprano.', why: "be used to (estar acostumbrado) + -ing: I'm used to getting up." },
    { s: "I'm not used to ___ English all day.", ok: 'speaking', bad: ['speak', 'spoke', 'spoken'], es: 'No estoy acostumbrado a hablar inglés todo el día.', why: 'be used to + -ing, aunque haya un to antes: not used to speaking.' },
    { s: 'She is used to ___ in a big city.', ok: 'living', bad: ['live', 'lived', 'lives'], es: 'Está acostumbrada a vivir en una ciudad grande.', why: 'be used to (estar acostumbrado) + -ing: is used to living.' },
    { s: "You'll get used to ___ a uniform.", ok: 'wearing', bad: ['wear', 'wore', 'worn'], es: 'Te vas a acostumbrar a usar uniforme.', why: 'get used to (acostumbrarse) + -ing: get used to wearing.' },
    { s: 'I used ___ in Monterrey, but now I live here.', ok: 'to live', bad: ['living', 'live', 'lived'], es: 'Antes vivía en Monterrey, pero ahora vivo aquí.', why: 'used to + verbo base = algo que antes hacías: I used to live.' },
    { s: "She used ___ a lot, but now she doesn't.", ok: 'to dance', bad: ['dancing', 'dance', 'danced'], es: 'Antes bailaba mucho, pero ya no.', why: 'used to + verbo base = algo que antes hacías: she used to dance.' },
    { s: 'When I was little, I used to ___ cartoons all day.', ok: 'watch', bad: ['watching', 'watched', 'watches'], es: 'Cuando era chico, veía caricaturas todo el día.', why: 'used to + verbo base (sin -ing) = algo que antes hacías: used to watch.' },
    { s: 'My dad used to ___ in a band.', ok: 'play', bad: ['playing', 'played', 'plays'], es: 'Mi papá tocaba en una banda.', why: 'used to + verbo base = algo que antes hacía: used to play.' },
    { s: "We didn't use to ___ homework on weekends.", ok: 'have', bad: ['having', 'had', 'has'], es: 'Antes no nos dejaban tarea los fines de semana.', why: "didn't use to + verbo base = algo que antes no pasaba: didn't use to have." },
    { s: 'This movie is worth ___.', ok: 'watching', bad: ['to watch', 'watch', 'watched'], es: 'Vale la pena ver esta película.', why: 'be worth (valer la pena) + -ing: worth watching.' },
    { s: "It's worth ___ early to get good seats.", ok: 'arriving', bad: ['to arrive', 'arrive', 'arrived'], es: 'Vale la pena llegar temprano para agarrar buenos lugares.', why: "it's worth (vale la pena) + -ing: worth arriving." },
    { s: "I couldn't help ___ at his joke.", ok: 'laughing', bad: ['to laugh', 'laugh', 'laughed'], es: 'No pude evitar reírme de su chiste.', why: "can't help (no poder evitar) + -ing: couldn't help laughing." },
    { s: "She can't help ___ when she sees puppies.", ok: 'smiling', bad: ['to smile', 'smile', 'smiled'], es: 'No puede evitar sonreír cuando ve cachorritos.', why: "can't help (no poder evitar) + -ing: can't help smiling." },
    { s: "There's no point in ___ about it.", ok: 'worrying', bad: ['to worry', 'worry', 'worried'], es: 'No tiene caso preocuparse por eso.', why: "there's no point in (no tiene caso) + -ing: no point in worrying." },
    { s: "There's no point in ___ now. The game is over.", ok: 'arguing', bad: ['to argue', 'argue', 'argued'], es: 'No tiene caso discutir ahora. El partido ya terminó.', why: "there's no point in (no tiene caso) + -ing: no point in arguing." },
    { s: 'She objects to ___ homework on Sundays.', ok: 'doing', bad: ['do', 'did', 'does'], es: 'Está en contra de hacer tarea los domingos.', why: 'En object to (estar en contra de), el to es preposición, así que va -ing: objects to doing.' },
    { s: 'When it comes to ___ puzzles, she is a genius.', ok: 'solving', bad: ['solve', 'solved', 'solves'], es: 'Cuando se trata de resolver acertijos, es un genio.', why: 'En when it comes to, el to es preposición, así que va -ing: when it comes to solving.' },
    { s: 'My brother is addicted to ___ video games.', ok: 'playing', bad: ['play', 'played', 'plays'], es: 'Mi hermano es adicto a jugar videojuegos.', why: 'En addicted to, el to es preposición, así que va -ing: addicted to playing.' },
  ],
};

export const DIRS = ['up', 'right', 'down', 'left'];

// Generador pseudoaleatorio con semilla (para pruebas reproducibles).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Las 4 opciones de una pregunta. Con context (Difícil y Extremo) y si la pregunta trae alt:
// sin pista del verbo, y las opciones son la correcta, su error de ortografía más típico y dos
// gerundios parecidos que no tienen sentido ahí.
export function optionsFor(q, { context = false } = {}, rng = Math.random) {
  if (!context || !q.alt?.length) return { texts: [q.ok, ...q.bad], ctx: false };
  const alts = shuffle(q.alt, rng).slice(0, 2).map(([en]) => en);
  return { texts: [q.ok, q.bad[0], ...alts], ctx: true };
}

// Reparte las 4 opciones en las 4 direcciones al azar.
export function prepareQuestion(q, rng = Math.random, mode = {}) {
  const { texts, ctx } = optionsFor(q, mode, rng);
  const shuffled = shuffle(texts, rng);
  const options = {};
  DIRS.forEach((d, i) => { options[d] = shuffled[i]; });
  const correctDir = DIRS.find((d) => options[d] === q.ok);
  // sin pista: el verbo se guarda en base, pero ya no se muestra
  return ctx ? { ...q, v: null, base: q.v, ctx, options, correctDir } : { ...q, options, correctDir };
}

// La explicación según lo que elegiste: si fue uno de los gerundios parecidos, qué significa
// y qué decía la oración; si no, la regla de siempre.
export function whyFor(q, picked) {
  const alt = picked && q.alt?.find(([en]) => en === picked);
  if (alt) return `Significa «${alt[1]}» y aquí no tiene sentido. La oración dice: ${q.es} Por eso va ${q.ok}.`;
  return q.why;
}

// Una ronda de n preguntas. Si la canción pide más de las que tiene el tema, da otra vuelta
// (revuelta de nuevo, y sin repetir la misma pregunta seguida): repetir también es practicar.
export function pickRound(bank, n, rng = Math.random, mode = {}) {
  const raw = [];
  while (raw.length < n && bank.length) {
    const pass = shuffle(bank, rng);
    if (raw.length && pass.length > 1 && pass[0] === raw[raw.length - 1]) pass.push(pass.shift());
    raw.push(...pass.slice(0, n - raw.length));
  }
  return raw.map((q) => prepareQuestion(q, rng, mode));
}
