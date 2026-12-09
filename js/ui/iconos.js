// Iconos de Violingo: emblemas de rango, insignias, medallas de la Liga, navegación y estuche.
// Diseños originales en SVG. Los degradados se definen una sola vez en defsIconos().

export function defsIconos() {
  const lin = (id, a, b, c) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
${lin('vg-bronce', '#F6C08F', '#B8683A', '#6E3A1E')}
${lin('vg-plata', '#FFFFFF', '#C7CDD6', '#7D8796')}
${lin('vg-oro', '#FFF3B0', '#F2BE2E', '#A8740A')}
${lin('vg-platino', '#F0FFFC', '#9FE0D6', '#3F8F89')}
${lin('vg-diamante', '#EAF8FF', '#77CCFF', '#6A4CFF')}
${lin('vg-violeta', '#A58BFF', '#6A43E8', '#3E1FA8')}
${lin('vg-teal', '#5FD4C6', '#159488', '#0B5750')}
${lin('vg-ambar', '#FFD98A', '#F29D2B', '#B45309')}
${lin('vg-tinta', '#5A4BA8', '#2E2470', '#17113D')}
${lin('vg-gris', '#ECEAF2', '#C9C5D6', '#9993AD')}
<radialGradient id="vg-brillo" cx=".35" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs></svg>`;
}

const CONTORNO = '#241A47';

function svg(contenido, { tam = 48, etiqueta = '', clase = '' } = {}) {
  const a11y = etiqueta ? `role="img" aria-label="${etiqueta}"` : 'aria-hidden="true"';
  return `<svg class="icono ${clase}" ${a11y} width="${tam}" height="${tam}" viewBox="0 0 64 64">${contenido}</svg>`;
}

// ---------- Glifos (caja de 24 × 24, dibujados en blanco) ----------

const G = {
  nota: '<ellipse cx="8.5" cy="18" rx="4" ry="3" transform="rotate(-20 8.5 18)" fill="currentColor" stroke="none"/><path d="M12 17V3c3 1 6 3 6 7"/>',
  arco: '<path d="M3 21 21 3"/><path d="M6 22 22 6" stroke-width="1.4"/><rect x="2" y="17" width="5" height="4" rx="1" transform="rotate(-45 4.5 19)" fill="currentColor" stroke="none"/>',
  spiccato: '<path d="M3 7 21 3"/><circle cx="6" cy="15" r="2.2" fill="currentColor" stroke="none"/><circle cx="12" cy="20" r="2.2" fill="currentColor" stroke="none"/><circle cx="18" cy="15" r="2.2" fill="currentColor" stroke="none"/>',
  martele: '<path d="M8 3h8l-4 9z" fill="currentColor" stroke="none"/><ellipse cx="12" cy="18.5" rx="4.5" ry="3.2" fill="currentColor" stroke="none"/>',
  staccato: '<circle cx="5" cy="8" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="8" r="2" fill="currentColor" stroke="none"/><circle cx="19" cy="8" r="2" fill="currentColor" stroke="none"/><path d="M5 13v8M12 13v8M19 13v8"/>',
  sautille: '<path d="M2 15l4-6 4 7 4-7 4 7 4-6"/>',
  trino: '<path d="M5 5v11M2 8h6M11 10v6M11 12c1-2 3-2 4-2"/><path d="M2 21c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0"/>',
  terceras: '<ellipse cx="9" cy="16" rx="4" ry="3" fill="currentColor" stroke="none"/><ellipse cx="9" cy="9.5" rx="4" ry="3" fill="currentColor" stroke="none"/><path d="M13 16V2"/>',
  octavas: '<ellipse cx="11" cy="19" rx="4" ry="3" fill="currentColor" stroke="none"/><ellipse cx="11" cy="5" rx="4" ry="3" fill="currentColor" stroke="none"/><path d="M15 19V5M4 4v16"/>',
  acordes: '<ellipse cx="8" cy="19" rx="3.6" ry="2.7" fill="currentColor" stroke="none"/><ellipse cx="14" cy="13" rx="3.6" ry="2.7" fill="currentColor" stroke="none"/><ellipse cx="8" cy="7" rx="3.6" ry="2.7" fill="currentColor" stroke="none"/><path d="M18 13V2M11.5 19V7"/>',
  armonico: '<path d="M10 7l6 6-6 6-6-6z"/><path d="M16 13V2"/>',
  pizzicato: '<path d="M12 2v10M7 7h10"/><ellipse cx="12" cy="18.5" rx="4.5" ry="3.2" fill="currentColor" stroke="none"/>',
  posiciones: '<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><path d="M4 18V6M2 8l2-2 2 2"/>',
  escala: '<path d="M2 21h5v-5h5v-5h5V6h5"/>',
  arpegio: '<circle cx="5" cy="19" r="2.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="2.4" fill="currentColor" stroke="none"/><path d="M5 19C8 18 9 14 12 12s4-5 7-7" stroke-dasharray="2 3"/>',
  cromatica: '<path d="M2 21h3v-3h3v-3h3v-3h3V9h3V6h3V3h2"/>',
  memoria: '<path d="M14 22v-4h2.5c1.4 0 2.5-1 2.5-2.4V12l2-1.4-2-3C19 3.8 16 1.8 12 1.8 6.8 1.8 3.5 5.4 3.5 10c0 2.8 1.2 5 3 6.6V22"/><circle cx="10" cy="11.5" r="1.8" fill="currentColor" stroke="none"/><path d="M11.8 11.5V6.5"/>',
  audicion: '<path d="M12 2.5l2.6 5.6 6 .6-4.5 4.1 1.3 5.9L12 15.8l-5.4 2.9 1.3-5.9L3.4 8.7l6-.6z" fill="currentColor" stroke="none"/><path d="M3 22h18"/>',
  control: '<path d="M7.5 22 10 2h4l2.5 20z"/><path d="M12 19l5-11"/><circle cx="16" cy="10" r="1.8" fill="currentColor" stroke="none"/>',
  obra: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M7 8h10M7 11.5h10M7 15h10"/>',
  estudio: '<path d="M2 6c3-2 7-2 10 0 3-2 7-2 10 0v14c-3-2-7-2-10 0-3-2-7-2-10 0z"/><path d="M12 6v14"/>',
  vibrato: '<path d="M1 12c1.6-5 3.4-5 5 0s3.4 5 5 0 3.4-5 5 0 3.4 5 5 0"/>',
  sonido: '<circle cx="5" cy="12" r="2.5" fill="currentColor" stroke="none"/><path d="M10 7.5a6.5 6.5 0 0 1 0 9M14 4.5a10.5 10.5 0 0 1 0 15M18 2a14 14 0 0 1 0 20"/>',
  violin: '<path d="M12 1.5V8"/><path d="M9.2 8.5c-3 0-3.2 3.2-1.2 4C6 13.4 6 17.6 9.2 18.4c.8 2.4 4.8 2.4 5.6 0 3.2-.8 3.2-5 1.2-5.9 2-.8 1.8-4-1.2-4-.9-.9-4.7-.9-5.6 0z"/><path d="M10 12.5v3M14 12.5v3"/>',
  lectura: '<path d="M1.5 12C5 5.5 19 5.5 22.5 12 19 18.5 5 18.5 1.5 12z"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>',
  improvisacion: '<ellipse cx="7" cy="18" rx="3.5" ry="2.6" fill="currentColor" stroke="none"/><path d="M10.2 17.5V6"/><path d="M17 3v6M14 6h6M19 13v4M17 15h4" stroke-width="2"/>',
  constancia: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M8 15.5l3 3 5-6"/>',
  repartido: '<circle cx="12" cy="12" r="9" stroke-dasharray="11.5 3.6" stroke-width="3"/><path d="M12 7.5V12l3 2"/>',
  reto: '<path d="M5 22V2.5"/><path d="M5 3.5h13l-3 4.5 3 4.5H5z" fill="currentColor" stroke="none"/>',
  cooperativo: '<circle cx="5.5" cy="8" r="2.6"/><circle cx="12" cy="5.5" r="2.6"/><circle cx="18.5" cy="8" r="2.6"/><path d="M1.5 19c0-3.5 2-5.5 4-5.5M22.5 19c0-3.5-2-5.5-4-5.5M7 21c0-4.5 2.2-7.5 5-7.5s5 3 5 7.5"/>',
  candado: '<rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor" stroke="none"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  flor: '<path d="M12 2c-2.6 3-3.2 6.5-1.6 9.5h3.2C15.2 8.5 14.6 5 12 2z" fill="currentColor" stroke="none"/><path d="M10.5 12C7.5 9.5 3.5 10.5 3 14c2-1.6 4.4-1.4 6.5.4M13.5 12c3-2.5 7-1.5 7.5 2-2-1.6-4.4-1.4-6.5.4"/><path d="M7.5 13.5h9M12 13.5v5M9 21.5c1-1.4 2-2.5 3-2.5s2 1.1 3 2.5"/>',
};

export const GLIFOS_DISPONIBLES = Object.keys(G);

function glifo(nombre, { color = '#FFFFFF', x = 20, y = 20, escala = 1, texto = '' } = {}) {
  const cuerpo = G[nombre] || G.nota;
  const t = texto
    ? `<text x="${x + 12 * escala}" y="${y + 33 * escala}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="${8 * escala}" fill="${color}">${texto}</text>`
    : '';
  return `<g transform="translate(${x} ${y}) scale(${escala})" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="color:${color}">${cuerpo}</g>${t}`;
}

// ---------- Emblemas de rango ----------

const ESCUDO = 'M32 5 52 12.5v17C52 43 43.5 52.5 32 59 20.5 52.5 12 43 12 29.5v-17z';
const ALAS = `<path d="M13 17C4 17 1.5 26 3.5 34 6 29 9 26.5 12.5 25.5zM51 17c9 0 11.5 9 9.5 17-2.5-5-5.5-7.5-9-8.5z" fill="FILL" stroke="${CONTORNO}" stroke-width="2" stroke-linejoin="round"/>`;
const CHEVRON = (y) => `<path d="M21 ${y}l11 7 11-7" fill="none" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const DESTELLO = (x, y, r) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z" fill="#FFFFFF"/>`;

export const RANGOS_VISUAL = {
  bronce: { relleno: 'url(#vg-bronce)', color: '#8A4A22' },
  plata: { relleno: 'url(#vg-plata)', color: '#5D6676' },
  oro: { relleno: 'url(#vg-oro)', color: '#8A5D00' },
  platino: { relleno: 'url(#vg-platino)', color: '#2D716C' },
  diamante: { relleno: 'url(#vg-diamante)', color: '#4B32D9' },
};

export function emblemaRango(id, { tam = 56, bloqueado = false, etiqueta = '' } = {}) {
  const fill = bloqueado ? 'url(#vg-gris)' : RANGOS_VISUAL[id]?.relleno || 'url(#vg-gris)';
  const escudo = `<path d="${ESCUDO}" fill="${fill}" stroke="${CONTORNO}" stroke-width="2.4" stroke-linejoin="round"/><path d="${ESCUDO}" fill="url(#vg-brillo)" transform="translate(32 32) scale(.82) translate(-32 -32)"/>`;
  let interior = '';
  let alas = '';
  if (id === 'bronce') interior = CHEVRON(30);
  if (id === 'plata') interior = CHEVRON(24) + CHEVRON(34);
  if (id === 'oro') {
    alas = ALAS.replaceAll('FILL', fill);
    interior = CHEVRON(20) + CHEVRON(29) + CHEVRON(38);
  }
  if (id === 'platino') {
    alas = ALAS.replaceAll('FILL', fill);
    interior = '<path d="M32 15l4.2 8.6 9.4 1.3-6.8 6.6 1.6 9.4L32 36.5l-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.3z" fill="#FFFFFF" fill-opacity=".92"/>' + CHEVRON(44);
  }
  if (id === 'diamante') {
    alas = ALAS.replaceAll('FILL', fill);
    interior = `<path d="M22 22h20l6 7-16 19-16-19z" fill="#FFFFFF" fill-opacity=".9" stroke="${CONTORNO}" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 29h32M22 22l4 7 6 19 6-19 4-7M26 29l6-7 6 7" fill="none" stroke="#6A4CFF" stroke-width="1.3" stroke-linejoin="round"/>` +
      (bloqueado ? '' : DESTELLO(50, 9, 5) + DESTELLO(11, 44, 3.5));
  }
  return svg(alas + escudo + interior, { tam, etiqueta, clase: bloqueado ? 'icono--bloqueado' : '' });
}

// ---------- Insignias ----------

const MARCOS = {
  dominio: (f) => `<path d="M32 4 56 18v28L32 60 8 46V18z" fill="${f}" stroke="${CONTORNO}" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 10.5 50.5 21.2v21.6L32 53.5 13.5 42.8V21.2z" fill="none" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="1.6"/>`,
  constancia: (f) => `<path d="M21 46 15 60l7-3 4 6 5-14zM43 46l6 14-7-3-4 6-5-14z" fill="${f}" stroke="${CONTORNO}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="29" r="25" fill="${f}" stroke="${CONTORNO}" stroke-width="2.4"/><circle cx="32" cy="29" r="20" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="3 3"/>`,
  reto: (f) => `<path d="M32 3l6.2 9.6 11.2-2.4-2.4 11.2L56.6 28 47 34.2l2.4 11.2-11.2-2.4L32 52.6 25.8 43l-11.2 2.4L17 34.2 7.4 28 17 21.8l-2.4-11.2 11.2 2.4z" fill="${f}" stroke="${CONTORNO}" stroke-width="2.4" stroke-linejoin="round" transform="translate(0 4)"/>`,
  hito: (f) => `<path d="M18 2h10l4 10 4-10h10l-8 18H26z" fill="#E85D75" stroke="${CONTORNO}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="38" r="22" fill="${f}" stroke="${CONTORNO}" stroke-width="2.4"/><circle cx="32" cy="38" r="17.5" fill="none" stroke="#F2BE2E" stroke-width="2"/>`,
};
const RELLENOS = { dominio: 'url(#vg-violeta)', constancia: 'url(#vg-teal)', reto: 'url(#vg-ambar)', hito: 'url(#vg-tinta)' };

export function iconoInsignia(insignia, { tam = 56, obtenida = insignia.obtenida, etiqueta = '' } = {}) {
  const tipo = MARCOS[insignia.tipo] ? insignia.tipo : 'dominio';
  const relleno = obtenida ? RELLENOS[tipo] : 'url(#vg-gris)';
  const color = obtenida ? '#FFFFFF' : '#F7F6FB';
  const y = tipo === 'hito' ? 26 : tipo === 'constancia' ? 17 : 20;
  const contenido = MARCOS[tipo](relleno) +
    glifo(insignia.icono, { color, x: 20, y, texto: insignia.textoIcono || '' }) +
    (obtenida ? '' : `<g transform="translate(40 40)"><circle cx="9" cy="9" r="9" fill="${CONTORNO}"/>${glifo('candado', { color: '#FFFFFF', x: 3, y: 3, escala: 0.5 })}</g>`);
  return svg(contenido, { tam, etiqueta, clase: obtenida ? 'icono--obtenida' : 'icono--bloqueado' });
}

// ---------- Medallas de la Liga Histórica ----------

function tonoLiga(n) {
  if (n <= 3) return 'url(#vg-bronce)';
  if (n <= 6) return 'url(#vg-plata)';
  if (n <= 9) return 'url(#vg-oro)';
  return 'url(#vg-diamante)';
}

export function medallaLiga(n, { tam = 56, estado = 'bloqueado', etiqueta = '' } = {}) {
  const activa = estado !== 'bloqueado';
  const f = activa ? tonoLiga(n) : 'url(#vg-gris)';
  const hojas = [];
  // Dos ramas de laurel, de abajo arriba por cada lado.
  for (let i = 0; i < 5; i++) {
    const ang = 118 + i * 30;
    const rad = (ang * Math.PI) / 180;
    const x = 32 + 24 * Math.cos(rad);
    const y = 33 + 24 * Math.sin(rad);
    const giro = ang + 90;
    hojas.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.6" ry="2.7" transform="rotate(${giro} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
    const x2 = 64 - x;
    hojas.push(`<ellipse cx="${x2.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.6" ry="2.7" transform="rotate(${180 - giro} ${x2.toFixed(1)} ${y.toFixed(1)})"/>`);
  }
  const laurel = `<g fill="${activa ? '#3E9E5F' : '#B7B2C6'}" stroke="${CONTORNO}" stroke-width="1">${hojas.join('')}</g>`;
  const anillo = estado === 'actual' ? `<circle cx="32" cy="32" r="29" fill="none" stroke="#FFC94A" stroke-width="3" stroke-dasharray="4 3"/>` : '';
  const check = estado === 'completado' || estado === 'reconocido'
    ? `<circle cx="50" cy="50" r="8" fill="#0F766E" stroke="#FFFFFF" stroke-width="2"/><path d="M46.5 50l2.5 2.5 4.5-5" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';
  const cuerpo = `${anillo}${laurel}<circle cx="32" cy="32" r="17" fill="${f}" stroke="${CONTORNO}" stroke-width="2.4"/><circle cx="32" cy="32" r="17" fill="url(#vg-brillo)"/>` +
    `<text x="32" y="38.5" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="17" fill="${activa ? CONTORNO : '#857F99'}">${n}</text>${check}`;
  return svg(cuerpo, { tam, etiqueta, clase: activa ? '' : 'icono--bloqueado' });
}

// ---------- Navegación (trazo, 24 × 24) ----------

const NAV = {
  inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  mision: '<path d="M5 21V3.5"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  estudiar: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>',
  progreso: '<path d="M4 20V11M10 20V5M16 20v-7M22 20H2"/>',
  taller: '<path d="M4 8h16l-1.5 12.5a1 1 0 0 1-1 .9h-11a1 1 0 0 1-1-.9z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  volver: '<path d="M15 5l-7 7 7 7"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pausa: '<path d="M8 4.5v15M16 4.5v15" stroke-width="3.2"/>',
  parar: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  grabar: '<circle cx="12" cy="12" r="7" fill="currentColor"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
};

export function iconoNav(nombre, tam = 22) {
  return `<svg class="icono-nav" aria-hidden="true" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${NAV[nombre] || ''}</svg>`;
}

// ---------- Estuche del taller ----------

const FUNDAS = {
  base: { fondo: '#2E2470', dibujo: '' },
  cuadros: { fondo: '#B4304C', dibujo: 'cuadros' },
  noche: { fondo: '#1E3A8A', dibujo: '' },
  carbono: { fondo: '#1F1F24', dibujo: 'carbono' },
};

export function estucheSVG({ funda = 'base', pegatinas = [], arco = null, tam = 220 } = {}) {
  const f = FUNDAS[funda] || FUNDAS.base;
  const forma = 'M14 40C14 24 26 14 44 16l104 6c14 1 22 8 22 18s-8 17-22 18L44 64c-18 2-30-8-30-24z';
  const patron = f.dibujo === 'cuadros'
    ? '<pattern id="vg-cuadros" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#B4304C"/><path d="M0 0h6v12H0zM0 0h12v6H0z" fill="#FFFFFF" fill-opacity=".18"/></pattern>'
    : f.dibujo === 'carbono'
      ? '<pattern id="vg-carbono" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#1F1F24"/><path d="M0 6 6 0" stroke="#3A3A44" stroke-width="2"/></pattern>'
      : '';
  const relleno = f.dibujo ? `url(#vg-${f.dibujo})` : f.fondo;
  const pegs = pegatinas.map((p, i) => {
    const x = 70 + i * 34;
    const forma2 = p === 'estrella'
      ? `<path d="M${x} 30l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.8-7-3.7-7 3.7 1.3-7.8-5.7-5.6 7.9-1.1z" fill="#FFC94A" stroke="#241A47" stroke-width="1.4"/>`
      : `<circle cx="${x}" cy="40" r="12" fill="#FFFFFF" stroke="#241A47" stroke-width="1.4"/><g transform="translate(${x - 8} 32) scale(.66)" fill="none" stroke="#5B34D6" stroke-width="2.6" stroke-linecap="round" style="color:#5B34D6">${G[p] || G.nota}</g>`;
    return forma2;
  }).join('');
  const arcoSVG = arco ? `<path d="M20 74 176 60" stroke="${arco === 'dorado' ? '#F2BE2E' : '#7A5230'}" stroke-width="4" stroke-linecap="round"/><path d="M22 78 176 64" stroke="#EDE7D9" stroke-width="1.5"/>` : '';
  return `<svg class="estuche" role="img" aria-label="Tu estuche" width="${tam}" height="${tam * 0.45}" viewBox="0 0 190 86"><defs>${patron}</defs><path d="${forma}" fill="${relleno}" stroke="#241A47" stroke-width="2.5"/><path d="M30 26c20-4 60-2 110 4" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="150" y="34" width="10" height="12" rx="2" fill="#F2BE2E" stroke="#241A47" stroke-width="1.5"/>${pegs}${arcoSVG}</svg>`;
}
