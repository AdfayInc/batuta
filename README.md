# Batuta

Juego para aprender y practicar los gerundios y la forma -ing en inglés. Diriges una orquesta con el dedo índice frente a la cámara.

## Cómo abrirlo

```bash
./jugar.sh
```

Se abre en `http://localhost:8642`. Funciona sin internet: las librerías, el modelo de detección, las letras y las muestras de audio están en `vendor/`, `models/` y `samples/`.

## Subirlo al servidor (Docker)

El juego son archivos estáticos: todo corre en el navegador de quien juega (la cámara, la detección de la mano, la música). El servidor solo entrega los archivos con un nginx (`Dockerfile`).

**Hace falta https.** Los navegadores solo dejan usar la cámara en páginas `https://` (o en `localhost`). Sin https el juego abre, pero solo se puede jugar con teclado o ratón, y la página lo avisa.

Se despliega igual que los demás proyectos:
1. un push a `main` en GitHub corre `.github/workflows/deploy.yml`;
2. la Action entra al servidor por SSH, hace `git pull` en `/home/supAdfay/batuta` y corre `docker compose up -d --build`;
3. el contenedor escucha solo en `127.0.0.1:25520`;
4. el túnel de Cloudflare publica el dominio hacia ese puerto y pone el https.

La primera vez:
1. **Repositorio:** subir esta carpeta a GitHub (por ejemplo `AdfayInc/batuta`, privado).
2. **Secretos del repositorio:** `SERVER_IP` y `SSH_PRIVATE_KEY`, los mismos de los demás proyectos (Settings → Secrets and variables → Actions).
3. **En el servidor:**

   ```sh
   git clone git@github.com:AdfayInc/batuta.git /home/supAdfay/batuta
   cd /home/supAdfay/batuta
   docker compose up -d --build
   ```

4. **En Cloudflare:** publicar el dominio elegido en el túnel hacia `http://127.0.0.1:25520`.
5. **Encender el despliegue automático:** variable del repositorio `DESPLIEGUE_ACTIVO` = `true` (Settings → Secrets and variables → Actions → Variables). Mientras no exista, los push no despliegan.

Si el puerto 25520 ya está ocupado en el servidor, se cambia con `BATUTA_PUERTO` en un `.env` junto a `docker-compose.yml`, y se apunta Cloudflare al nuevo puerto.

Probarlo en tu compu: `docker compose up -d --build` y abrir `http://localhost:25520`.

La imagen pesa unos 100 MB, sobre todo por las muestras de audio, los modelos de MediaPipe y las voces. Los créditos de todo lo que usa el juego están en `creditos.html` (enlace "Créditos" arriba en el inicio). Las licencias CC BY de algunas muestras piden que esos créditos sigan visibles al publicarlo.

## Cómo se juega

- El inicio es un tocadiscos: elige un tema (del I al VII) arriba, la dificultad y una canción de la lista; la canción elegida queda en el disco y "Dirigir" la empieza (o el botón ▶ de cada canción, o doble clic). "Solo escuchar" la toca completa sin preguntas ni metrónomo: el brazo baja, el disco gira y late con el pulso, y la banda va entrando poco a poco. Si eliges otro disco mientras suena, cambia la música; "Detener" la para. La primera vez que usas un tema, el juego te muestra sus reglas con ejemplos antes de la canción. Puedes repasarlas cuando quieras con "Repasar el tema".
- "Repasar el tema" es una clase: suena la campana y el maestro escribe cada regla en el pizarrón, la explica en español y lee los ejemplos en inglés ("Listen and repeat"), dejando tiempo para que los repitas en voz alta. Al final hace un examen sorpresa de tres preguntas (clic o teclas 1 a 4). En el tema I la tercera va sin pista (ver Difícil y Extremo, abajo); en Difícil y Extremo, las tres. Avanza solo; "Anterior", "Pausa" y "Siguiente" (o las flechas ← →) lo controlan, y un clic en un ejemplo lo vuelve a leer. "Ver todas las reglas" muestra el tema completo en tarjetas.
- Cada pregunta trae cuatro respuestas: arriba, abajo, izquierda y derecha.
- Apunta con el dedo índice hacia la correcta antes del último clic del compás. La batuta sigue la punta de tu dedo.
- Si ya contestaste (y no la cambias en un cuarto de segundo), la pregunta se califica en la siguiente línea de compás y pasa la que sigue: no tienes que esperar a que se acabe su tiempo. Si no contestas, espera todo su tiempo. La tarjeta del error se quita sola a los pocos segundos.
- "Probar la batuta" aprende tu posición de descanso (mano quieta frente al pecho) y mide todo desde ahí. Después de apuntar a los cuatro lados sigue pidiéndote lados al azar, para que practiques el movimiento lo que quieras; te dice cuántos llevas bien, tu racha y cuánto tardas. "Empezar" o "Listo" termina la práctica.
- Cada acierto seguido suma instrumentos y músicos. Un fallo desafina la melodía y la banda se molesta: te voltean a ver, dejan de tocar, se tapan la cara. Si sigues fallando, uno avienta su instrumento contra la pantalla (se estrella y el vidrio se rompe) y otros se levantan y se van del escenario. Cuando vuelves a acertar, regresan caminando y recogen sus instrumentos.
- El vidrio roto se queda. Cuando vuelves a acertar, baja un limpiavidrios colgado de su andamio y lo va reparando mientras sigues contestando.
- Si terminas la canción fallando casi todo, uno de los músicos arma una escalerita, se sube y te regaña. Esc, Enter o Espacio lo saltan. Para verlo sin perder: `?regano=1` en la dirección.
- Mientras esperan su turno, los músicos tienen vida propia: siguen la batuta con la mirada, platican con el de al lado, revisan el celular, bostezan o marcan el ritmo con el pie. Cada cinco aciertos seguidos, el de la melodía pasa al frente a lucirse.
- Tecla M: muestra lo que está "pensando" cada músico (`?mente=1` lo deja prendido).
- Al terminar la canción, o si la orquesta se detiene, la cámara se apaga sola.
- Sin cámara: flechas o W A S D, o el ratón. Pausa con Esc.
- `?preguntas=6` en la dirección hace partidas cortas para probar rápido.
- **Canción sorpresa.** La última pista de la lista es un disco con candado: "Canción sorpresa · Visita Adfay para desbloquearla". Debajo de "Dirigir" está el botón **Visita Adfay** (un enlace a `https://adfay.io/?utm_source=batuta&utm_medium=juego&utm_campaign=visita` que se abre en otra pestaña; también con teclado). El primer clic la desbloquea al momento: queda guardada en el navegador (`localStorage`, clave `batuta.sorpresa`) y se pone en el tocadiscos. Al regresar a Batuta hay celebración: el disco nuevo entra con un destello magenta, salen pixeles de colores, suena un "power-up" de consola y un aviso ofrece escucharla o dirigirla. Se cobra una sola vez: después, el botón solo dice "Visita Adfay" y abre la página, sin volver a anunciar el premio. Si el navegador abre Adfay en la misma pestaña, la celebración sale al volver. Ya desbloqueada se juega como las demás (Dirigir, Solo escuchar, todos los temas y dificultades). Para verla sin visitar: `?sorpresa=1` en la dirección (no guarda nada). Para volver a ponerle el candado, borra `batuta.sorpresa` del almacenamiento del sitio.

## Dificultad

| Dificultad | Fallos que aguanta la orquesta | Además |
|---|---|---|
| Fácil | 12 | Un compás más para contestar cada pregunta |
| Medio | 7 | |
| Difícil | 4 | En el tema I ya no se ve el verbo de pista |
| Extremo | 2 | La música va 15 % más rápido, no se ve la traducción ni el verbo de pista |

En el tema I, en Fácil y Medio se ve el verbo entre paréntesis y las opciones son errores de ortografía (runing, run, ran). En Difícil y Extremo no hay pista: las opciones son la correcta, su error más típico y dos gerundios parecidos que no tienen sentido en esa oración (para «The movie is ___ now!»: beginning, begining, begging, bringing). Hay que leer el contexto. Si eliges uno de esos, la explicación dice qué significa y por qué no va.

Cada acierto recupera un poco de afinación. La barra de "Afinación" tiene una marca por cada fallo, y debajo dice cuántos te quedan.

## Temas

| Tema | Qué aprendes |
|---|---|
| I. Cómo se forma el -ing | La ortografía: running, making, lying, studying |
| II. El -ing en acción | Lo que está pasando: she is running, we were playing |
| III. -ing como sustantivo | Swimming is fun, my hobby is drawing, no smoking |
| IV. Después de at, in, of | good at cooking, thanks for helping, by studying |
| V. Verbos que piden -ing | enjoy, finish, avoid, keep + -ing, y go swimming |
| VI. ¿-ing o to? | I enjoy swimming, pero I want to swim |
| VII. Las trampas | stop, remember, try, used to, look forward to |

## Canciones

| Canción | Género | Tempo | Tiempo por pregunta |
|---|---|---|---|
| Bachata de luna | Bachata | 128 | 7.5 s |
| Amanecer | Balada orquestal | 72 | 6.7 s |
| Dembow de medianoche | Reggaetón | 94 | 5.1 s |
| Cumbia del salón | Cumbia | 96 | 5 s |
| Rebajada de medianoche | Cumbia rebajada | 74 | 6.5 s |
| Sonidera de la colonia | Cumbia sonidera | 98 | 4.9 s |
| Amor de malecón | Banda sinaloense | 104 | 4.6 s |
| Paseo | Pop orquestal | 100 | 4.8 s |
| Tormenta | Soundtrack épico | 132 | 3.6 s |
| Neón | Electrónica | 140 | 3.4 s |
| Marcha turca | Sonata de Mozart (piano con orquesta) | 116 | 4.1 s |
| Pequeña serenata nocturna | Orquesta de Mozart | 104 | 4.6 s |
| Claro de luna | Piano solo de Beethoven | 63 | 7.6 s |
| Código magenta (sorpresa) | Electrónica de 8 bits | 120 | 4 s |

Cada canción dura entre dos y tres minutos y medio. Las primeras diez y la sorpresa son originales: imitan el estilo de su género, no canciones existentes. Las tres que van antes de la sorpresa son obras clásicas de dominio público con arreglos propios:
- la Marcha turca (Mozart, Sonata K. 331, Rondo alla turca);
- el primer movimiento de Eine kleine Nachtmusik (Mozart, K. 525);
- el primer movimiento de la Sonata "Claro de luna" (Beethoven, op. 27 n.º 2).

Sus notas se sacaron de ediciones de dominio público (Alte Mozart-Ausgabe, Mutopia, DCML) y se cotejaron entre al menos dos fuentes. Usan vueltas de 16 compases en vez de 8.

Suenan con instrumentos grabados (piano, guitarras, violín, chelo, contrabajo, cuerdas en pizzicato, flauta, clarinete, trompeta, trombón, tuba, arpa, acordeón, coro, bongós, congas, güiro, campana, cajas 808 y 909) y con sintetizadores. Los créditos de las muestras están en `samples/CREDITOS.md`.

Dembow, Neón y Código magenta tienen sus propios sintetizadores (`js/synths.js`). En el Dembow canta una voz con autotune hecha con filtros de vocales ("oh", "eh", "ah"), sin letra, que salta de nota en nota sin vibrato; la acompañan un bajo 808 que se desliza entre notas, el rimshot del dembow y una marimba. Neón lleva supersaws que "bombean" con el bombo, cortes de voz con autotune una octava arriba desde la racha 2 y un barrido de ruido antes de cada frase.

Código magenta, la canción sorpresa, es chiptune: ondas cuadradas y triangulares como los canales de sonido de una consola vieja (el lead, un bajo que brinca de octava, arpegios en semicorcheas que en el gancho van de tres en tres y un colchón que bombea con el bombo), con la batería 909 grabada encima. Es una vuelta de 16 compases en mi menor: ocho de verso y ocho de gancho. El ritmo del gancho deletrea ADFAY en código Morse (punto = semicorchea, raya = corchea). Con racha, unas campanitas doblan la melodía una octava arriba, y cada remate cierra con un "láser" que cae. Su portada y su antro van en magenta y carbón, los colores de Adfay. Su volumen se igualó con el de Neón midiendo la mezcla en vivo.

Para que no suenen siempre igual:
- Al final de cada frase de 8 compases hay un remate (redoble de caja o de timbal, repique de bongó), y la siguiente frase entra con platillo si la banda va bien.
- Con racha, otro instrumento dobla la melodía: las cuerdas en la bachata, los cornos en Tormenta, la flauta en las de Mozart, las campanitas en Código magenta.
- En el último tercio, la mayoría de las canciones sube un tono. No suben la rebajada ni las clásicas.
- Amanecer, Paseo y Tormenta ahora llevan piano: un pianista con piano de cola, de perfil y con la tapa abierta. En Claro de luna es el único músico.

Cada músico toca su parte de la mezcla. Si se va, avienta su instrumento o se cruza de brazos, su parte deja de sonar y solo se oye a los que siguen tocando. Por ejemplo, si se va el de la tambora, ya no hay tambora; si el pianista de Claro de luna se enoja, se hace el silencio.

En las bailables, los que tocan de pie bailan según el género, como se mueven las bandas en vivo:
- banda: paso y toque de lado con el instrumento meciéndose; el de la tuba baja las rodillas en el 1 y el 3;
- cumbia: un pie atrás y el otro, con los hombros en el 2 y el 4 (en la rebajada, más agachados);
- bachata: de lado, tres pasos y el golpe de cadera;
- reggaetón: rebote de rodillas y golpes de pecho con el dembow;
- electrónica (Neón y Código magenta): rebote y cabeceo; con la racha máxima, los bailarines brincan con las manos arriba.

Algunas canciones traen una pareja que baila. En las cumbias van tomados de las dos manos y giran despacio; en la banda, abrazados, giran un cuarto de vuelta por compás; en la bachata se mecen juntos. Cada 16 pulsos ella da una vuelta bajo la mano de él, y no bailan todo el tiempo: descansan una de cada tres frases.

Neón, el Dembow y Código magenta se tocan en un antro. Abajo hay una pista de luces LED; arriba, un truss con luces robóticas que barren la pista. También hay láseres, letreros de neón, una bola de espejos y gente al frente. Todo va con el pulso y con tu racha: sin racha hay pocas luces; con racha entran los láseres; con la racha máxima, la pista late y la gente brinca con las manos arriba. La parte de arriba de la pantalla se queda blanca para que siga iluminando tu cara para la cámara. Los destellos no pasan de uno por pulso (menos de 3 por segundo), y si tu sistema pide menos movimiento, las luces se quedan quietas.

## Voces

Los personajes hablan con subtítulos: el maestro, el músico de la escalerita, la banda y el limpiavidrios. Hablan en inglés, y a veces el músico enojón, la banda y el limpiavidrios reclaman en español. En la clase, el maestro explica las reglas en español y lee los ejemplos en inglés. "Silenciar voces", junto al maestro, las apaga.

Las 165 frases ya están grabadas en `voces/` con voces de ElevenLabs: Josué (el músico enojón), Charlie (la banda en inglés), Héctor Solar (la banda en español), Benjamin (el limpiavidrios) y Brian (el maestro). Si falta un archivo, esa frase usa la voz sintética del navegador.

Para cambiar una grabación, graba la frase de `voces/GUION.md` y guárdala en `voces/` con el nombre que dice ahí. O genéralas con ElevenLabs:

```bash
read -rs ELEVENLABS_API_KEY && export ELEVENLABS_API_KEY   # pega tu clave (no se ve)
node tools/voces-elevenlabs.mjs --lista                     # qué voz le toca a cada quien, qué va a generar y cuántos caracteres
node tools/voces-elevenlabs.mjs
```

La herramienta usa las mismas voces de arriba (la banda en español también sale con Charlie). Solo genera las que falten: borra el archivo de una frase y la vuelve a hacer (`--rehacer` las rehace todas). Para cambiar alguna: `export VOZ_MAESTRO=<nombre o ID>` (también VOZ_REGANO, VOZ_BANDA, VOZ_CONSERJE o VOZ_TODOS). `--voces` lista tus voces.

Si cambias las frases de `js/voice.js`, `node tools/guion.mjs` vuelve a escribir el guion.

## Consejos para la cámara

Con poca luz la webcam baja sola a unas 12 imágenes por segundo y la batuta se siente lenta. Una lámpara frente a ti lo arregla. Si no tienes luz, esto la fuerza a 30 (la imagen sale más oscura, pero sirve):

```bash
v4l2-ctl -d /dev/video0 -c exposure_dynamic_framerate=0
```

Se reinicia al desconectar la cámara o apagar la compu.

## Archivos

- `Dockerfile`, `docker/`, `docker-compose.yml` y `.github/workflows/deploy.yml`: el contenedor (nginx) y el despliegue automático al servidor.
- `creditos.html`: los créditos (música, sonidos, voces, programas).
- `js/questions.js`: los siete temas (reglas y ejemplos) y sus preguntas.
- `js/songs.js`: las canciones (acordes, melodía, ritmo, banda e instrumentos).
- `js/music.js`: la orquesta (Tone.js): capas según la racha, desafinación, sonidos de acierto y error.
- `js/samples.js`: los instrumentos grabados y su carga.
- `js/synths.js`: los sintetizadores de Dembow, Neón y Código magenta (voz con autotune, 808, supersaws, ondas cuadradas de consola, barrido).
- `js/sorpresa.js`: el desbloqueo de la canción sorpresa con el botón "Visita Adfay" (se guarda y se cobra una sola vez).
- `js/club.js`: el antro de Neón, el Dembow y Código magenta (pista de LED, luces robóticas, láseres, neón, bola de espejos y gente).
- `js/band.js`: los músicos en 3D (Three.js), cómo baila cada género, la pareja que baila, su ropa de color según la canción (camisas de colores en las bailables, sacos de color oscuro con moño en las de orquesta), su tono de piel, su humor, lo que hacen mientras esperan, cuando se van y regresan, lo que avientan contra la pantalla, la escalerita, el limpiavidrios y el maestro.
- `js/clase.js`: la clase del maestro en el pizarrón (pasos, examen sorpresa).
- `js/voice.js`: las frases de los personajes y quién las dice (grabación de `voces/` o voz sintética).
- `js/covers.js`: las portadas de las canciones (lista y centro del disco).
- `voces/`: las grabaciones y su guion (`GUION.md`).
- `tools/guion.mjs` y `tools/voces-elevenlabs.mjs`: escriben el guion y generan las voces.
- `js/baton.js`: la punta de la batuta.
- `js/pointer.js`: convierte la mano en la posición de la batuta y en una dirección.
- `js/game.js`: puntos, racha, afinación, dificultad y humor de la banda.
- `js/camera.js`: cámara y detección de la mano (MediaPipe, corre en tu compu).

## Pruebas

```bash
npm test
```
