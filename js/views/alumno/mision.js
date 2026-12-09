// Misión de la semana y pantalla de grabar y reflexionar.
import { esc, cabecera, escala1a4 } from '../../ui/componentes.js';
import { iconoNav } from '../../ui/iconos.js';
import { criterio } from '../../contexto.js';
import { puedeGrabar, grabando } from '../../grabadora.js';

function udsTexto(ctx, ids = []) {
  return ids.map((id) => {
    const ud = (ctx.curso.uds || []).find((u) => u.id === id);
    return ud ? `${ud.id} · ${ud.titulo}` : id;
  });
}

function niveles(ctx, c) {
  const niv = ctx.curso.rubrica.niveles || [];
  const filas = [4, 3, 2, 1].map((v) => {
    const n = niv.find((x) => x.valor === v);
    const d = c.descriptores?.[v];
    return `<li><b>${v} · ${esc(n?.nombre || '')}</b>${d ? ` · ${esc(d)}` : ' · <span class="tenue">descriptor pendiente</span>'}</li>`;
  }).join('');
  return `<ul class="lista-limpia pequeno" style="gap:6px;margin-top:6px">${filas}</ul>`;
}

export function vistaMision(ctx) {
  const m = ctx.mision;
  const volver = { href: '#/alumno/inicio', texto: 'Inicio' };
  if (!m) {
    return `${cabecera({ titulo: 'Misión de la semana', volver })}
      <section class="tarjeta"><p>Tu docente todavía no ha pactado la misión de esta semana. Mientras, sigue con tu plan de estudio.</p></section>`;
  }
  const sub = `Semana ${ctx.semana.numero}${ctx.temporada ? ` · temporada de ${ctx.temporada.nombre.toLowerCase()}` : ''}`;
  const criterios = m.criterios.slice(0, ctx.p.xp.criteriosMax).map((id) => {
    const c = criterio(ctx.curso, id);
    return `<details class="pequeno"><summary><b>${esc(c.codigo)} · ${esc(c.nombre)}</b> <span class="tenue">· ${esc(c.bloque?.nombre || '')}</span></summary>${niveles(ctx, c)}</details>`;
  }).join('');
  const propuesta = (ctx.alumno.propuestas || []).find((x) => x.semana === ctx.semana.clave && x.tipo === 'mision');
  const puedeProponer = ctx.p.franja.objetivosMision >= 3;
  return `${cabecera({ titulo: m.titulo, sub, volver })}
    <section class="tarjeta"><div class="etiqueta">${m.objetivos.length > 1 ? 'Objetivos' : 'Objetivo'}</div>
      <ul class="lista-limpia">${m.objetivos.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></section>
    <section class="tarjeta"><div class="etiqueta">Lograda si</div><p>${esc(m.logradaSi)}</p></section>
    <section class="tarjeta"><div class="etiqueta">Criterios que se valoran</div>${criterios}</section>
    ${m.estrategia ? `<section class="tarjeta"><div class="etiqueta">Estrategia sugerida</div><p>${esc(m.estrategia)}</p></section>` : ''}
    <div class="chips"><span class="chip">${m.minutosDia} min al día · ${m.dias || 5} días</span>${udsTexto(ctx, m.uds).map((u) => `<span class="chip chip--teal">${esc(u)}</span>`).join('')}</div>
    ${propuesta ? `<section class="tarjeta tarjeta--aviso pequeno"><b>Tu propuesta</b>«${esc(propuesta.texto)}» · pendiente de tu docente</section>` : ''}
    <div class="botones">
      ${puedeProponer ? '<button type="button" class="boton boton--secundario" data-accion="abrir-propuesta">Proponer un cambio</button>' : ''}
      <a class="boton" href="#/alumno/estudiar">Empezar a estudiar</a>
    </div>
    <a class="boton boton--secundario boton--bloque" href="#/alumno/grabar">Grabar y reflexionar</a>`;
}

export function vistaGrabar(ctx) {
  const m = ctx.mision;
  const volver = { href: '#/alumno/mision', texto: 'Misión' };
  if (!m) return `${cabecera({ titulo: 'Grabar y reflexionar', volver })}<section class="tarjeta"><p>No hay misión esta semana.</p></section>`;
  const r = ctx.registro;
  const g = r.grabacion || {};
  const auto = r.autoevaluacion || {};
  const reflexion = r.reflexion || {};
  const enviada = !!r.enviada;
  const real = ctx.estado.modo === 'real';
  const soporte = puedeGrabar();
  const grabacion = `<section class="tarjeta">
    <div class="etiqueta">Grabación de la misión</div>
    ${grabando()
      ? `<div class="fila"><button type="button" class="boton boton--ambar" data-accion="grabar-parar">${iconoNav('parar', 18)} Parar</button><span class="pequeno" aria-live="polite">Grabando…</span></div>`
      : `<div class="fila" style="justify-content:flex-start">
          ${soporte ? `<button type="button" class="boton" data-accion="grabar-iniciar" ${enviada ? 'disabled' : ''}>${iconoNav('grabar', 18)} ${g.local ? 'Repetir' : 'Grabar'}</button>` : '<p class="pequeno tenue">Este navegador no permite grabar.</p>'}
          ${g.local ? `<span class="pequeno"><b>Grabada</b> · ${g.segundos || 0} s</span>` : ''}
        </div>`}
    ${g.local ? '<audio controls data-audio-grabacion style="width:100%"></audio>' : ''}
    <p class="pequeno tenue">${real ? 'En la prueba real, la grabación va por el Classroom del centro.' : 'La grabación de prueba se queda en este dispositivo.'}</p>
    <label class="interruptor pequeno"><span>La he subido a Classroom</span><input type="checkbox" data-cambio="classroom" ${g.classroom ? 'checked' : ''} ${enviada ? 'disabled' : ''}></label>
  </section>`;

  const campos = `<section class="tarjeta">
    <div class="campo"><label for="refl-mejora">¿Qué ha mejorado esta semana?</label><textarea id="refl-mejora" data-cambio="reflexion" data-campo="mejora" ${enviada ? 'disabled' : ''}>${esc(reflexion.mejora || '')}</textarea></div>
    <div class="campo"><label for="refl-falta">¿Qué te falta todavía?</label><textarea id="refl-falta" data-cambio="reflexion" data-campo="falta" ${enviada ? 'disabled' : ''}>${esc(reflexion.falta || '')}</textarea></div>
    ${m.pregunta ? `<div class="campo"><label for="refl-pregunta">${esc(m.pregunta)}</label><textarea id="refl-pregunta" data-cambio="reflexion" data-campo="pregunta" ${enviada ? 'disabled' : ''}>${esc(reflexion.pregunta || '')}</textarea></div>` : ''}
  </section>`;

  const autoeval = ctx.p.franja.reflexion === 'rubrica'
    ? `<section class="tarjeta"><div class="etiqueta">Tu autoevaluación con la rúbrica, de 1 a 4</div>
      ${m.criterios.slice(0, ctx.p.xp.criteriosMax).map((id) => {
        const c = criterio(ctx.curso, id);
        const v = auto[id] || 0;
        const desc = v ? c.descriptores?.[v] : '';
        return `<div class="pila"><div class="fila pequeno"><span>${esc(c.codigo)} · ${esc(c.corto || c.nombre)}</span>${enviada ? `<b>${v || '-'}</b>` : escala1a4({ accion: 'autoevaluar', criterio: id, valor: v, etiqueta: c.nombre })}</div>
          ${desc ? `<p class="pequeno tenue">${esc(desc)}</p>` : ''}</div>`;
      }).join('')}</section>`
    : '';

  const listo = (g.local || g.classroom) && (reflexion.mejora || '').trim() && (ctx.p.franja.reflexion !== 'rubrica' || m.criterios.slice(0, 3).every((id) => auto[id]));
  let pie;
  if (r.validada) {
    pie = `<section class="tarjeta tarjeta--consejo"><b>Validada por tu docente</b><span class="pequeno">Misión ${r.estado === 'lograda' ? 'lograda' : r.estado === 'progreso' ? 'en progreso' : 'a repetir'}${r.comentario ? ` · «${esc(r.comentario)}»` : ''}</span></section>`;
  } else if (enviada) {
    pie = `<section class="tarjeta tarjeta--consejo"><b>Enviada a tu docente</b><span class="pequeno">La misión y la evaluación suman puntos cuando tu docente valida la grabación.</span></section>
      ${ctx.estado.modo === 'demo' ? '<button type="button" class="boton boton--secundario boton--bloque" data-accion="demo-validar">Demostración: simular la validación del docente</button>' : ''}`;
  } else {
    pie = `<button type="button" class="boton boton--bloque" data-accion="enviar-mision" ${listo ? '' : 'disabled'}>Enviar al docente</button>
      ${listo ? '' : '<p class="pequeno tenue" style="text-align:center">Para enviar: grabación (o entrega en Classroom), reflexión y autoevaluación.</p>'}`;
  }
  return `${cabecera({ titulo: 'Grabar y reflexionar', sub: `Misión de la semana ${ctx.semana.numero}: ${m.titulo}`, volver })}
    ${grabacion}${campos}${autoeval}${pie}`;
}
