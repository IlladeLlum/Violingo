// Piezas de interfaz reutilizables. Todas devuelven HTML como texto.
import { iconoNav, iconoInsignia, emblemaRango } from './iconos.js';

export function esc(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function barra(pct, { clase = '', etiqueta = '' } = {}) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return `<div class="barra ${clase}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" ${etiqueta ? `aria-label="${esc(etiqueta)}"` : ''}><div class="barra__relleno" style="width:${v}%"></div></div>`;
}

export function segmentos(valor, total = 4) {
  let s = '';
  for (let i = 1; i <= total; i++) s += `<span class="${i <= valor ? 'lleno' : ''}"></span>`;
  return `<span class="segmentos" role="img" aria-label="${valor} de ${total}">${s}</span>`;
}

export function cabecera({ titulo, sub = '', volver = null, derecha = '' }) {
  return `<header class="cabecera">
    <div>
      ${volver ? `<a class="volver" href="${volver.href}">${iconoNav('volver', 18)}${esc(volver.texto)}</a>` : ''}
      ${sub ? `<div class="cabecera__sub">${esc(sub)}</div>` : ''}
      <h1>${esc(titulo)}</h1>
    </div>
    ${derecha}
  </header>`;
}

export function escala1a4({ accion, criterio, valor, etiqueta }) {
  let b = '';
  for (let v = 1; v <= 4; v++) {
    b += `<button type="button" data-accion="${accion}" data-criterio="${esc(criterio)}" data-valor="${v}" aria-pressed="${valor === v}" aria-label="${esc(etiqueta)}: ${v}">${v}</button>`;
  }
  return `<span class="escala-1a4" role="group" aria-label="${esc(etiqueta)}">${b}</span>`;
}

export function itemInsignia(insignia, { tam = 64, accion = 'ver-insignia' } = {}) {
  return `<button type="button" class="galeria__item" data-accion="${accion}" data-id="${esc(insignia.id)}">
    ${iconoInsignia(insignia, { tam })}
    <span>${esc(insignia.nombre)}</span>
    ${insignia.obtenida ? '' : `<span class="tenue">${insignia.meta ? `${insignia.actual} de ${insignia.meta}` : 'pendiente'}</span>`}
  </button>`;
}

export function escaleraRangos(umbrales, actualId) {
  const idx = umbrales.findIndex((u) => u.id === actualId);
  return `<div class="escalera-rangos">${umbrales.map((u, i) => `
    <div class="${u.id === actualId ? 'actual' : ''}">
      ${emblemaRango(u.id, { tam: 40, bloqueado: i > idx })}
      <span>${esc(u.nombre)}</span><span class="tenue">${u.xp}</span>
    </div>`).join('')}</div>`;
}

export function navAlumno(activa, { taller = true } = {}) {
  const items = [
    ['inicio', 'Inicio'], ['mision', 'Misión'], ['estudiar', 'Estudiar'], ['progreso', 'Progreso'],
  ];
  if (taller) items.push(['taller', 'Taller']);
  return `<nav class="nav" aria-label="Navegación del alumno" style="--pestanas:${items.length}">${items.map(([id, texto]) =>
    `<a href="#/alumno/${id}" ${activa === id ? 'aria-current="page"' : ''}>${iconoNav(id)}<span>${texto}</span></a>`).join('')}</nav>`;
}

// Tira de los siete días de una semana con los minutos de cada día (familia y docente).
export function tiraSemana(resumen, { hoy = '', letra = (d) => d.slice(-2) } = {}) {
  return `<div class="tira-semana">${resumen.dias.map((d) => {
    const clases = ['dia'];
    if (d.cuenta) clases.push('dia--hecho');
    else if (d.dia === hoy) clases.push('dia--hoy');
    if (d.enPausa) clases.push('dia--pausa');
    const doble = d.repartido ? '<span class="dia__doble" title="Estudio repartido"></span>' : '';
    const etiqueta = `${letra(d.dia)}: ${d.enPausa ? 'en pausa' : `${d.minutos} minutos${d.cuenta ? ', día de estudio' : ''}${d.superaTope ? ', por encima del tope' : ''}`}`;
    return `<span class="tira-semana__dia" aria-label="${esc(etiqueta)}"><span class="${clases.join(' ')}">${esc(letra(d.dia))}${doble}</span><span class="tira-semana__min ${d.superaTope ? 'tira-semana__min--tope' : ''}">${d.enPausa ? 'pausa' : d.minutos || '·'}</span></span>`;
  }).join('')}</div>`;
}

export function chip(texto, tono = '') {
  return `<span class="chip ${tono ? `chip--${tono}` : ''}">${esc(texto)}</span>`;
}

export function minutosTexto(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function relojTexto(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
