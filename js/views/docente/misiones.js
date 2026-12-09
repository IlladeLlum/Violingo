// Docente: pactar la misión de la semana con cada alumno, desde el banco del curso.
import { esc, barra } from '../../ui/componentes.js';
import { semanaPorClave, semanaDelCurso, semanasDeTrimestre, trimestreDe, temporadaDe } from '../../engine/calendario.js';
import { sumarDias, fechaCorta } from '../../engine/fechas.js';
import { coberturaBloques, criteriosSinMision, udsDeCriterio } from '../../engine/evaluacion.js';
import { resolverParametros } from '../../engine/parametros.js';
import { listaY } from '../../engine/texto.js';
import { ESTADOS_MISION } from '../../contexto.js';
import { cabeceraDocente, nombreCursoCorto, selectorCurso } from './comun.js';
import { filtroDe } from './grupo.js';

const copia = (x) => JSON.parse(JSON.stringify(x));

export function plantillaMision(semana) {
  return { id: `${semana.clave}-pactada`, titulo: '', objetivos: ['', ''], logradaSi: '', criterios: [], uds: [], minutosDia: 30, dias: 5, estrategia: '', pregunta: '', insignias: [] };
}

// Lo que se está editando: el borrador guardado, la misión ya enviada o la del banco.
export function misionEnEdicion(curso, alumno, semana) {
  const r = alumno.semanas?.[semana.clave] || {};
  if (r.borradorMision) return { mision: r.borradorMision, origen: 'borrador' };
  if (r.misionPropia) return { mision: copia(r.misionPropia), origen: 'enviada' };
  const banco = (curso.misiones || []).find((m) => m.id === (r.mision || semana.clave));
  return { mision: banco ? { ...copia(banco), base: banco.id, id: `${semana.clave}-pactada` } : plantillaMision(semana), origen: banco ? 'banco' : 'vacia' };
}

export function semanaObjetivo(curso, ficha, clave) {
  const pedida = clave && semanaPorClave(curso, clave);
  if (pedida) return pedida;
  const actual = ficha.semana;
  if (!actual) return semanasDeTrimestre(ficha.trimestre)[0];
  return semanaDelCurso(curso, sumarDias(actual.fin, 1)) || actual;
}

function estadoSemana(r = {}) {
  if (r.validada) return ESTADOS_MISION[r.estado] || 'Validada';
  if (r.enviada) return 'Por valorar';
  if (r.misionPropia) return 'Pactada';
  if (r.borradorMision) return 'Borrador';
  return '';
}

function nombreTrimestre(curso, id) {
  return curso.calendario.trimestres.find((t) => t.id === id)?.nombre || id;
}

export function vistaMisiones(ctx) {
  const filtro = filtroDe(ctx);
  const fichas = ctx.fichas.filter((f) => filtro === 'todos' || f.curso.id === filtro);
  const codigo = ctx.ruta.parametro || ctx.app.ui.misionAlumno || fichas[0]?.alumno.codigo;
  const ficha = ctx.fichas.find((f) => f.alumno.codigo === codigo) || fichas[0];
  if (!ficha) return `${cabeceraDocente({ titulo: 'Pactar la misión' })}<p>No hay alumnado.</p>`;
  const { alumno: a, curso } = ficha;
  const p = resolverParametros(curso, a);
  const semana = semanaObjetivo(curso, ficha, ctx.ruta.extra[0]);
  const trimestre = trimestreDe(curso, semana.inicio);
  const temporada = temporadaDe(curso, semana);
  const { mision: m, origen } = misionEnEdicion(curso, a, semana);
  const r = a.semanas?.[semana.clave] || {};
  const base = `data-codigo="${esc(a.codigo)}" data-semana="${esc(semana.clave)}"`;
  const max = p.xp.criteriosMax;

  // Semanas que se pueden pactar: la actual (si no está validada) y las tres siguientes.
  const opciones = [];
  let s = ficha.semana || semana;
  for (let i = 0; i < 4 && s; i++) {
    if (!(i === 0 && a.semanas?.[s.clave]?.validada)) opciones.push(s);
    s = semanaDelCurso(curso, sumarDias(s.fin, 1));
  }
  if (!opciones.some((x) => x.clave === semana.clave)) opciones.unshift(semana);

  const alumnos = `<div class="chips chips--alumnos" role="list" aria-label="Alumnado">${fichas.map((f) =>
    `<a role="listitem" class="chip ${f.alumno.codigo === a.codigo ? 'chip--activo' : ''}" href="#/docente/misiones/${esc(f.alumno.codigo)}" ${f.alumno.codigo === a.codigo ? 'aria-current="true"' : ''}>${esc(f.alumno.codigo)}</a>`).join('')}</div>`;

  const banco = semanasDeTrimestre(trimestre).map((sm) => {
    const bm = (curso.misiones || []).find((x) => x.id === sm.clave);
    const est = estadoSemana(a.semanas?.[sm.clave]);
    const actual = sm.clave === semana.clave;
    return `<li class="banco__item ${actual ? 'banco__item--actual' : ''}">
      <span><b>${sm.numero}</b> · ${esc(bm?.titulo || 'Sin misión en el banco')}${est ? ` <span class="tenue">· ${esc(est.toLowerCase())}</span>` : ''}</span>
      ${bm ? `<button type="button" class="enlace pequeno" data-accion="mision-usar" ${base} data-id="${esc(bm.id)}">Usar</button>` : ''}</li>`;
  }).join('');

  const criterios = (curso.rubrica?.bloques || []).map((b) => `<fieldset class="grupo-checks"><legend>${esc(b.nombre)}</legend>${b.criterios.map((c) => {
    const marcado = (m.criterios || []).includes(c.id);
    const lleno = !marcado && (m.criterios || []).length >= max;
    return `<label class="check ${lleno ? 'check--off' : ''}"><input type="checkbox" data-cambio="mision-lista" data-campo="criterios" data-valor="${esc(c.id)}" ${base} ${marcado ? 'checked' : ''} ${lleno ? 'disabled' : ''}> ${esc(c.codigo)} · ${esc(c.nombre)}</label>`;
  }).join('')}</fieldset>`).join('');

  const uds = (curso.uds || []).map((u) => `<label class="check"><input type="checkbox" data-cambio="mision-lista" data-campo="uds" data-valor="${esc(u.id)}" ${base} ${(m.uds || []).includes(u.id) ? 'checked' : ''}> ${esc(u.id)} · ${esc(u.titulo)}</label>`).join('');
  const insignias = (curso.insignias || []).filter((i) => i.tipo === 'dominio').map((i) => `<label class="check"><input type="checkbox" data-cambio="mision-lista" data-campo="insignias" data-valor="${esc(i.id)}" ${base} ${(m.insignias || []).includes(i.id) ? 'checked' : ''}> ${esc(i.nombre)}</label>`).join('');

  const propuestas = (a.propuestas || []).filter((x) => x.tipo === 'mision' && !['aceptada', 'ajustada'].includes(x.estado));
  const cob = coberturaBloques({ curso, alumno: a, trimestre, semanaObjetivo: semana, borrador: m });
  const retrasados = cob.bloques.filter((b) => b.retrasado);
  const sinMision = criteriosSinMision(curso, trimestre);
  const recordatorios = sinMision.map((c) => {
    const motivo = udsDeCriterio(curso, c.id)
      .map((u) => {
        const t = Object.entries(u.trimestres || {}).find(([, rol]) => rol === 'principal')?.[0];
        return t && t !== trimestre.id ? `la ${u.id} empieza en el ${nombreTrimestre(curso, t)}` : null;
      }).find(Boolean);
    return `<li>${esc(c.codigo)} · ${esc(c.nombre)}${motivo ? `: ${esc(motivo)}` : ''}.</li>`;
  }).join('');

  const objetivos = (m.objetivos || []).map((o, i) => `<div class="campo campo--con-boton"><label for="obj-${i}">Objetivo ${i + 1}</label>
      <div class="fila"><input id="obj-${i}" type="text" value="${esc(o)}" data-cambio="mision-campo" data-campo="objetivos" data-i="${i}" ${base}>
      ${(m.objetivos || []).length > 1 ? `<button type="button" class="boton boton--claro boton--mini" data-accion="mision-objetivo-quitar" data-i="${i}" ${base} aria-label="Quitar el objetivo ${i + 1}">×</button>` : ''}</div></div>`).join('');

  const textoOrigen = {
    borrador: 'Borrador sin enviar',
    enviada: r.pactadaEn ? `Enviada el ${fechaCorta(r.pactadaEn)}` : 'Enviada',
    banco: 'Propuesta del banco, sin cambios',
    vacia: 'Misión nueva',
  }[origen];

  return `${cabeceraDocente({
    titulo: 'Pactar la misión',
    sub: `${esc(a.codigo)} · semana ${semana.numero}${temporada ? ` · temporada «${esc(temporada.nombre)}»` : ''} · desde el banco de ${esc(nombreCursoCorto(curso))}`,
    derecha: `${selectorCurso(ctx, { valor: filtro })}<div class="campo campo--linea"><label for="mision-semana">Semana</label><select id="mision-semana" data-cambio="mision-semana" data-codigo="${esc(a.codigo)}">${opciones.map((x) => `<option value="${x.clave}" ${x.clave === semana.clave ? 'selected' : ''}>Semana ${x.numero}${x.clave === ficha.semana?.clave ? ' (en curso)' : ''}</option>`).join('')}</select></div>`,
  })}
    ${alumnos}
    <div class="rejilla-mision">
      <section class="tarjeta banco"><span class="etiqueta etiqueta--teal">Banco del ${esc(trimestre.nombre)}</span><ol class="lista-limpia">${banco}</ol></section>
      <section class="tarjeta pila">
        <div class="fila"><span class="etiqueta etiqueta--teal">Misión de la semana ${semana.numero}</span><span class="chip ${origen === 'enviada' ? 'chip--teal' : origen === 'borrador' ? 'chip--ambar' : 'chip--gris'}">${esc(textoOrigen)}</span></div>
        <div class="campo"><label for="mision-titulo">Título</label><input id="mision-titulo" type="text" value="${esc(m.titulo)}" data-cambio="mision-campo" data-campo="titulo" ${base}></div>
        ${objetivos}
        ${(m.objetivos || []).length < 3 ? `<button type="button" class="enlace pequeno" data-accion="mision-objetivo-anadir" ${base}>+ Añadir un objetivo</button>` : ''}
        <div class="campo"><label for="mision-lograda">Lograda si</label><textarea id="mision-lograda" data-cambio="mision-campo" data-campo="logradaSi" ${base}>${esc(m.logradaSi)}</textarea></div>
        <div class="campo"><span class="etiqueta">Criterios que se valoran · ${(m.criterios || []).length} de ${max}</span>${criterios}</div>
        ${uds ? `<details class="desplegable"><summary>Unidades didácticas (${(m.uds || []).length})</summary><div class="grupo-checks">${uds}</div></details>` : ''}
        <div class="rejilla-2">
          <div class="campo"><label for="mision-minutos">Minutos al día (orientativo)</label><input id="mision-minutos" type="number" min="5" max="240" value="${esc(m.minutosDia ?? '')}" data-cambio="mision-campo" data-campo="minutosDia" data-numero ${base}></div>
          <div class="campo"><label for="mision-dias">Días a la semana</label><input id="mision-dias" type="number" min="1" max="7" value="${esc(m.dias ?? '')}" data-cambio="mision-campo" data-campo="dias" data-numero ${base}></div>
        </div>
        <div class="campo"><label for="mision-estrategia">Estrategia sugerida</label><textarea id="mision-estrategia" data-cambio="mision-campo" data-campo="estrategia" ${base}>${esc(m.estrategia)}</textarea></div>
        <div class="campo"><label for="mision-pregunta">Pregunta para la reflexión</label><input id="mision-pregunta" type="text" value="${esc(m.pregunta)}" data-cambio="mision-campo" data-campo="pregunta" ${base}></div>
        ${insignias ? `<details class="desplegable"><summary>Insignias que trabaja (${(m.insignias || []).length})</summary><div class="grupo-checks">${insignias}</div></details>` : ''}
        ${propuestas.map((x) => `<div class="propuesta"><span class="pequeno"><b>Propuesta del alumno</b> · «${esc(x.texto)}»</span>
          <div class="botones-linea"><button type="button" class="boton boton--teal boton--mini" data-accion="propuesta-aceptar" data-id="${esc(x.id || '')}" data-texto="${esc(x.texto)}" ${base}>Aceptar</button>
          <button type="button" class="boton boton--claro boton--mini" data-accion="propuesta-ajustar" data-id="${esc(x.id || '')}" data-texto="${esc(x.texto)}" ${base}>Ajustar</button></div></div>`).join('')}
        <div class="botones">
          <button type="button" class="boton boton--secundario boton--teal-borde" data-accion="mision-guardar" ${base}>Guardar borrador</button>
          <button type="button" class="boton boton--teal" data-accion="mision-enviar" ${base}>Enviar a ${esc(a.codigo)}</button>
        </div>
      </section>
      <section class="tarjeta pila">
        <span class="etiqueta etiqueta--teal">Valoraciones del trimestre, con esta misión</span>
        ${cob.bloques.map((b) => `<div class="pila pila--apretada"><div class="fila pequeno"><span>${esc(b.nombre)}</span><b>${b.hecho} de ${b.plan}</b></div>${barra(b.plan ? (b.hecho / b.plan) * 100 : 0, { clase: `barra--teal ${b.retrasado ? 'barra--retraso' : ''}`, etiqueta: b.nombre })}</div>`).join('')}
        <p class="pequeno tenue">Veces que se valora cada bloque hasta esta semana, frente a las del banco del trimestre.</p>
        ${retrasados.map((b) => `<p class="pequeno aviso-texto">El bloque «${esc(b.nombre)}» va por detrás${b.despues.length ? `; las semanas ${esc(listaY(b.despues))} del banco lo compensan` : '; conviene incluirlo en las próximas misiones'}.</p>`).join('')}
        ${recordatorios ? `<div class="tarjeta tarjeta--aviso pequeno"><b>Recuerda: no se valoran este trimestre</b><ul class="lista-limpia">${recordatorios}</ul></div>` : ''}
      </section>
    </div>`;
}
