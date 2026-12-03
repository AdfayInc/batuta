# Guion de voces

Graba cada frase y guárdala en esta carpeta (`voces/`) con el nombre de archivo de la tabla, por ejemplo `regano-problema.mp3`.
Sirve mp3, ogg, wav o m4a. El juego la usa sola en cuanto existe el archivo; si falta, usa la voz sintética del navegador.

Casi todas las frases se dicen en inglés (el subtítulo en español sale en pantalla); las marcadas "en español" se dicen en español y su subtítulo sale en inglés. Muchas tienen -ing a propósito.
Donde dice "-ing", se lee letra por letra: "ai, en, yi".

## Con ElevenLabs

- A mano: en Text to Speech pega la frase en inglés, elige una voz, descarga el mp3 y renómbralo como dice la tabla.
- Todas de un jalón: `node tools/voces-elevenlabs.mjs` (lee tu clave de la variable ELEVENLABS_API_KEY; las instrucciones están al principio de ese archivo). También genera los ejemplos de los temas que lee el maestro.
- Para que suene más actuado, usa la columna "Cómo" como guía (o en ElevenLabs v3, etiquetas como [angry] o [sighs] al principio).

## El músico enojón

Sale cuando pierdes fallando casi todo: arma una escalerita, se sube y te regaña. Voz de músico harto, cómica, exagerada.

| Archivo | Lo que dice | Subtítulo | Cómo |
|---|---|---|---|
| `regano-hey.mp3` | Hey! Hey, you! Up here! | ¡Oye! ¡Oye, tú! ¡Acá arriba! | Gritando para llamar la atención. |
| `regano-alto.mp3` | Okay, everybody, stop playing. Stop! | A ver, todos, dejen de tocar. ¡Alto! | Mandón, harto. |
| `regano-problema.mp3` | What is your problem, bro? | ¿Cuál es tu problema, bro? | Incrédulo, como regañando a un amigo. |
| `regano-cerebro.mp3` | Are you even using your brain? | ¿Siquiera estás usando tu cerebro? | Exasperado, despacio. |
| `regano-mil.mp3` | I've explained it a thousand and one times! | ¡Te lo he explicado mil y una veces! | Desesperado, subiendo el volumen. |
| `regano-adivinar.mp3` | Stop guessing and start thinking! | ¡Deja de adivinar y empieza a pensar! | Firme, marcando cada palabra. |
| `regano-cansado.mp3` | I'm tired of hearing wrong answers. | Estoy cansado de oír respuestas equivocadas. | Cansado, suspirando. |
| `regano-disfrutas.mp3` | Do you enjoy making us suffer? | ¿Disfrutas hacernos sufrir? | Dramático, ofendido. |
| `regano-facil.mp3` | It's easy! Verb plus -ing. Running. Swimming. Studying! | ¡Es fácil! Verbo más -ing. Running. Swimming. Studying! | Como maestro impaciente, contando con los dedos. |
| `regano-repasa.mp3` | Go review the lesson. Right now. | Ve a repasar el tema. Ahorita. | Seco, señalando. |
| `regano-basta.mp3` | Enough! I'm going home. | ¡Ya basta! Me voy a mi casa. | Explota y se rinde. |
| `regano-otra.mp3` | Okay. Deep breath. Keep practicing, and try again. | Bueno. Respira. Sigue practicando e inténtalo otra vez. | Se calma, casi cariñoso. |
| `regano-es-oye.mp3` | ¡Oye, oye! ¡Tú! ¡Sí, tú! ¡Acá arriba! (en español) | Hey, hey! You! Yes, you! Up here! | Gritando para llamar la atención. |
| `regano-es-bro.mp3` | ¿Qué onda contigo, bro? ¿Qué te pasa? (en español) | What's up with you, bro? What's wrong with you? | Incrédulo, como regañando a un compa. |
| `regano-es-mil.mp3` | ¡Ya te expliqué mil y una veces cómo funcionan los gerundios! (en español) | I've explained how gerunds work a thousand and one times! | Desesperado, subiendo el volumen. |
| `regano-es-cerebro.mp3` | ¿Estás usando el cerebro, o nomás le estás atinando? (en español) | Are you using your brain, or just guessing? | Exasperado, despacio. |
| `regano-es-facil.mp3` | ¡Está bien fácil! Al verbo le pones -ing: running, swimming, studying. (en español) | It's really easy! Add -ing to the verb: running, swimming, studying. | Maestro impaciente, contando con los dedos. |
| `regano-es-orquesta.mp3` | ¡Mira nada más! ¡Ya hiciste llorar al violinista! (en español) | Look at that! You made the violinist cry! | Dramático, señalando. |
| `regano-es-basta.mp3` | ¡Ya basta! ¡Me voy a mi casa! (en español) | Enough! I'm going home! | Explota y se rinde. |
| `regano-es-otra.mp3` | Bueno, ya. Respira hondo, repasa el tema y lo vuelves a intentar. (en español) | Okay, fine. Take a deep breath, review the lesson, and try again. | Se calma, casi cariñoso. |

## La banda

Gritos cortos mientras tocas: cuando avientan un instrumento contra la pantalla, o cuando vas muy bien. Voces variadas, cortas.

| Archivo | Lo que dice | Subtítulo | Cómo |
|---|---|---|---|
| `banda-enserio.mp3` | Seriously?! | ¿En serio? | Indignado. |
| `banda-ay.mp3` | Oh, come on! | ¡Ay, por favor! | Frustrado. |
| `banda-renuncio.mp3` | That's it, I quit! | ¡Ya estuvo, renuncio! | Enojado, yéndose. |
| `banda-quefue.mp3` | What was that? | ¿Qué fue eso? | Confundido. |
| `banda-no.mp3` | No, no, no, no! | ¡No, no, no, no! | Desesperado. |
| `banda-eso.mp3` | Yeah! That's it! | ¡Eso! ¡Así es! | Contento. |
| `banda-bravo.mp3` | Bravo! | ¡Bravo! | Aplaudiendo. |
| `banda-sigue.mp3` | Keep going! | ¡Sigue así! | Animando. |
| `banda-es-neta.mp3` | ¿Neta? (en español) | Seriously? | Indignado. |
| `banda-es-nomanches.mp3` | ¡No manches! (en español) | No way! | Frustrado. |
| `banda-es-renuncio.mp3` | ¡Ya estuvo! ¡Renuncio! (en español) | That's it! I quit! | Enojado, yéndose. |
| `banda-es-quefue.mp3` | ¿Qué fue eso? (en español) | What was that? | Confundido. |
| `banda-es-eso.mp3` | ¡Eso! ¡Así mero! (en español) | Yes! Just like that! | Contento. |
| `banda-es-bravo.mp3` | ¡Bravo, maestro! (en español) | Bravo, maestro! | Aplaudiendo. |

## El limpiavidrios

Baja colgado en un andamio a reparar la pantalla cuando vuelves a acertar. Voz de trabajador tranquilo, con humor.

| Archivo | Lo que dice | Subtítulo | Cómo |
|---|---|---|---|
| `conserje-tranquilo.mp3` | Don't worry, I'm fixing it. | No te preocupes, ya lo estoy arreglando. | Tranquilo, trabajador. |
| `conserje-sigue.mp3` | Keep answering. I'm working here. | Sigue contestando. Aquí ando trabajando. | Ocupado, sin voltear. |
| `conserje-quien.mp3` | Who keeps throwing things at the glass? | ¿Quién sigue aventando cosas al vidrio? | Quejándose. |
| `conserje-listo.mp3` | All done! Please stop breaking my glass. | ¡Listo! Por favor, deja de romper mi vidrio. | Orgulloso y un poco harto. |
| `conserje-es-quien.mp3` | ¿Quién anda aventando cosas al vidrio? (en español) | Who keeps throwing things at the glass? | Quejándose. |
| `conserje-es-tranquilo.mp3` | Tranquilo, yo lo arreglo. Usted siga contestando. (en español) | Relax, I'll fix it. You keep answering. | Tranquilo, trabajador. |
| `conserje-es-listo.mp3` | ¡Listo! Como nuevo. Ahora no me lo vuelvan a romper. (en español) | Done! Good as new. Now don't break it again. | Orgulloso. |

## El maestro

El muñequito de "Repasar el tema". Voz amable y clara, como un buen maestro; despacio.

| Archivo | Lo que dice | Subtítulo | Cómo |
|---|---|---|---|
| `maestro-hola.mp3` | Hi! I'm the maestro. Let's learn something before playing. | ¡Hola! Soy el maestro. Aprendamos algo antes de tocar. | Amable, con energía. |
| `maestro-tema-1.mp3` | Lesson one: making the -ing form. Most verbs just add -ing. | Tema uno: cómo se forma el -ing. Casi todos los verbos solo agregan -ing. | Claro, como maestro. |
| `maestro-tema-2.mp3` | Lesson two: things happening right now. She is running. We were playing. | Tema dos: lo que está pasando. Ella está corriendo. Estábamos jugando. | Claro. |
| `maestro-tema-3.mp3` | Lesson three: the -ing form can be a noun. Swimming is fun! | Tema tres: el -ing puede ser un sustantivo. ¡Nadar es divertido! | Claro. |
| `maestro-tema-4.mp3` | Lesson four: after at, in, of, for and by, use -ing. I'm good at cooking. | Tema cuatro: después de at, in, of, for y by, usa -ing. Soy bueno para cocinar. | Claro. |
| `maestro-tema-5.mp3` | Lesson five: some verbs want -ing. I enjoy dancing. I finished eating. | Tema cinco: algunos verbos piden -ing. Disfruto bailar. Terminé de comer. | Claro. |
| `maestro-tema-6.mp3` | Lesson six: -ing or to? I enjoy swimming, but I want to swim. | Tema seis: ¿-ing o to? Disfruto nadar, pero quiero nadar. | Claro. |
| `maestro-tema-7.mp3` | Lesson seven: the tricky ones. Stop, remember, try, and used to. | Tema siete: las trampas. Stop, remember, try y used to. | Misterioso. |
| `maestro-clic.mp3` | Click any example and I'll read it for you. | Dale clic a cualquier ejemplo y te lo leo. | Servicial. |
| `maestro-bien.mp3` | Nice! You're learning fast. | ¡Bien! Aprendes rápido. | Orgulloso. |
| `maestro-calma.mp3` | Take your time. Reading is part of learning. | Tómate tu tiempo. Leer también es aprender. | Tranquilo. |
| `maestro-listo.mp3` | Ready? Let's start playing! | ¿Listo? ¡A tocar! | Emocionado. |
| `maestro-repite.mp3` | Listen and repeat after me. | Escucha y repite después de mí. | Como maestro de idiomas, claro y despacio. |
| `maestro-quiz.mp3` | Pop quiz! Let's see what you learned. | ¡Examen sorpresa! A ver qué aprendiste. | Juguetón, frotándose las manos. |
| `maestro-correcto.mp3` | Correct! Very good. | ¡Correcto! Muy bien. | Contento. |
| `maestro-exacto.mp3` | Exactly! You got it. | ¡Exacto! Le entendiste. | Orgulloso. |
| `maestro-casi.mp3` | Not quite. Look at the board. | Casi. Mira el pizarrón. | Paciente, sin regañar. |
| `maestro-perfecto.mp3` | Perfect score! You're ready for the stage. | ¡Calificación perfecta! Ya estás listo para el escenario. | Emocionado, aplaudiendo. |
| `maestro-fin.mp3` | Class dismissed! Now let's play some music. | ¡Se acabó la clase! Ahora a tocar. | Alegre, como cuando suena la campana. |

## La clase: el maestro explica cada regla (en español)

En "Repasar el tema" el maestro escribe cada regla en el pizarrón y la explica con estas palabras. Es el mismo texto del pizarrón.

| Archivo | Lo que explica |
|---|---|
| `clase-1-1.mp3` | Casi siempre solo le agregas -ing al verbo. Es como el -ando o -iendo del español. |
| `clase-1-2.mp3` | Si el verbo termina en una e que no suena, la quitas. Pero si termina en ee, o es be, la e se queda. |
| `clase-1-3.mp3` | Si termina en consonante + vocal + consonante y la fuerza de la voz va al final, doblas la última letra. Si la fuerza va al inicio (OPen, VISit) o termina en w, x o y, no se dobla. |
| `clase-1-4.mp3` | ie cambia a y: lie → lying. La y del final se queda: study → studying. Y si termina en c, le agregas k: panic → panicking. |
| `clase-2-1.mp3` | Para algo que pasa en este momento usas am, is o are + -ing. No se te olvide el am, is o are. |
| `clase-2-2.mp3` | Para algo que estaba pasando usas was o were + -ing. Para algo que estará pasando, will be + -ing. |
| `clase-2-3.mp3` | Algunos verbos no son acciones sino lo que sabes, quieres o tienes: know, want, need, understand, believe, belong. Con ellos no se usa -ing. |
| `clase-2-4.mp3` | have como «tener» no lleva -ing: I have a dog. Pero cuando es una actividad, sí: having lunch, having fun. |
| `clase-3-1.mp3` | Cuando una acción es de lo que hablas, va con -ing. En español dices «nadar es divertido»; en inglés, swimming is fun. |
| `clase-3-2.mp3` | Para decir cuál es tu pasatiempo, tu deporte o tu tarea, también usas -ing después de is. |
| `clase-3-3.mp3` | En los letreros, No + -ing significa «prohibido». Y el -ing también nombra para qué sirve algo: swimming pool. |
| `clase-3-4.mp3` | Después de like, love y hate, el -ing es lo que te gusta o no te gusta hacer. Con ellos también se vale to. |
| `clase-4-1.mp3` | Después de una preposición (at, in, of, for, about...) el verbo va con -ing. Nunca con to ni en forma base. |
| `clase-4-2.mp3` | before, after, without e instead of también son preposiciones. Igual que while (mientras), van con -ing. |
| `clase-4-3.mp3` | by + -ing explica cómo logras algo. En español usas -ando o -iendo: by reading = leyendo. |
| `clase-4-4.mp3` | How about y What about + -ing proponen algo. feel like + -ing es «tener ganas de». |
| `clase-5-1.mp3` | Después de estos verbos, la otra acción va con -ing: enjoy, finish, avoid, mind, keep, practice, miss, imagine. |
| `clase-5-2.mp3` | También suggest, consider, deny, risk, quit, give up y can't stand. Aunque en español digas «sugiero ir», en inglés es I suggest going. |
| `clase-5-3.mp3` | Para deportes y actividades de diversión se dice go + -ing, sin to: go swimming, go shopping. |
| `clase-5-4.mp3` | spend time, waste time, have fun y be busy también van con -ing: I spent the day drawing. |
| `clase-6-1.mp3` | Estos verbos van con to + verbo: want, need, decide, hope, plan, learn, agree, promise, refuse. Casi siempre hablan de algo que todavía no pasa. |
| `clase-6-2.mp3` | Los de la lección V (enjoy, finish, avoid, mind, keep, miss, suggest...) siguen pidiendo -ing. Apréndetelos en dos listas. |
| `clase-6-3.mp3` | Con want, ask y tell puedes poner a una persona antes de to: My mom wants me to study. |
| `clase-6-4.mp3` | like, love, hate, start, begin y continue aceptan las dos formas sin cambiar el significado. |
| `clase-7-1.mp3` | Con -ing hablas de algo que ya hacías o que ya pasó. Con to, de algo que haces o vas a hacer después. |
| `clase-7-2.mp3` | try + to es esforzarte por hacer algo difícil. try + -ing es probar algo para ver si funciona. |
| `clase-7-3.mp3` | En look forward to, be/get used to, object to, addicted to y when it comes to, el to es preposición, así que sigue -ing. Ojo: used to + verbo base significa «antes hacía». |
| `clase-7-4.mp3` | it's worth, can't help y there's no point in siempre van con -ing. |

## Ejemplos de los temas (opcional)

El maestro lee en voz alta cualquier ejemplo al que le des clic. Si quieres grabarlos, el script de ElevenLabs los genera todos como `ej-TEMA-REGLA-NUMERO.mp3` (por ejemplo `ej-1-2-1.mp3`). Si no existen, los lee la voz sintética.
