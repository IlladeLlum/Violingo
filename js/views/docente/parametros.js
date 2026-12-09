// Docente: panel de parámetros. Se ajustan por curso y, los de tiempo, también por alumno.
import { esc } from '../../ui/componentes.js';
import { emblemaRango } from '../../ui/iconos.js';
import { PARAMETROS_BASE, resolverParametros, fusionar, xpMaxSemana } from '../../engine/parametros.js';
import { resumenTrimestre, umbralesRango } from '../../engine/puntos.js';
import { trimestreDe } from '../../engine/calendario.js';
import { decimal } from '../../engine/texto.js';
import { cabeceraDocente, pestanas } from './comun.js';
import { vistaSimulador } from './simulador.js';

export const PESTANAS_PARAM = [['puntos', 'Puntos y rangos'], ['tiempo', 'Tiempo'], ['taller', 'Taller'], ['insignias', 'Insignias'], ['alertas', 'Alertas'], ['simulador', 'Simulador']];

const CAMPOS = {
  puntos: [
    { ruta: 'xp.evaluacionMax', texto: 'Evaluación en clase, máximo', unidad: 'XP' },
    { ruta: 'xp.criteriosMax', texto: 'Criterios valorados por semana, máximo' },
    { ruta: 'xp.mision.lograda', texto: 'Misión lograda', unidad: 'XP' },
    { ruta: 'xp.mision.progreso', texto: 'Misión en progreso', unidad: 'XP' },
    { ruta: 'xp.mision.repetir', texto: 'Misión a repetir', unidad: 'XP' },
    { ruta: 'xp.constanciaDia', texto: 'Constancia por día de estudio', unidad: 'XP' },
    { ruta: 'xp.constanciaDiasMax', texto: 'Días de constancia que puntúan cada semana' },
    { ruta: 'xp.retos', texto: 'Reto o desafío', unidad: 'XP' },
    { ruta: 'evaluacion.equivalencia10', texto: 'Equivalencia orientativa de 1 a 10 en la vista del docente', tipo: 'bool', nuevo: true },
  ],
  tiempo: [
    { ruta: 'tiempo.umbral', texto: 'Umbral mínimo: desde aquí el día cuenta', unidad: 'min', alumno: true },
    { ruta: 'tiempo.tope', texto: 'Tope diario: el tiempo de más no suma', unidad: 'min', alumno: true },
    { ruta: 'tiempo.bloque', texto: 'Bloque sugerido antes de pausar', unidad: 'min', alumno: true, nuevo: true },
    { ruta: 'tiempo.sesionLarga', texto: 'Aviso de sesión larga', unidad: 'min', alumno: true, nuevo: true },
    { ruta: 'racha.descansosSemana', texto: 'Días de descanso por semana que no rompen la racha' },
  ],
  taller: [
    { ruta: 'colofonia.porXP', texto: 'XP por cada colofonia' },
    { ruta: 'taller.comodin', texto: 'Precio del comodín', unidad: 'colofonias', nuevo: true },
    { ruta: 'taller.comun', texto: 'Objetos comunes', unidad: 'colofonias', nuevo: true },
    { ruta: 'taller.especial', texto: 'Objetos especiales', unidad: 'colofonias', nuevo: true },
    { ruta: 'taller.temporada', texto: 'Objetos de temporada', unidad: 'colofonias', nuevo: true },
    { ruta: 'taller.comodinesMax', texto: 'Comodines que se pueden guardar' },
  ],
  insignias: [
    { ruta: 'constancia.diasMinimos', texto: 'Días de estudio para que una semana sea constante' },
    { ruta: 'constancia.umbralesSemanas', texto: 'Insignias de constancia: semanas', tipo: 'lista' },
    { ruta: 'repartido.sesionesMin', texto: 'Estudio repartido: sesiones al día', nuevo: true },
    { ruta: 'repartido.minutosSesionMin', texto: 'Estudio repartido: minutos de cada sesión', unidad: 'min', nuevo: true },
    { ruta: 'repartido.umbralesDias', texto: 'Insignias de estudio repartido: días', tipo: 'lista', nuevo: true },
  ],
  alertas: [
    { ruta: 'alertas.topeDiasSemana', texto: 'Días por encima del tope en una semana', nuevo: true },
    { ruta: 'alertas.horaInusualDesde', texto: 'Horas inusuales: desde las', unidad: 'h', nuevo: true },
    { ruta: 'alertas.horaInusualHasta', texto: 'Horas inusuales: hasta las', unidad: 'h', nuevo: true },
    { ruta: 'alertas.repetirSeguidas', texto: 'Misiones seguidas «a repetir»', nuevo: true },
    { ruta: 'alertas.repetirFactorUmbral', texto: '«Mucho tiempo»: veces el umbral diario en la semana', nuevo: true },
  ],
};

export function leer(obj, ruta) {
  return ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function fijar(obj, ruta, valor) {
  const partes = ruta.split('.');
  let o = obj;
  partes.slice(0, -1).forEach((k) => { o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {}; });
  o[partes[partes.length - 1]] = valor;
}

// El borrador guarda cada cambio con su ruta («xp.mision.lograda»: 25). Aquí se convierte en ajustes del curso y de tiempo.
export function construirBorrador(curso, borrador) {
  const parametros = {};
  const tiempo = {};
  let rangos = null;
  for (const [ruta, v] of Object.entries(borrador?.valores || {})) {
    if (ruta.startsWith('tiempo.')) tiempo[ruta.slice(7)] = v;
    else if (ruta.startsWith('rangos.')) {
      rangos = rangos || JSON.parse(JSON.stringify(fusionar(PARAMETROS_BASE, curso.parametros || {}).rangos));
      const [, i, k] = ruta.split('.');
      rangos[Number(i)][k] = v;
    } else fijar(parametros, ruta, v);
  }
  if (rangos) parametros.rangos = rangos;
  return { parametros, tiempo };
}

export function estadoParametros(ctx) {
  const ui = ctx.app.ui.param || {};
  const cursos = Object.values(ctx.cursos);
  const curso = ctx.cursos[ui.curso] || ctx.cursos[ctx.estado.alumnos[ctx.estado.alumnoActivo]?.curso] || cursos[0];
  const alumnos = Object.values(ctx.estado.alumnos).filter((a) => a.curso === curso.id).sort((x, y) => x.codigo.localeCompare(y.codigo));
  const alumno = ui.alcance && ui.alcance !== 'curso' ? alumnos.find((a) => a.codigo === ui.alcance) || null : null;
  const borrador = ui.borrador || { valores: {} };
  const { parametros, tiempo } = construirBorrador(curso, borrador);
  const cursoBorrador = { ...curso, parametros: fusionar(curso.parametros || {}, parametros), tiempo: alumno ? curso.tiempo : { ...(curso.tiempo || {}), ...tiempo } };
  const alumnoBorrador = alumno ? { ...alumno, tiempo: { ...(alumno.tiempo || {}), ...tiempo } } : null;
  const p = resolverParametros(cursoBorrador, alumnoBorrador);
  const pCurso = resolverParametros(curso, alumno ? { ...alumno, tiempo: null } : null);
  const cambios = Object.keys(borrador.valores || {}).length;
  return { curso, alumnos, alumno, borrador, p, pCurso, cambios };
}

export function erroresParametros(p) {
  const e = [];
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!(p.tiempo.umbral < p.tiempo.tope)) e.push('El umbral tiene que ser menor que el tope.');
  if (!(p.tiempo.bloque <= p.tiempo.sesionLarga)) e.push('El bloque sugerido no puede pasar del aviso de sesión larga.');
  const pct = p.rangos.map((r) => r.pct);
  if (pct.some((x, i) => i > 0 && !(x > pct[i - 1])) || pct[pct.length - 1] > 100) e.push('Los porcentajes de los rangos tienen que subir y no pasar del 100 %.');
  for (const h of [p.alertas.horaInusualDesde, p.alertas.horaInusualHasta]) if (!(num(h) && h >= 0 && h <= 23)) e.push('Las horas van de 0 a 23.');
  if (!(p.xp.criteriosMax >= 1)) e.push('Hay que valorar al menos un criterio por semana.');
  if (!(p.colofonia.porXP >= 1)) e.push('La colofonia necesita al menos 1 XP.');
  return [...new Set(e)];
}

function campo(est, def, deshabilitado) {
  const valor = leer(est.p, def.ruta);
  const base = def.ruta.startsWith('tiempo.') ? leer(est.pCurso, def.ruta) : leer(PARAMETROS_BASE, def.ruta);
  const id = `param-${def.ruta.replace(/\./g, '-')}`;
  const pista = def.ruta.startsWith('tiempo.')
    ? (est.alumno ? `Del curso: ${base}` : `Por la franja o el curso: ${leer(resolverParametros({ ...est.curso, tiempo: null }, null), def.ruta)}`)
    : `${def.nuevo ? 'Propuesta' : 'TFM'}: ${Array.isArray(base) ? base.join(', ') : typeof base === 'boolean' ? (base ? 'sí' : 'no') : base}`;
  let control;
  if (def.tipo === 'bool') {
    control = `<input id="${id}" type="checkbox" data-cambio="param" data-ruta="${def.ruta}" data-tipo="bool" ${valor ? 'checked' : ''} ${deshabilitado ? 'disabled' : ''}>`;
  } else if (def.tipo === 'lista') {
    control = `<input id="${id}" type="text" inputmode="numeric" value="${esc((valor || []).join(', '))}" data-cambio="param" data-ruta="${def.ruta}" data-tipo="lista" data-repintar ${deshabilitado ? 'disabled' : ''}>`;
  } else {
    control = `<input id="${id}" type="number" min="0" step="1" value="${esc(valor)}" data-cambio="param" data-ruta="${def.ruta}" data-tipo="numero" data-repintar ${deshabilitado ? 'disabled' : ''}>`;
  }
  return `<div class="param ${def.tipo === 'bool' ? 'param--bool' : ''}"><label for="${id}">${esc(def.texto)}${def.nuevo ? ' <span class="nuevo">nuevo</span>' : ''}</label>
    <div class="param__control">${control}${def.unidad ? `<span class="tenue pequeno">${esc(def.unidad)}</span>` : ''}</div><span class="pequeno tenue">${esc(pista)}</span></div>`;
}

function tablaRangos(est, deshabilitado) {
  const { p, curso, alumno } = est;
  const tri = trimestreDe(curso, ctxHoy(est));
  const semanas = alumno ? resumenTrimestre({ curso, alumno, p, hoy: ctxHoy(est), trimestreId: tri.id }).semanasActivas : tri.semanas;
  const umbrales = umbralesRango(semanas, p);
  return `<div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col">Rango</th><th scope="col">% del máximo</th><th scope="col" class="num">XP</th></tr></thead><tbody>
    ${umbrales.map((u, i) => `<tr><th scope="row"><span class="rango-celda">${emblemaRango(u.id, { tam: 22 })}${esc(u.nombre)}</span></th>
      <td>${i === 0 ? '0 %' : `<input aria-label="Porcentaje de ${esc(u.nombre)}" type="number" min="1" max="100" step="0.5" value="${u.pct}" data-cambio="param" data-ruta="rangos.${i}.pct" data-tipo="numero" data-repintar ${deshabilitado ? 'disabled' : ''}> %`}</td>
      <td class="num"><b>${u.xp}</b></td></tr>`).join('')}
  </tbody></table></div>
  <p class="pequeno tenue">Con ${semanas} semanas activas del ${esc(tri.nombre)} y un máximo de ${xpMaxSemana(p)} XP por semana. Las semanas en modo pausa no cuentan y los umbrales se recalculan solos.</p>`;
}

function ctxHoy(est) {
  return est.hoy;
}

export function vistaParametros(ctx) {
  const pestana = PESTANAS_PARAM.some(([id]) => id === ctx.ruta.parametro) ? ctx.ruta.parametro : (ctx.app.ui.param?.pestana || 'puntos');
  const est = { ...estadoParametros(ctx), hoy: ctx.hoy };
  const soloTiempo = !!est.alumno;
  const errores = erroresParametros(est.p);
  const cursos = Object.values(ctx.cursos);
  const deshabilitado = (def) => soloTiempo && !def.alumno;
  const simulador = pestana === 'simulador';
  const campos = simulador ? '' : CAMPOS[pestana].map((d) => campo(est, d, deshabilitado(d))).join('');
  return `${cabeceraDocente({ titulo: 'Parámetros', sub: 'Los valores del TFM vienen por defecto. Los marcados como «nuevo» son propuestas del prototipo.' })}
    <div class="fila fila--envuelve param-alcance">
      <div class="campo campo--linea"><label for="param-curso">Curso</label><select id="param-curso" data-cambio="param-curso">${cursos.map((c) => `<option value="${esc(c.id)}" ${c.id === est.curso.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
      <div class="campo campo--linea"><label for="param-alcance">Aplicar a</label><select id="param-alcance" data-cambio="param-alcance">
        <option value="curso" ${!est.alumno ? 'selected' : ''}>Todo el curso</option>
        ${est.alumnos.map((a) => `<option value="${esc(a.codigo)}" ${est.alumno?.codigo === a.codigo ? 'selected' : ''}>Solo ${esc(a.codigo)}</option>`).join('')}</select></div>
    </div>
    ${pestanas(PESTANAS_PARAM.map(([id, texto]) => [`#/docente/parametros/${id}`, texto, id]), pestana, { etiqueta: 'Grupos de parámetros' })}
    ${soloTiempo && pestana !== 'tiempo' && !simulador ? `<p class="tarjeta tarjeta--aviso pequeno">Para un alumno concreto solo se ajusta el tiempo. Elige «Todo el curso» para cambiar el resto, o ve a <a href="#/docente/parametros/tiempo">Tiempo</a>.</p>` : ''}
    ${simulador ? vistaSimulador(est, ctx) : `<section class="tarjeta">
      <div class="params">${campos}</div>
      ${pestana === 'puntos' ? tablaRangos(est, soloTiempo) : ''}
      ${pestana === 'tiempo' ? `<p class="pequeno tenue">${est.alumno ? `Solo para ${esc(est.alumno.codigo)}: si dejas un valor como el del curso, se usa el del curso.` : `Franja ${esc(est.p.franja.nombre)}. En enseñanzas profesionales, el umbral y el tope salen del curso (${est.curso.identificacion?.curso || '—'}.º).`}</p>` : ''}
      ${pestana === 'puntos' && est.p.evaluacion?.equivalencia10 ? `<p class="pequeno tenue">Equivalencia: media global de 1 a 4 × 2,5. Por ejemplo, una media de 3 equivale a ${decimal(7.5)}. El alumno nunca la ve.</p>` : ''}
    </section>`}
    ${errores.length ? `<div class="tarjeta tarjeta--aviso pequeno"><b>Revisa antes de guardar</b><ul>${errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="botones botones--fin">
      <button type="button" class="boton boton--claro" data-accion="param-restablecer">${est.alumno ? `Usar los valores del curso para ${esc(est.alumno.codigo)}` : 'Volver a los valores del TFM'}</button>
      <button type="button" class="boton boton--secundario" data-accion="param-descartar" ${est.cambios ? '' : 'disabled'}>Descartar</button>
      <button type="button" class="boton boton--teal" data-accion="param-guardar" ${est.cambios && !errores.length ? '' : 'disabled'}>Guardar cambios${est.cambios ? ` (${est.cambios})` : ''}</button>
    </div>`;
}
