// Estudiar: temporizador con pausa y varias sesiones al día.
// Idea clave para el alumnado: «Más veces y menos tiempo, mejor que una vez y mucho tiempo».
import { esc, cabecera, barra, relojTexto, minutosTexto } from '../../ui/componentes.js';
import { iconoNav, iconoInsignia } from '../../ui/iconos.js';
import { msActivos } from '../../engine/estudio.js';
import { fechaLarga, horaMinutos } from '../../engine/fechas.js';

export const TRABAJOS = [
  ['mision', 'Misión'], ['escalas', 'Escalas'], ['estudio', 'Estudio'], ['obra', 'Obra'], ['lectura', 'Lectura'], ['otro', 'Otro'],
];

function nombreTrabajo(id) {
  return TRABAJOS.find(([k]) => k === id)?.[1] || id;
}

function chipsTrabajo(seleccion, accion) {
  return `<div class="chips" role="group" aria-label="Qué trabajas">${TRABAJOS.map(([id, t]) =>
    `<button type="button" class="chip" data-accion="${accion}" data-id="${id}" aria-pressed="${seleccion.includes(id)}">${t}</button>`).join('')}</div>`;
}

function barraDia(ctx) {
  const tope = ctx.p.tiempo.tope;
  const tramos = ctx.dia.sesiones.map((s) => {
    const w = (Math.min(s.minutos, tope) / tope) * 100;
    return `<span class="barra-dia__tramo ${s.activa ? 'barra-dia__tramo--activo' : ''}" style="width:${w}%" title="${s.minutos} min"></span>`;
  }).join('');
  const umbralPct = (ctx.p.tiempo.umbral / tope) * 100;
  return `<div class="barra-dia" role="img" aria-label="Hoy: ${ctx.dia.minutos} minutos en ${ctx.dia.sesiones.length} sesiones">${tramos}<span class="marca-umbral" style="left:calc(${umbralPct}% - 1px)"></span></div>
    <div class="leyenda-dia"><span>0</span><span>Cuenta desde ${ctx.p.tiempo.umbral} min</span><span>Tope ${tope}</span></div>`;
}

function tarjetaTemporizador(ctx) {
  const a = ctx.alumno.activa;
  const ms = msActivos(a, ctx.ahora);
  const bloque = ctx.p.tiempo.bloque;
  const trabajo = a?.trabajo || ctx.app.ui.trabajo || ['mision'];
  let estado;
  let botones;
  if (!a) {
    estado = 'Cuando empieces, el tiempo se suma al de hoy.';
    botones = `<button type="button" class="boton boton--bloque" data-accion="sesion-empezar">${iconoNav('play', 18)} Empezar sesión</button>`;
  } else if (a.enPausa) {
    estado = `En pausa desde las ${horaMinutos(a.pausadaEn)}. Puedes retomarla cuando quieras hoy.`;
    botones = `<div class="botones"><button type="button" class="boton" data-accion="sesion-retomar">${iconoNav('play', 18)} Retomar</button>
      <button type="button" class="boton boton--secundario" data-accion="sesion-terminar">${iconoNav('parar', 18)} Terminar</button></div>`;
  } else {
    estado = `En marcha · bloque sugerido de ${bloque} min`;
    botones = `<div class="botones"><button type="button" class="boton boton--secundario" data-accion="sesion-pausar">${iconoNav('pausa', 18)} Pausar</button>
      <button type="button" class="boton" data-accion="sesion-terminar">${iconoNav('parar', 18)} Terminar</button></div>`;
  }
  const pctBloque = (ms / (bloque * 60000)) * 100;
  return `<section class="tarjeta" aria-label="Temporizador">
    <div class="reloj ${a?.enPausa ? 'reloj--pausa' : ''}" data-reloj aria-live="off">${relojTexto(ms)}</div>
    <p class="estado-reloj" data-reloj-estado>${esc(estado)}</p>
    ${a ? barra(pctBloque, { etiqueta: 'Bloque sugerido' }) : ''}
    ${botones}
    <div class="etiqueta">¿Qué trabajas?</div>
    ${chipsTrabajo(trabajo, 'trabajo')}
  </section>`;
}

function tarjetaHoy(ctx) {
  const d = ctx.dia;
  const falta = Math.max(0, ctx.p.tiempo.umbral - d.minutos);
  const lista = d.sesiones.length
    ? d.sesiones.map((s, i) => `<li class="sesion-item"><span><b>Sesión ${i + 1}</b> · ${s.activa ? 'ahora' : horaMinutos(s.inicio)}${s.trabajo?.length ? ` · <span class="tenue">${s.trabajo.map(nombreTrabajo).join(', ')}</span>` : ''}${s.manual ? ' <span class="chip chip--ambar">a mano</span>' : ''}</span>
        <span class="fila" style="gap:6px"><b>${s.minutos} min</b>${s.manual ? `<button type="button" class="chip" data-accion="sesion-borrar" data-id="${esc(s.id)}" aria-label="Borrar la sesión ${i + 1}">${iconoNav('cerrar', 14)}</button>` : ''}</span></li>`).join('')
    : '<li class="pequeno tenue">Todavía no has estudiado hoy.</li>';
  return `<section class="tarjeta" aria-label="Hoy">
    <div class="fila"><b>Hoy</b><span class="pequeno ${d.cuenta ? '' : 'tenue'}">${d.cuenta ? '<b style="color:var(--teal)">Día de estudio conseguido</b>' : `${d.minutos} min · faltan ${falta}`}</span></div>
    ${barraDia(ctx)}
    <ul class="lista-limpia" style="gap:0">${lista}</ul>
  </section>`;
}

function tarjetaConsejo(ctx) {
  const ins = ctx.insignias.filter((i) => i.icono === 'repartido');
  const siguiente = ins.find((i) => !i.obtenida) || ins[ins.length - 1];
  const sesionesHoy = ctx.dia.sesiones.length;
  return `<section class="tarjeta tarjeta--consejo">
    <div class="fila fila--arriba" style="justify-content:flex-start">
      ${siguiente ? iconoInsignia(siguiente, { tam: 48 }) : ''}
      <div class="pila" style="gap:4px">
        <b>Más veces y menos tiempo, mejor que una vez y mucho tiempo</b>
        <p class="pequeno">Reparte el estudio en bloques de unos ${ctx.p.tiempo.bloque} minutos y descansa entre ellos. ${sesionesHoy >= 2 ? '¡Hoy ya lo estás haciendo!' : 'Puedes pausar ahora y retomar más tarde.'}</p>
        ${siguiente ? `<p class="pequeno">${esc(siguiente.nombre)}: <b>${siguiente.actual} de ${siguiente.meta}</b> días con dos sesiones o más.</p>` : ''}
      </div>
    </div>
  </section>`;
}

function formularioManual(ctx) {
  const ui = ctx.app.ui;
  return `<section class="tarjeta" aria-label="Añadir a mano">
    <p class="pequeno tenue">Si has estudiado sin el móvil, anótalo el mismo día: así tu registro es fiable.</p>
    <div class="rejilla-2">
      <div class="campo"><label for="man-dia">Día</label><select id="man-dia" data-cambio="manual" data-campo="dia">
        <option value="${ctx.hoy}" ${ui.manual?.dia !== ctx.ayer ? 'selected' : ''}>Hoy</option><option value="${ctx.ayer}" ${ui.manual?.dia === ctx.ayer ? 'selected' : ''}>Ayer</option></select></div>
      <div class="campo"><label for="man-hora">Hora de inicio</label><input id="man-hora" type="time" value="${esc(ui.manual?.hora || '17:30')}" data-cambio="manual" data-campo="hora"></div>
    </div>
    <div class="campo"><label for="man-min">Minutos</label><input id="man-min" type="number" min="1" max="${ctx.p.tiempo.tope}" inputmode="numeric" value="${esc(ui.manual?.minutos || '')}" placeholder="Por ejemplo, 20" data-cambio="manual" data-campo="minutos"></div>
    <div class="etiqueta">¿Qué has trabajado?</div>
    ${chipsTrabajo(ui.manual?.trabajo || ['mision'], 'trabajo-manual')}
    <button type="button" class="boton boton--bloque" data-accion="sesion-manual">${iconoNav('mas', 18)} Añadir la sesión</button>
  </section>`;
}

export function vistaEstudiar(ctx) {
  const manual = ctx.ruta.parametro === 'manual';
  const pestanas = `<div class="rejilla-2" role="tablist" style="background:var(--violeta-medio);padding:4px;border-radius:12px;gap:4px">
    <a role="tab" class="boton ${manual ? 'boton--claro' : ''}" style="min-height:38px;padding:8px" href="#/alumno/estudiar" aria-selected="${!manual}">Temporizador</a>
    <a role="tab" class="boton ${manual ? '' : 'boton--claro'}" style="min-height:38px;padding:8px" href="#/alumno/estudiar/manual" aria-selected="${manual}">Añadir a mano</a>
  </div>`;
  const aviso = ctx.dia.superaTope
    ? `<section class="tarjeta tarjeta--aviso pequeno"><b>Has llegado al tope de hoy (${ctx.p.tiempo.tope} min).</b> ¡Buen trabajo! Mejor descansar: el tiempo de más no suma.</section>`
    : '';
  return `${cabecera({ titulo: 'Estudiar', sub: `Hoy, ${fechaLarga(ctx.hoy)}` })}
    ${pestanas}
    ${manual ? formularioManual(ctx) : tarjetaTemporizador(ctx)}
    ${aviso}
    ${tarjetaHoy(ctx)}
    ${tarjetaConsejo(ctx)}
    <p class="pequeno tenue" style="text-align:center">Esta semana: ${minutosTexto(ctx.resumenSemana?.minutos || 0)} en ${ctx.resumenSemana?.sesiones || 0} sesiones · ${(ctx.resumenSemana?.diasRepartidos || 0) === 1 ? '1 día' : `${ctx.resumenSemana?.diasRepartidos || 0} días`} con el estudio repartido</p>`;
}
