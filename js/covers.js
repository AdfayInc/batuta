// Portadas de las canciones: dibujos sencillos en blanco y negro con un toque de rojo,
// como discos de una colección. Van en la lista de canciones y en el centro del vinilo.
// La canción sorpresa (y su disco con candado) va en pixeles, con el carbón y el magenta de Adfay.

const K = '#111';
const W = '#fbfbf9';
const R = '#c4122f';
// la canción sorpresa va con los colores de Adfay: carbón y magenta
const C = '#1e2226';
const M = '#e10052';

// Pixeles de 4×4 en una cuadrícula de 16×16 (las portadas de 8 bits): [[columna, renglón], ...]
const px = (cells, fill) => `<path fill="${fill}" d="${cells.map(([c, r]) => `M${c * 4} ${r * 4}h4v4h-4z`).join('')}"/>`;
// </> en pixeles: los picos magenta y la diagonal blanca
const LT = [[3, 5], [4, 5], [2, 6], [3, 6], [1, 7], [2, 7], [1, 8], [2, 8], [2, 9], [3, 9], [3, 10], [4, 10]];
const GT = LT.map(([c, r]) => [15 - c, r]);
const SLASH = [[9, 4], [9, 5], [8, 6], [8, 7], [7, 8], [7, 9], [6, 10], [6, 11]]; // con una columna libre a cada lado
// candado en pixeles: el arco y el cuerpo
const SHACKLE = [[6, 2], [7, 2], [8, 2], [9, 2], [5, 3], [10, 3], [5, 4], [10, 4], [5, 5], [10, 5], [5, 6], [10, 6]];
const BODY = Array.from({ length: 48 }, (_, i) => [4 + (i % 8), 7 + Math.floor(i / 8)]);

const ART = {
  // luna sobre el mar
  bachata: `<rect width="64" height="64" fill="${K}"/><circle cx="40" cy="22" r="11" fill="${W}"/><circle cx="45" cy="18" r="10" fill="${K}"/><g fill="${W}"><circle cx="14" cy="12" r="1"/><circle cx="22" cy="28" r=".8"/><circle cx="9" cy="34" r=".8"/><circle cx="54" cy="40" r=".8"/></g><path d="M0 46h64M6 52h52M14 58h36" stroke="${W}" stroke-width="1.6"/>`,
  // sol que sale
  amanecer: `<rect width="64" height="64" fill="${W}"/><path d="M14 40a18 18 0 0 1 36 0z" fill="${R}"/><path d="M0 40h64M0 46h64M0 51h64M0 55h64M0 58.5h64M0 61.5h64" stroke="${K}" stroke-width="2"/>`,
  // franjas de bocina
  dembow: `<rect width="64" height="64" fill="${K}"/><path d="M-8 20 20 -8M-8 36 36 -8M-8 52 52 -8M4 64 64 4M20 64 64 20M36 64 64 36" stroke="${W}" stroke-width="5"/><rect x="22" y="22" width="20" height="20" fill="${R}"/>`,
  // olas de cumbia
  cumbia: `<rect width="64" height="64" fill="${W}"/><g fill="none" stroke="${K}" stroke-width="3"><path d="M0 16q8-8 16 0t16 0 16 0 16 0"/><path d="M0 28q8-8 16 0t16 0 16 0 16 0"/><path d="M0 40q8-8 16 0t16 0 16 0 16 0"/></g><path d="M0 52q8-8 16 0t16 0 16 0 16 0" fill="none" stroke="${R}" stroke-width="3"/>`,
  // ondas lentas, estiradas
  rebajada: `<rect width="64" height="64" fill="${K}"/><g fill="none" stroke="${W}" stroke-width="2"><path d="M0 32c10-24 22-24 32 0s22 24 32 0"/><path d="M0 32c10-16 22-16 32 0s22 16 32 0" opacity=".6"/><path d="M0 32c10-8 22-8 32 0s22 8 32 0" opacity=".35"/></g><circle cx="32" cy="32" r="3" fill="${R}"/>`,
  // bocina de sonidero
  sonidera: `<rect width="64" height="64" fill="${W}"/><rect x="10" y="6" width="44" height="52" rx="4" fill="${K}"/><circle cx="32" cy="38" r="13" fill="${W}"/><circle cx="32" cy="38" r="9" fill="${K}"/><circle cx="32" cy="38" r="4" fill="${R}"/><circle cx="32" cy="16" r="5" fill="${W}"/><circle cx="32" cy="16" r="2.4" fill="${K}"/>`,
  // el sol se mete en el mar, detrás del barandal del malecón
  malecon: `<rect width="64" height="64" fill="${W}"/><circle cx="32" cy="34" r="15" fill="${R}"/><rect y="34" width="64" height="30" fill="${K}"/><path d="M5 41h13M27 41h11M45 41h14M11 47h12M34 47h15" stroke="${W}" stroke-width="1.4" stroke-linecap="round"/><rect y="53" width="64" height="2.6" fill="${W}"/><g fill="${W}"><rect x="4" y="53" width="2" height="11"/><rect x="14" y="53" width="2" height="11"/><rect x="24" y="53" width="2" height="11"/><rect x="34" y="53" width="2" height="11"/><rect x="44" y="53" width="2" height="11"/><rect x="54" y="53" width="2" height="11"/></g>`,
  // camino punteado
  paseo: `<rect width="64" height="64" fill="${W}"/><path d="M6 56C18 50 14 34 30 32s20-14 28-26" fill="none" stroke="${K}" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="58" cy="6" r="4" fill="${R}"/><circle cx="6" cy="56" r="3" fill="${K}"/>`,
  // relámpago
  tormenta: `<rect width="64" height="64" fill="${K}"/><path d="M36 4 16 36h13l-6 24 25-34H34l8-22z" fill="${W}"/><path d="M0 10h10M2 18h8M50 50h12M54 58h8" stroke="${W}" stroke-width="1.5"/>`,
  // rejilla neón
  // tambor de banda "a la turca", con sus mazos
  turca: `<rect width="64" height="64" fill="${W}"/><rect x="12" y="27" width="40" height="22" fill="${K}"/><ellipse cx="32" cy="49" rx="20" ry="6" fill="${K}"/><ellipse cx="32" cy="27" rx="20" ry="6" fill="${K}"/><ellipse cx="32" cy="27" rx="17.5" ry="4.2" fill="${W}"/><path d="M13 32l6.5 13 6.5-13 6.5 13 6.5-13 6.5 13 6.5-13" fill="none" stroke="${R}" stroke-width="2"/><path d="M18 12l13 13M47 9 35 24" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="11" r="3" fill="${K}"/><circle cx="48" cy="8" r="3" fill="${K}"/>`,
  // música de noche: dos corcheas entre estrellas
  serenata: `<rect width="64" height="64" fill="${K}"/><g fill="${W}"><circle cx="9" cy="9" r="1"/><circle cx="54" cy="7" r="1.2"/><circle cx="57" cy="30" r=".8"/><circle cx="6" cy="30" r=".8"/><circle cx="12" cy="56" r="1"/><circle cx="52" cy="55" r=".8"/></g><path d="M24 46V20l20-5v26" fill="none" stroke="${W}" stroke-width="2.6"/><path d="M24 20l20-5v5.5l-20 5z" fill="${W}"/><ellipse cx="19.5" cy="46.5" rx="6" ry="4.4" fill="${W}" transform="rotate(-20 19.5 46.5)"/><ellipse cx="39.5" cy="41.5" rx="6" ry="4.4" fill="${R}" transform="rotate(-20 39.5 41.5)"/>`,
  // luna llena sobre un teclado
  luna: `<rect width="64" height="64" fill="${K}"/><circle cx="40" cy="21" r="12" fill="${W}"/><rect y="42" width="64" height="22" fill="${W}"/><path d="M9 42v22M18 42v22M27 42v22M36 42v22M45 42v22M54 42v22" stroke="${K}" stroke-width="1"/><g fill="${K}"><rect x="6.5" y="42" width="5" height="12"/><rect x="15.5" y="42" width="5" height="12"/><rect x="33.5" y="42" width="5" height="12"/><rect x="42.5" y="42" width="5" height="12"/><rect x="51.5" y="42" width="5" height="12"/></g><rect x="24.5" y="42" width="5" height="12" fill="${R}"/>`,
  neon: `<rect width="64" height="64" fill="${K}"/><circle cx="32" cy="30" r="13" fill="${R}"/><rect y="30" width="64" height="34" fill="${K}"/><g stroke="${W}" stroke-width="1"><path d="M0 34h64M0 39h64M0 46h64M0 55h64"/><path d="M32 30v34M32 30 8 64M32 30 56 64M32 30-14 64M32 30 78 64"/></g>`,
  // la sorpresa: </> de 8 bits en magenta, sobre carbón, con la barra de carga abajo
  codigo: `<rect width="64" height="64" fill="${C}"/>${px([...LT, ...GT], M)}${px(SLASH, W)}<rect x="12" y="51" width="40" height="3" fill="#3a3f45"/><rect x="12" y="51" width="28" height="3" fill="${M}"/>`,
  // el disco misterioso (antes de visitar Adfay): un candado de 8 bits y unos destellos
  sorpresa: `<rect width="64" height="64" fill="${C}"/>${px([...SHACKLE, ...BODY], M)}<circle cx="32" cy="38" r="3.2" fill="${C}"/><rect x="30.6" y="38" width="2.8" height="7" fill="${C}"/><path fill="${W}" d="M7 10h2v2H7zM55 7h2v2h-2zM51 55h2v2h-2zM10 53h2v2h-2z"/>`,
};

export function coverSVG(id, label = '') {
  const art = ART[id] || `<rect width="64" height="64" fill="${K}"/>`;
  return `<svg viewBox="0 0 64 64" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
}
