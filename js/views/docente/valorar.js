// Docente: validar la grabación y valorar los criterios de la misión.
import { esc, minutosTexto, tiraSemana, chip } from '../../ui/componentes.js';
import { iconoInsignia } from '../../ui/iconos.js';
import { semanaPorClave } from '../../engine/calendario.js';
import { resumenSemana } from '../../engine/estudio.js';
import { xpSemana } from '../../engine/puntos.js';
import { resolverParametros } from '../../engine/parametros.js';
import { letraDia } from '../../engine/fechas.js';
import { misionDe, criterio, ESTADOS_MISION } from '../../contexto.js';
import { leerGrabacion } from '../../grabadora.js';
import { cabeceraDocente } from './comun.js';

export function itemValorar(ctx) {
  const { parametro: codigo, extra } = ctx.ruta;
  const cola = ctx.porValorar;
  let item = null;
  if (codigo && extra[0]) {
    const alumno = ctx.estado.alumnos[codigo];
    const curso = alumno && ctx.cursos[alumno.curso];
    const semana = curso && semanaPorClave(curso, extra[0]);
    if (semana) item = { alumno, curso, semana, clave: semana.clave, registro: alumno.semanas?.[semana.clave] || {} };
  }
  if (!item) item = cola[0] || null;
  const indice = item ? cola.findIndex((x) => x.alumno.codigo === item.alumno.codigo && x.clave === item.clave) : -1;
  return { item, cola, indice };
}

export function claveValorar(item) {
  return `${item.alumno.codigo}|${item.clave}`;
}

export function borradorValoracion(app, item) {
  const k = claveValorar(item);
  if (!app.ui.valorar[k]) {
    const r = item.registro || {};
    app.ui.valorar[k] = {
      valoracion: { ...(r.valoracion || {}) }, estado: r.estado || null, comentario: r.comentario || '', insignias: [...(r.insigniasConcedidas || [])],
    };
  }
  return app.ui.valorar[k];
}

// Para qué cuenta una insignia: nivel de la Liga y mínimos exigibles.
export function usoInsignia(curso, id) {
  const partes = [];
  const nivel = Object.entries(curso.liga?.niveles || {}).find(([, ids]) => ids.includes(id));
  if (nivel) partes.push(`cuenta para el nivel ${nivel[0]} de la Liga`);
  const minimos = (curso.minimos || []).filter((m) => (m.insignias || []).includes(id));
  if (minimos.length) partes.push(`${nivel ? 'y ' : 'cuenta '}para el mínimo «${minimos.map((m) => m.texto).join('», «')}»`);
  return partes.join(' ');
}

function enlaceCola(cola, i, texto) {
  const x = cola[i];
  return x ? `<a href="#/docente/valorar/${esc(x.alumno.codigo)}/${esc(x.clave)}">${texto}</a>` : `<span class="tenue">${texto}</span>`;
}

export function vistaValorar(ctx) {
  const { item, cola, indice } = itemValorar(ctx);
  if (!item) {
    return `${cabeceraDocente({ titulo: 'Validar y valorar' })}
      <section class="tarjeta"><b>No hay entregas por valorar.</b><p class="pequeno">Cuando el alumnado envíe la misión de la semana aparecerá aquí. También puedes valorar cualquier semana desde la ficha de cada alumno.</p>
      <a class="boton boton--teal" href="#/docente/grupo">Volver al grupo</a></section>`;
  }
  const { alumno: a, curso, semana: s } = item;
  const r = item.registro;
  const p = resolverParametros(curso, a);
  const mision = misionDe(curso, s, r);
  const b = borradorValoracion(ctx.app, item);
  const k = claveValorar(item);
  const criterios = (mision?.criterios || []).slice(0, p.xp.criteriosMax).map((id) => criterio(curso, id));
  const res = resumenSemana(a.sesiones || [], s, p, a.pausas);
  const auto = r.autoevaluacion || {};
  const xp = xpSemana({ registroSemana: { ...r, validada: true, valoracion: b.valoracion, estado: b.estado }, resumen: res, p });
  const listo = criterios.every((c) => b.valoracion[c.id]) && b.estado;
  const g = r.grabacion || {};
  const entregada = r.enviadaEn ? new Date(r.enviadaEn).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }) : null;
  const dadas = new Set((a.insignias || []).map((x) => x.id));
  const sugeridas = [...new Set([...(mision?.insignias || []), ...b.insignias])]
    .map((id) => (curso.insignias || []).find((i) => i.id === id)).filter(Boolean);
  const otras = (curso.insignias || []).filter((i) => i.tipo !== 'hito' && !dadas.has(i.id) && !sugeridas.some((x) => x.id === i.id));
  const banco = ctx.estado.docente?.comentarios || [];
  const nav = cola.length && indice >= 0
    ? `<div class="paginador">${enlaceCola(cola, indice - 1, '‹ Anterior')}<span>${indice + 1} de ${cola.length}</span>${enlaceCola(cola, indice + 1, 'Siguiente ›')}</div>`
    : cola.length ? `<a class="pequeno" href="#/docente/valorar">Ir a la cola (${cola.length})</a>` : '';

  const tarjetaCriterio = (c) => {
    const v = b.valoracion[c.id];
    let botones = '';
    for (let n = 1; n <= 4; n++) {
      botones += `<button type="button" data-accion="val-criterio" data-clave="${esc(k)}" data-criterio="${esc(c.id)}" data-valor="${n}" aria-pressed="${v === n}" aria-label="${esc(c.codigo)}: ${n}">${n}</button>`;
    }
    const desc = v ? c.descriptores?.[v] : '';
    return `<div class="criterio-val">
      <div class="fila fila--arriba"><b>${esc(c.codigo)} · ${esc(c.nombre)}</b>
        <button type="button" class="enlace pequeno" data-accion="ver-descriptores" data-curso="${esc(curso.id)}" data-criterio="${esc(c.id)}">Descriptores</button></div>
      <span class="pequeno tenue">${esc(c.bloque?.nombre || '')}${auto[c.id] ? ` · el alumno puso ${auto[c.id]}` : ''}</span>
      <span class="escala-1a4 escala-1a4--teal" role="group" aria-label="${esc(c.nombre)}">${botones}</span>
      ${v ? `<span class="pequeno">${desc ? esc(desc) : '<span class="tenue">Descriptor pendiente en el archivo del curso.</span>'}</span>` : ''}
    </div>`;
  };

  return `${cabeceraDocente({
    titulo: 'Validar y valorar',
    sub: `<a href="#/docente/alumno/${esc(a.codigo)}">${esc(a.codigo)}</a> · semana ${s.numero} · «${esc(mision?.titulo || 'Sin misión')}»${entregada ? ` · entregada el ${esc(entregada)}` : ''}`,
    derecha: nav,
  })}
    ${r.validada ? `<section class="tarjeta tarjeta--aviso pequeno">Esta semana ya está validada. Si cambias algo y vuelves a guardar, se actualizan sus puntos.</section>` : ''}
    <div class="rejilla-docente rejilla-docente--2">
      <div class="pila">
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Grabación</span>
          <audio controls hidden data-audio-valorar="${esc(`${a.codigo}-${s.clave}`)}"></audio>
          <p class="pequeno" data-sin-audio>${g.classroom || g.entregada ? 'Entregada en el Classroom del centro: escúchala allí. Violingo no guarda grabaciones del alumnado.' : 'Sin grabación entregada.'}</p>
        </section>
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Reflexión del alumno</span>
          <div class="pequeno"><b>¿Qué ha mejorado?</b><p>${esc(r.reflexion?.mejora || '—')}</p></div>
          <div class="pequeno"><b>¿Qué te falta todavía?</b><p>${esc(r.reflexion?.falta || '—')}</p></div>
        </section>
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Registro de la semana</span>
          <div class="rejilla-3">
            <div class="dato">Días de estudio<b>${res.diasEstudio}</b></div>
            <div class="dato">Tiempo total<b>${minutosTexto(res.minutosReales)}</b></div>
            <div class="dato">Autoevaluación<b>${criterios.map((c) => auto[c.id] || '–').join(' · ') || '—'}</b></div>
          </div>
          ${tiraSemana(res, { letra: letraDia })}
          ${p.franja.familiaConfirma ? (r.confirmadoFamilia ? chip('Registro confirmado por la familia', 'teal') : chip('La familia aún no ha confirmado el registro', 'ambar')) : ''}
        </section>
      </div>
      <div class="pila">
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Criterios de la misión</span>
          ${criterios.length ? criterios.map(tarjetaCriterio).join('') : '<p class="pequeno">Esta misión no tiene criterios.</p>'}
        </section>
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Misión y comentario</span>
          <div class="segmentado segmentado--ancho" role="group" aria-label="Estado de la misión">
            ${['lograda', 'progreso', 'repetir'].map((e) => `<button type="button" data-accion="val-estado" data-clave="${esc(k)}" data-estado="${e}" aria-pressed="${b.estado === e}">${ESTADOS_MISION[e]} · ${p.xp.mision[e]}</button>`).join('')}
          </div>
          ${mision?.logradaSi ? `<p class="pequeno tenue"><b>Lograda si:</b> ${esc(mision.logradaSi)}</p>` : ''}
          <div class="chips" aria-label="Banco de comentarios">${banco.map((t, i) => `<button type="button" class="chip chip--boton" data-accion="val-banco" data-clave="${esc(k)}" data-i="${i}">${esc(t)}</button>`).join('')}</div>
          <div class="campo"><label for="val-comentario">Comentario para el alumno</label><textarea id="val-comentario" data-cambio="val-comentario" data-clave="${esc(k)}">${esc(b.comentario)}</textarea></div>
          <button type="button" class="enlace pequeno" data-accion="banco-guardar" data-clave="${esc(k)}">Guardar este comentario en el banco</button>
        </section>
        <section class="tarjeta"><span class="etiqueta etiqueta--teal">Insignias de dominio</span>
          ${sugeridas.length ? sugeridas.map((i) => {
            const ya = dadas.has(i.id) && !b.insignias.includes(i.id);
            const marcada = b.insignias.includes(i.id);
            return `<div class="fila insignia-val">${iconoInsignia({ ...i, obtenida: ya || marcada }, { tam: 44 })}
              <span class="pequeno"><b>${esc(i.nombre)}</b><br><span class="tenue">${esc(usoInsignia(curso, i.id) || i.descripcion || '')}</span></span>
              ${ya ? chip('Ya la tiene', 'teal') : `<button type="button" class="boton boton--mini ${marcada ? 'boton--teal' : 'boton--claro'}" data-accion="val-insignia" data-clave="${esc(k)}" data-id="${esc(i.id)}" aria-pressed="${marcada}">${marcada ? 'Se concede' : 'Conceder'}</button>`}
            </div>`;
          }).join('') : '<p class="pequeno tenue">Esta misión no enlaza ninguna insignia.</p>'}
          ${otras.length ? `<div class="campo"><label for="val-otra">Conceder otra insignia</label><select id="val-otra" data-cambio="val-insignia-otra" data-clave="${esc(k)}"><option value="">Elige una insignia…</option>${otras.map((i) => `<option value="${esc(i.id)}">${esc(i.nombre)}</option>`).join('')}</select></div>` : ''}
        </section>
        <section class="tarjeta tarjeta--teal">
          <p class="xp-resumen">Evaluación ${xp.evaluacion} · misión ${xp.mision} · constancia ${xp.constancia} · reto ${xp.retos} = <b>${xp.total} XP</b></p>
          <button type="button" class="boton boton--teal boton--bloque" data-accion="valorar-guardar" data-codigo="${esc(a.codigo)}" data-semana="${esc(s.clave)}" ${listo ? '' : 'disabled'}>Guardar y enviar</button>
          ${listo ? '' : '<p class="pequeno tenue">Para guardar: valora todos los criterios y elige el estado de la misión.</p>'}
        </section>
      </div>
    </div>`;
}

export async function montarValorar(ctx, raiz) {
  const audio = raiz.querySelector('[data-audio-valorar]');
  if (!audio) return;
  const blob = await leerGrabacion(audio.dataset.audioValorar);
  if (!blob) return;
  audio.src = URL.createObjectURL(blob);
  audio.hidden = false;
  const texto = raiz.querySelector('[data-sin-audio]');
  if (texto) texto.textContent = 'Grabación hecha en este dispositivo (demostración).';
}
