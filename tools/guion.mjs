// Escribe voces/GUION.md a partir de las frases de js/voice.js.  Uso: node tools/guion.mjs
import { writeFileSync } from 'node:fs';
globalThis.window = globalThis.window || {};
const { LINES, CAST, speakerOf, spokenText, subtitleText } = await import('../js/voice.js');
const { LESSONS } = await import('../js/questions.js');

const groups = {};
for (const [id, l] of Object.entries(LINES)) (groups[speakerOf(id)] ||= []).push([id, l]);
const WHO = {
  regano: 'Sale cuando pierdes fallando casi todo: arma una escalerita, se sube y te regaña. Voz de músico harto, cómica, exagerada.',
  banda: 'Gritos cortos mientras tocas: cuando avientan un instrumento contra la pantalla, o cuando vas muy bien. Voces variadas, cortas.',
  maestro: 'El muñequito de "Repasar el tema". Voz amable y clara, como un buen maestro; despacio.',
  conserje: 'Baja colgado en un andamio a reparar la pantalla cuando vuelves a acertar. Voz de trabajador tranquilo, con humor.',
};
let md = `# Guion de voces

Graba cada frase y guárdala en esta carpeta (\`voces/\`) con el nombre de archivo de la tabla, por ejemplo \`regano-problema.mp3\`.
Sirve mp3, ogg, wav o m4a. El juego la usa sola en cuanto existe el archivo; si falta, usa la voz sintética del navegador.

Casi todas las frases se dicen en inglés (el subtítulo en español sale en pantalla); las marcadas "en español" se dicen en español y su subtítulo sale en inglés. Muchas tienen -ing a propósito.
Donde dice "-ing", se lee letra por letra: "ai, en, yi".

## Con ElevenLabs

- A mano: en Text to Speech pega la frase en inglés, elige una voz, descarga el mp3 y renómbralo como dice la tabla.
- Todas de un jalón: \`node tools/voces-elevenlabs.mjs\` (lee tu clave de la variable ELEVENLABS_API_KEY; las instrucciones están al principio de ese archivo). También genera los ejemplos de los temas que lee el maestro.
- Para que suene más actuado, usa la columna "Cómo" como guía (o en ElevenLabs v3, etiquetas como [angry] o [sighs] al principio).

`;
for (const [who, rows] of Object.entries(groups)) {
  md += `## ${CAST[who].name}\n\n${WHO[who]}\n\n| Archivo | Lo que dice | Subtítulo | Cómo |\n|---|---|---|---|\n`;
  for (const [id, l] of rows) md += `| \`${id}.mp3\` | ${spokenText(l)}${l.lang === 'es' ? ' (en español)' : ''} | ${subtitleText(l)} | ${l.how || ''} |\n`;
  md += '\n';
}
md += `## La clase: el maestro explica cada regla (en español)

En "Repasar el tema" el maestro escribe cada regla en el pizarrón y la explica con estas palabras. Es el mismo texto del pizarrón.

| Archivo | Lo que explica |
|---|---|
`;
for (const l of LESSONS) (l.rules || []).forEach((r, ri) => (md += `| \`clase-${l.level}-${ri + 1}.mp3\` | ${r.text} |\n`));
md += `
## Ejemplos de los temas (opcional)

El maestro lee en voz alta cualquier ejemplo al que le des clic. Si quieres grabarlos, el script de ElevenLabs los genera todos como \`ej-TEMA-REGLA-NUMERO.mp3\` (por ejemplo \`ej-1-2-1.mp3\`). Si no existen, los lee la voz sintética.
`;
writeFileSync(new URL('../voces/GUION.md', import.meta.url), md);
console.log('voces/GUION.md:', Object.keys(LINES).length, 'frases');
