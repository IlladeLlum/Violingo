// Docente: temporadas del trimestre, reto cooperativo y retos que propone el alumnado.
import { esc, barra, chip } from '../../ui/componentes.js';
import { semanasDeTrimestre, temporadaDe } from '../../engine/calendario.js';
import { resumenSemana } from '../../engine/estudio.js';
import { fechaCorta } from '../../engine/fechas.js';
import { cabeceraDocente, selectorCurso } from './comun.js';

// Progreso del reto cooperativo: días o minutos de estudio del grupo en las semanas de la temporada, o participantes.
export function progresoReto({ curso, temporada, fichas, hoy }) {
  const reto = temporada.reto || {};
  const unidad = (reto.unidad || '').toLowerCase();
  const tri = curso.calendario.trimestres.find((t) => t.id === temporada.trimestre);
  const semanas = semanasDeTrimestre(tri).filter((s) => s.numero >= temporada.semanas[0] && s.numero <= temporada.semanas[1] && s.inicio <= hoy);
  const participan = fichas.filter((f) => f.alumno.retos?.[temporada.id]).length;
  let valor = participan;
  let tipo = 'participantes';
  if (unidad.includes('día') || unidad.includes('dia') || unidad.includes('minut')) {
    tipo = unidad.includes('minut') ? 'minutos' : 'dias';
    valor = 0;
    for (const f of fichas) {
      for (const s of semanas) {
        const r = resumenSemana(f.alumno.sesiones || [], s, f.p, f.alumno.pausas);
        valor += tipo === 'minutos' ? r.minutos : r.diasEstudio;
      }
    }
  }
  const meta = Number(reto.meta) || (tipo === 'participantes' ? fichas.length : 0);
  return { valor, meta, tipo, participan, total: fichas.length };
}

export function vistaTemporadasDocente(ctx) {
  const cursos = Object.values(ctx.cursos);
  const curso = ctx.cursos[ctx.app.ui.cursoTemporadas] || ctx.cursos[ctx.app.ui.filtroCurso] || ctx.cursos[ctx.estado.alumnos[ctx.estado.alumnoActivo]?.curso] || cursos[0];
  const fichas = ctx.fichas.filter((f) => f.curso.id === curso.id);
  const semana = fichas[0]?.semana || null;
  const trimestre = fichas[0]?.trimestre || curso.calendario.trimestres[0];
  const actual = temporadaDe(curso, semana);
  const delTrimestre = (curso.temporadas || []).filter((t) => t.trimestre === trimestre.id);
  const prog = actual ? progresoReto({ curso, temporada: actual, fichas, hoy: ctx.hoy }) : null;
  const propuestas = fichas.flatMap((f) => (f.alumno.propuestas || []).filter((x) => x.tipo === 'reto').map((x) => ({ ...x, codigo: f.alumno.codigo })))
    .sort((x, y) => (y.fecha || '').localeCompare(x.fecha || ''));
  const pendientes = propuestas.filter((x) => !x.estado || x.estado === 'pendiente');
  const resueltas = propuestas.filter((x) => x.estado && x.estado !== 'pendiente');
  const unidad = prog ? { dias: 'días de estudio', minutos: 'minutos', participantes: 'participantes' }[prog.tipo] : '';

  return `${cabeceraDocente({
    titulo: 'Temporadas y retos',
    sub: `${esc(curso.nombre)} · ${esc(trimestre.nombre)}${semana ? ` · semana ${semana.numero}` : ''}`,
    derecha: `${selectorCurso(ctx, { valor: curso.id, cambio: 'curso-temporadas', todos: false, id: 'curso-temporadas' })}<a class="boton boton--secundario boton--teal-borde" href="#/docente/cursos/${esc(curso.id)}/temporadas">Editar las temporadas</a>`,
  })}
    <div class="linea-temporadas" role="list">${delTrimestre.map((t) => `<div role="listitem" class="temporada-paso ${actual?.id === t.id ? 'temporada-paso--actual' : ''}">
      <span class="pequeno tenue">Semanas ${t.semanas[0]}–${t.semanas[1]}</span><b>${esc(t.nombre)}</b><span class="pequeno">${esc(t.ambientacion || '')}</span></div>`).join('')}</div>
    ${actual ? `<div class="rejilla-docente rejilla-docente--2">
      <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Temporada en curso · ${esc(actual.nombre)}</span>
        <div class="titulo-tarjeta">${esc(actual.reto?.nombre || 'Reto cooperativo')}</div>
        <p class="pequeno">${esc(actual.reto?.descripcion || '')}</p>
        ${prog.meta ? barra((prog.valor / prog.meta) * 100, { clase: 'barra--teal barra--gruesa', etiqueta: 'Progreso del reto' }) : ''}
        <div class="fila pequeno"><span><b>${prog.valor}</b>${prog.meta ? ` de ${prog.meta}` : ''} ${unidad}</span><span>${prog.participan} de ${prog.total} participan</span></div>
        ${actual.desafio ? `<p class="pequeno"><b>Desafío:</b> ${esc(actual.desafio)}</p>` : ''}
        ${actual.objeto ? `<p class="pequeno"><b>En el taller:</b> ${esc(actual.objeto.nombre)}</p>` : ''}
        ${(actual.secundarias || []).length ? `<div class="pequeno"><b>Misiones secundarias</b><ul class="lista-limpia">${actual.secundarias.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      </section>
      <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Retos que propone el alumnado</span>
        ${pendientes.length ? `<ul class="lista-limpia pila">${pendientes.map((x) => `<li class="propuesta"><span class="pequeno"><b>${esc(x.codigo)}</b> · «${esc(x.texto)}»${x.fecha ? ` <span class="tenue">· ${fechaCorta(x.fecha)}</span>` : ''}</span>
          <div class="botones-linea"><button type="button" class="boton boton--teal boton--mini" data-accion="reto-propuesta" data-codigo="${esc(x.codigo)}" data-id="${esc(x.id || '')}" data-texto="${esc(x.texto)}" data-estado="aprobada">Aprobar</button>
          <button type="button" class="boton boton--claro boton--mini" data-accion="reto-propuesta" data-codigo="${esc(x.codigo)}" data-id="${esc(x.id || '')}" data-texto="${esc(x.texto)}" data-estado="archivada">Archivar</button></div></li>`).join('')}</ul>` : '<p class="pequeno tenue">No hay propuestas nuevas. El alumnado las envía desde «Temporada y retos».</p>'}
        ${resueltas.length ? `<details class="desplegable"><summary>Revisadas (${resueltas.length})</summary><ul class="lista-limpia pila">${resueltas.map((x) => `<li class="pequeno"><b>${esc(x.codigo)}</b> · «${esc(x.texto)}» ${chip(x.estado, x.estado === 'aprobada' ? 'teal' : 'gris')}</li>`).join('')}</ul></details>` : ''}
        <p class="pequeno tenue">Las propuestas aprobadas pasan a la lista de desafíos de la temporada siguiente.</p>
      </section>
    </div>` : '<section class="tarjeta"><p>No hay ninguna temporada en curso.</p></section>'}`;
}
