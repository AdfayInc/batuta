# Créditos de las muestras de audio

Todas las muestras se recortaron (silencio inicial y cola), se normalizaron y se convirtieron a Ogg Vorbis para Batuta.
Las cuerdas de VSCO se renombraron con su nota real (los archivos originales vienen una octava abajo).

| Carpeta | Fuente | Licencia |
|---|---|---|
| `nylon`, `guitar`, `ebass`, `flute`, `trumpet`, `horn`, `harp`, `cbass`, `piano`, `violin`, `cello`, `trombone`, `tuba`, `clarinet` | [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) de Nicholaus Brosowsky (las muestras de piano vienen del Salamander Grand Piano de Alexander Holm) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `accordion`, `accordionLento`, `synthLead`, `epiano`, `choir`, `padWarm`, `clarinetGM`, `tromboneGM`, `hornGM`, `eguitar`, `pizz` | FluidR3_GM (Frank Wen), vía [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) de Benjamin Gleitzman | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `strings` | [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (chelos y violines en sección) | CC0 |
| `bongo`, `conga`, `guiro`, `cabasa`, `shaker`, `claps`, `hihat`, `cymbal`, `bdrum`, `tom`, `snare`, `timpani`, `cowbell` | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) de Versilian Studios | CC0 |
| `tr808` | Muestras de la Roland TR-808 de Michael Fischer, vía [smpldsnds/drum-machines](https://github.com/smpldsnds/drum-machines) | Uso libre (freeware) |
| `tr909` | Paquete "TR-909 Drum Hits" de GRD-music- en [Freesound](https://freesound.org/people/GRD-music-/packs/23395/) (sonidos 414970, 414954, 414946, 414967, 414971, 414953, 414959) | CC0 |

Los cambios a las muestras CC BY: recorte, normalización de volumen, desvanecido final y conversión de formato.

`accordionLento` es el mismo acordeón de FluidR3_GM con cada muestra tocada más lenta (3 semitonos abajo), como un casete rebajado.
Algunas muestras de `strings`, `trombone` y `cbass` se ajustan al cargarse en el juego (volumen y un recorte del principio; ver `FIX` en `js/samples.js`).
