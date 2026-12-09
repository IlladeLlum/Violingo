// Piezas comunes de la vista del docente.
import { esc } from '../../ui/componentes.js';

const MENU = [
  ['grupo', 'Grupo'], ['alertas', 'Alertas', 'alertasAbiertas'], ['misiones', 'Misiones'], ['valorar', 'Valorar', 'porValorar'],
  ['temporadas', 'Temporadas y retos'], ['programacion', 'Programación'], ['cursos', 'Cursos'], ['parametros', 'Parámetros'], ['datos', 'Datos'],
];

export function navDocente(ctx, activa) {
  const cuenta = (clave) => {
    if (!clave) return 0;
    const v = ctx[clave];
    return Array.isArray(v) ? v.length : v || 0;
  };
  return `<nav class="docente__nav" aria-label="Menú del docente">
    <div class="docente__marca">Violingo · Docente</div>
    <div class="docente__enlaces">${MENU.map(([id, texto, clave]) => {
      const n = cuenta(clave);
      return `<a href="#/docente/${id}" ${activa === id ? 'aria-current="page"' : ''}>${texto}${n ? ` <span class="contador" aria-label="${n} pendientes">${n}</span>` : ''}</a>`;
    }).join('')}</div>
    <a class="docente__salir" href="#/alumno/inicio">Ir a la vista del alumno</a>
  </nav>`;
}

export function cabeceraDocente({ titulo, sub = '', derecha = '', volver = null }) {
  return `<header class="docente__cabecera">
    <div>${volver ? `<a class="pequeno" href="${volver.href}">‹ ${esc(volver.texto)}</a>` : ''}<h1>${esc(titulo)}</h1>${sub ? `<p class="tenue">${sub}</p>` : ''}</div>
    ${derecha ? `<div class="docente__acciones">${derecha}</div>` : ''}
  </header>`;
}

export function cifra(etiqueta, valor, { tono = '', pie = '' } = {}) {
  return `<div class="cifra ${tono ? `cifra--${tono}` : ''}"><span>${esc(etiqueta)}</span><b>${valor}</b>${pie ? `<span class="pequeno tenue">${pie}</span>` : ''}</div>`;
}

const TONO_MISION = { lograda: 'teal', progreso: 'violeta', repetir: 'ambar', valorar: 'azul', curso: 'gris' };

export function chipMision(mision) {
  return `<span class="chip ${TONO_MISION[mision.id] ? `chip--${TONO_MISION[mision.id]}` : ''}">${esc(mision.texto)}</span>`;
}

export function nombreCursoCorto(curso) {
  const id = curso.identificacion || {};
  return id.curso && id.ensenanza ? `${id.curso}.º ${id.ensenanza}` : curso.nombre;
}

export function selectorCurso(ctx, { valor = 'todos', cambio = 'filtro-curso', todos = true, id = 'filtro-curso' } = {}) {
  const cursos = Object.values(ctx.cursos);
  if (cursos.length < 2 && todos) return '';
  return `<div class="campo campo--linea"><label for="${id}">Curso</label><select id="${id}" data-cambio="${cambio}">
    ${todos ? `<option value="todos" ${valor === 'todos' ? 'selected' : ''}>Todos los cursos</option>` : ''}
    ${cursos.map((c) => `<option value="${esc(c.id)}" ${valor === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>`;
}

export function pestanas(items, activa, { etiqueta = 'Secciones' } = {}) {
  return `<nav class="pestanas" aria-label="${esc(etiqueta)}">${items.map(([href, texto, id]) =>
    `<a href="${href}" ${activa === id ? 'aria-current="page"' : ''}>${esc(texto)}</a>`).join('')}</nav>`;
}

export function vistaProgramacion() {
  return `${cabeceraDocente({ titulo: 'Programación', sub: 'Vista de estudio de la programación didáctica' })}
    <section class="tarjeta tarjeta--punteada">
      <b>Llega en el paso 5</b>
      <p class="pequeno">Mapa de trimestres y unidades didácticas, ficha completa de cada UD, relaciones entre objetivos, criterios, rúbrica, competencias y mínimos, y avisos de coherencia.</p>
      <p class="pequeno">Mientras tanto, el contenido del curso se revisa y se edita en <a href="#/docente/cursos">Cursos</a>.</p>
    </section>`;
}
