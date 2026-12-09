// Docente: panel del grupo, alertas y datos.
import { esc } from '../../ui/componentes.js';
import { emblemaRango } from '../../ui/iconos.js';
import { nombreTipo } from '../../data/hexad.js';
import { temporadaDe } from '../../engine/calendario.js';
import { TIPOS_ALERTA } from '../../engine/alertas.js';
import { fechaCorta } from '../../engine/fechas.js';
import { cabeceraDocente, cifra, chipMision, nombreCursoCorto, selectorCurso } from './comun.js';

export function filtroDe(ctx) {
  const f = ctx.app.ui.filtroCurso || 'todos';
  return f === 'todos' || ctx.cursos[f] ? f : 'todos';
}

export function vistaGrupo(ctx) {
  const filtro = filtroDe(ctx);
  const fichas = ctx.fichas.filter((f) => filtro === 'todos' || f.curso.id === filtro);
  const primera = fichas[0];
  if (!primera) return `${cabeceraDocente({ titulo: 'Grupo' })}<p>No hay alumnado en este curso.</p>`;
  const s = primera.semana;
  const t = primera.trimestre;
  const temporada = temporadaDe(primera.curso, s);
  const delCurso = (x) => filtro === 'todos' || x.curso?.id === filtro;
  const porValorar = ctx.porValorar.filter(delCurso).length;
  const alertas = ctx.alertas.filter((a) => a.abierta && delCurso(a));
  const mismoCurso = fichas.filter((f) => f.curso.id === primera.curso.id);
  const participan = temporada ? mismoCurso.filter((f) => f.alumno.retos?.[temporada.id]).length : 0;
  const sub = `${esc(t.nombre)} · semana ${s ? s.numero : '—'} de ${t.semanas}${temporada ? ` · temporada «${esc(temporada.nombre)}»` : ''}`;
  const siguiente = s && s.numero < t.semanas ? s.numero + 1 : null;

  const filas = fichas.map((f) => {
    const a = f.alumno;
    const alerta = ctx.alertas.find((x) => x.codigo === a.codigo && x.abierta);
    const r = f.resumenT;
    return `<tr>
      <th scope="row"><a href="#/docente/alumno/${esc(a.codigo)}">${esc(a.codigo)}</a></th>
      <td>${esc(nombreCursoCorto(f.curso))} · ${a.edad}</td>
      <td>${esc(nombreTipo(f.tipos.principal))}</td>
      <td class="num">${f.resumen ? f.resumen.diasEstudio : '—'}</td>
      <td class="num">${f.resumen ? f.resumen.minutosReales : '—'}</td>
      <td>${f.mision.id === 'valorar' ? `<a href="#/docente/valorar/${esc(a.codigo)}/${esc(f.pendientes[0].clave)}">${chipMision(f.mision)}</a>` : chipMision(f.mision)}</td>
      <td><span class="rango-celda">${emblemaRango(r.actual.id, { tam: 20 })}${esc(r.actual.nombre)} · ${r.xpTotal}</span></td>
      <td>${alerta ? `<a href="#/docente/alertas" class="chip chip--ambar">${esc(TIPOS_ALERTA[alerta.id] || alerta.texto)}</a>` : '<span class="tenue">Ninguna</span>'}</td>
    </tr>`;
  }).join('');

  return `${cabeceraDocente({
    titulo: 'Grupo', sub,
    derecha: `${selectorCurso(ctx, { valor: filtro })}${ctx.estado.modo === 'real' ? '<a class="boton boton--teal" href="#/docente/datos">Cargar resúmenes</a>' : ''}${siguiente ? `<a class="boton ${ctx.estado.modo === 'real' ? 'boton--secundario boton--teal-borde' : 'boton--teal'}" href="#/docente/misiones">Pactar misiones de la semana ${siguiente}</a>` : ''}`,
  })}
    <div class="cifras">
      ${cifra('Alumnos', fichas.length)}
      ${cifra('Grabaciones por valorar', porValorar, { tono: porValorar ? 'azul' : '' })}
      ${cifra('Alertas abiertas', alertas.length, { tono: alertas.length ? 'ambar' : '' })}
      ${temporada ? cifra('Reto cooperativo', `${participan} de ${mismoCurso.length}`, { pie: esc(temporada.reto?.nombre || '') }) : ''}
    </div>
    <section class="tarjeta">
      <div class="tabla-scroll"><table class="tabla">
        <caption class="oculto-visual">Alumnado, semana en curso</caption>
        <thead><tr><th scope="col">Alumno</th><th scope="col">Curso y edad</th><th scope="col">Tipo de jugador</th><th scope="col" class="num">Días</th><th scope="col" class="num">Minutos</th><th scope="col">Misión</th><th scope="col">Rango</th><th scope="col">Alerta</th></tr></thead>
        <tbody>${filas}</tbody></table></div>
      <p class="pequeno tenue">Días y minutos de la semana en curso${ctx.estado.modo === 'real' ? ', según el último resumen de cada alumno' : ''}. Pulsa un código para ver la ficha del alumno.</p>
    </section>`;
}

export function vistaAlertas(ctx) {
  const ver = ctx.app.ui.alertasVer || 'abiertas';
  const filtro = filtroDe(ctx);
  const lista = ctx.alertas
    .filter((a) => (ver === 'todas' || a.abierta) && (filtro === 'todos' || a.curso?.id === filtro))
    .sort((x, y) => Number(y.abierta) - Number(x.abierta) || (y.semana?.clave || '').localeCompare(x.semana?.clave || '') || x.codigo.localeCompare(y.codigo));
  const tarjetas = lista.map((a) => {
    const notas = a.conversacion?.notas?.length || 0;
    return `<article class="tarjeta alerta ${a.abierta ? '' : 'alerta--cerrada'}">
      <div class="fila fila--arriba"><b>${esc(a.codigo)} · ${esc(TIPOS_ALERTA[a.id] || a.texto)}</b><span class="chip ${a.abierta ? 'chip--ambar' : 'chip--teal'}">${a.abierta ? 'Abierta' : 'Hablada'}</span></div>
      <p>${esc(a.detalle || a.texto)}</p>
      ${a.sugerencia ? `<p class="pequeno tenue">${esc(a.sugerencia)}</p>` : ''}
      <p class="pequeno tenue">${a.semana ? `Semana ${a.semana.numero}` : a.fecha ? fechaCorta(a.fecha) : ''}${a.curso ? ` · ${esc(nombreCursoCorto(a.curso))}` : ''}</p>
      <div class="botones-linea">
        <button type="button" class="boton boton--teal boton--mini" data-accion="alerta-abrir" data-clave="${esc(a.clave)}">Abrir conversación${notas ? ` (${notas})` : ''}</button>
        <button type="button" class="boton boton--claro boton--mini" data-accion="alerta-estado" data-clave="${esc(a.clave)}" data-estado="${a.abierta ? 'hablada' : 'abierta'}">${a.abierta ? 'Marcar como hablada' : 'Reabrir'}</button>
        <a class="pequeno" href="#/docente/alumno/${esc(a.codigo)}">Ver la ficha</a>
      </div>
    </article>`;
  }).join('');
  return `${cabeceraDocente({
    titulo: 'Alertas',
    sub: 'No restan puntos: abren una conversación con el alumno y, si hace falta, con la familia.',
    derecha: `${selectorCurso(ctx, { valor: filtro })}<div class="segmentado" role="group" aria-label="Qué alertas ver">
      <button type="button" data-accion="alertas-ver" data-ver="abiertas" aria-pressed="${ver === 'abiertas'}">Abiertas</button>
      <button type="button" data-accion="alertas-ver" data-ver="todas" aria-pressed="${ver === 'todas'}">Todas</button></div>`,
  })}
    <div class="lista-alertas">${tarjetas || '<section class="tarjeta"><p>No hay alertas abiertas. ¡Buena semana!</p></section>'}</div>
    <p class="pequeno tenue">Se revisan las semanas del trimestre en curso, y cada alerta sigue abierta hasta que la marcas como hablada: una semana sin estudio, el tope diario superado tres días, toda la semana anotada de golpe, el estudio entre las 23:00 y las 7:00, dos misiones seguidas «a repetir» con mucho tiempo y las pausas que activa la familia.</p>`;
}

// Prueba real: el alumno envía su resumen semanal (VLG1) y el docente le devuelve la respuesta (VLR1).
function tarjetaResumenes(ctx) {
  const real = ctx.estado.modo === 'real';
  const alumnos = ctx.fichas.map((f) => f.alumno).filter((a) => real || !a.demo || a.codigo === ctx.estado.alumnoActivo);
  return `<section class="tarjeta pila ${real ? '' : 'tarjeta--punteada'}">
    <span class="etiqueta etiqueta--teal">Resúmenes de la prueba real</span>
    <p class="pequeno">${real ? 'Pega los códigos que te ha enviado el alumnado por Classroom o por correo, o elige los archivos. Se pueden cargar varios a la vez.' : 'En la prueba real no hay cuentas: cada semana el alumno envía un resumen con su código y aquí se carga. En la demostración no hace falta, porque todo está en el mismo navegador.'}</p>
    <div class="campo"><label for="codigos-resumen">Códigos de resumen (VLG1)</label><textarea id="codigos-resumen" class="codigo" rows="3" placeholder="VLG1-…"></textarea></div>
    <div class="botones"><button type="button" class="boton boton--teal" data-accion="resumenes-cargar" data-campo="codigos-resumen">Cargar los resúmenes</button></div>
    <div class="campo"><label for="archivos-resumen">O elige los archivos (.txt)</label><input id="archivos-resumen" type="file" accept=".txt,text/plain" multiple data-cambio="resumenes-archivo"></div>
    ${alumnos.length ? `<div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col">Alumno</th><th scope="col">Último resumen</th><th scope="col"><span class="oculto-visual">Respuesta</span></th></tr></thead><tbody>
      ${alumnos.map((a) => `<tr><th scope="row"><a href="#/docente/alumno/${esc(a.codigo)}">${esc(a.codigo)}</a></th><td>${a.ultimoResumen ? `trabajo hasta el ${fechaCorta(a.ultimoResumen)}` : '<span class="tenue">ninguno</span>'}</td>
        <td><a href="#/docente/respuesta/${esc(a.codigo)}">Preparar la respuesta</a></td></tr>`).join('')}
    </tbody></table></div>` : ''}
    ${real ? '<div class="botones-linea"><button type="button" class="boton boton--claro boton--mini" data-accion="prueba-salir">Salir de la prueba real</button><span class="pequeno tenue">Borra lo registrado en este dispositivo; antes, descarga la copia.</span></div>' : ''}
  </section>`;
}

export function vistaDatos(ctx) {
  const ui = ctx.app.ui.datos || {};
  const cursos = Object.values(ctx.cursos);
  const curso = ctx.cursos[ui.curso] || cursos[0];
  const trimestres = curso.calendario.trimestres;
  const tri = trimestres.find((t) => t.id === ui.trimestre) || ctx.fichas.find((f) => f.curso.id === curso.id)?.trimestre || trimestres[0];
  return `${cabeceraDocente({ titulo: 'Datos', sub: 'Exportaciones y copias de seguridad. Todo se genera en este navegador: no se envía a ningún servidor.' })}
    <div class="rejilla-docente">
      <section class="tarjeta">
        <span class="etiqueta etiqueta--teal">Valoraciones por criterio · Idoceo</span>
        <p class="pequeno">Una fila por alumno con la media de cada criterio (de 1 a 4), de cada bloque y la global${curso ? '' : ''}. Se abre con Excel o se importa en Idoceo.</p>
        <div class="rejilla-2">
          <div class="campo"><label for="datos-curso">Curso</label><select id="datos-curso" data-cambio="datos-campo" data-campo="curso">${cursos.map((c) => `<option value="${esc(c.id)}" ${c.id === curso.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
          <div class="campo"><label for="datos-trimestre">Trimestre</label><select id="datos-trimestre" data-cambio="datos-campo" data-campo="trimestre">${trimestres.map((t) => `<option value="${t.id}" ${t.id === tri.id ? 'selected' : ''}>${esc(t.nombre)}</option>`).join('')}</select></div>
        </div>
        <button type="button" class="boton boton--teal" data-accion="exportar-valoraciones" data-curso="${esc(curso.id)}" data-trimestre="${tri.id}">Descargar las valoraciones (CSV)</button>
      </section>
      <section class="tarjeta">
        <span class="etiqueta etiqueta--teal">Registro de estudio · hoja de cálculo</span>
        <p class="pequeno">Una fila por sesión: día, hora, minutos, qué se trabajó y si se anotó a mano.</p>
        <button type="button" class="boton boton--teal" data-accion="exportar-registro" data-curso="${esc(curso.id)}">Descargar el registro de ${esc(curso.nombre)} (CSV)</button>
      </section>
      <section class="tarjeta">
        <span class="etiqueta etiqueta--teal">Copia de seguridad</span>
        <p class="pequeno">Guarda en un archivo todo el progreso de este navegador (alumnado, valoraciones, alertas) para recuperarlo después o pasarlo a otro ordenador. Los cursos se exportan aparte, desde Cursos.</p>
        <button type="button" class="boton boton--secundario boton--teal-borde" data-accion="exportar-copia">Descargar la copia (JSON)</button>
        <div class="campo"><label for="importar-copia">Restaurar una copia</label><input id="importar-copia" type="file" accept="application/json,.json" data-cambio="importar-copia"></div>
      </section>
      ${tarjetaResumenes(ctx)}
    </div>`;
}
