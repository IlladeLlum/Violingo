// Vista de la familia: está dentro de la vista del alumno. Resumen semanal, modo pausa y, de 8 a 10 años, confirmar el registro.
import { esc, minutosTexto, tiraSemana, chip } from '../../ui/componentes.js';
import { emblemaRango } from '../../ui/iconos.js';
import { semanaPorClave, semanaDelCurso, semanaEnPausa, trimestreDe, diaEnPausa } from '../../engine/calendario.js';
import { resumenSemana } from '../../engine/estudio.js';
import { xpSemana, resumenTrimestre } from '../../engine/puntos.js';
import { xpMaxSemana } from '../../engine/parametros.js';
import { sumarDias, diaSemana, fechaCorta, letraDia, diasEntre } from '../../engine/fechas.js';
import { misionDe, ESTADOS_MISION } from '../../contexto.js';
import { MOTIVOS_PAUSA } from '../../data/comentarios.js';
import { leerGrabacion } from '../../grabadora.js';

export function cabeceraFamilia(ctx, r) {
  const pestanas = [['resumen', 'Resumen'], ['pausa', 'Modo pausa']];
  if (ctx.p.franja.familiaConfirma) pestanas.push(['confirmar', 'Confirmar el registro']);
  return `<header class="familia__cabecera">
    <div class="familia__marca"><span>Para la familia de <b>${esc(ctx.alumno.codigo)}</b></span><a href="#/alumno/inicio">Vista del alumno</a></div>
    <nav class="pestanas pestanas--familia" aria-label="Familia">${pestanas.map(([id, texto]) =>
      `<a href="#/familia/${id}" ${r.pantalla === id ? 'aria-current="page"' : ''}>${texto}</a>`).join('')}</nav>
  </header>`;
}

// Por defecto, la última semana terminada; el domingo, la semana en curso.
function semanaElegida(ctx) {
  const pedida = ctx.ruta.parametro && semanaPorClave(ctx.curso, ctx.ruta.parametro);
  if (pedida && pedida.inicio <= ctx.hoy) return pedida;
  if (ctx.semana && diaSemana(ctx.hoy) === 6) return ctx.semana;
  return semanaDelCurso(ctx.curso, sumarDias(ctx.semana ? ctx.semana.inicio : ctx.hoy, -1)) || ctx.semana;
}

export function estadoMisionTexto(r, { enCurso }) {
  if (r.validada) return { texto: ESTADOS_MISION[r.estado] || 'Validada', tono: r.estado === 'repetir' ? 'ambar' : 'teal' };
  if (r.enviada) return { texto: 'Entregada: falta que la valore el docente', tono: '' };
  return enCurso ? { texto: 'En curso', tono: '' } : { texto: 'Sin entregar', tono: 'ambar' };
}

export function vistaResumenFamilia(ctx) {
  const s = semanaElegida(ctx);
  if (!s) return '<section class="tarjeta"><p>El curso todavía no ha empezado.</p></section>';
  const a = ctx.alumno;
  const r = a.semanas?.[s.clave] || {};
  const res = resumenSemana(ctx.vistaAlumno.sesiones, s, ctx.p, a.pausas);
  const enCurso = s.inicio <= ctx.hoy && ctx.hoy <= s.fin;
  const enPausa = semanaEnPausa(s, a.pausas);
  const mision = misionDe(ctx.curso, s, r);
  const xp = xpSemana({ registroSemana: r, resumen: res, p: ctx.p, enPausa });
  const estado = estadoMisionTexto(r, { enCurso });
  const anterior = semanaDelCurso(ctx.curso, sumarDias(s.inicio, -1));
  const siguiente = semanaDelCurso(ctx.curso, sumarDias(s.fin, 1));
  const misionSiguiente = siguiente ? misionDe(ctx.curso, siguiente, a.semanas?.[siguiente.clave] || {}) : null;
  const t = ctx.resumenT;
  const g = r.grabacion || {};
  const nav = `<div class="fila pequeno">
    ${anterior ? `<a href="#/familia/resumen/${anterior.clave}">‹ Semana ${anterior.numero}</a>` : '<span></span>'}
    ${siguiente && siguiente.inicio <= ctx.hoy ? `<a href="#/familia/resumen/${siguiente.clave}">Semana ${siguiente.numero} ›</a>` : '<span></span>'}</div>`;

  return `<div class="familia__titulo"><h1>Resumen de la semana ${s.numero}${enCurso ? ' <span class="chip">en curso</span>' : ''}</h1>
      <p class="pequeno tenue">Del ${fechaCorta(s.inicio)} al ${fechaCorta(s.fin)}${enPausa ? ' · semana en modo pausa' : ''}</p></div>
    ${nav}
    <section class="tarjeta">
      <div class="rejilla-2">
        <div class="dato">Días de estudio<b>${res.diasEstudio} de 7</b></div>
        <div class="dato">Tiempo total<b>${minutosTexto(res.minutosReales)}</b></div>
      </div>
      ${tiraSemana(res, { hoy: ctx.hoy, letra: letraDia })}
      <p class="pequeno tenue">Un día cuenta desde ${ctx.p.tiempo.umbral} minutos. El punto amarillo marca los días con el estudio repartido en varias sesiones.</p>
    </section>
    <section class="tarjeta">
      <div class="fila"><span class="etiqueta">Misión de la semana</span>${chip(estado.texto, estado.tono)}</div>
      ${mision ? `<div class="titulo-tarjeta">${esc(mision.titulo)}</div>
        <ul class="lista-limpia pequeno">${(mision.objetivos || []).map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : '<p class="pequeno tenue">Sin misión esta semana.</p>'}
    </section>
    ${r.validada && r.comentario ? `<section class="tarjeta tarjeta--consejo"><span class="etiqueta">Comentario del docente</span><p>${esc(r.comentario)}</p></section>` : ''}
    <div class="rejilla-3">
      <div class="dato">Puntos de la semana<b>${xp.total} de ${xpMaxSemana(ctx.p)}</b></div>
      <div class="dato">Rango del trimestre<b class="fila" style="justify-content:flex-start;gap:6px">${emblemaRango(t.actual.id, { tam: 22 })}${esc(t.actual.nombre)}</b></div>
      <div class="dato">Racha<b>${ctx.racha.dias} ${ctx.racha.dias === 1 ? 'día' : 'días'}</b></div>
    </div>
    ${misionSiguiente ? `<section class="tarjeta"><span class="etiqueta">La semana que viene</span>
      <b>${esc(misionSiguiente.titulo)}</b>
      ${misionSiguiente.minutosDia ? `<span class="pequeno">Orientativo: ${misionSiguiente.minutosDia} minutos al día, ${misionSiguiente.dias || 5} días.</span>` : ''}</section>` : ''}
    <section class="tarjeta"><span class="etiqueta">Escuchar la grabación</span>
      <audio controls hidden data-audio-familia="${esc(`${a.codigo}-${s.clave}`)}"></audio>
      <p class="pequeno" data-sin-audio>${g.classroom || g.entregada ? 'La grabación se entregó por el Classroom del centro: allí la podéis escuchar.' : 'No hay grabación de esta semana en este dispositivo.'}</p>
      ${r.validada && r.comentario ? '<p class="pequeno tenue">El comentario del docente sobre la grabación está arriba.</p>' : ''}
    </section>
    <a class="boton boton--ambar boton--bloque" href="#/familia/pausa">Modo pausa</a>`;
}

export async function montarResumenFamilia(ctx, raiz) {
  const audio = raiz.querySelector('[data-audio-familia]');
  if (!audio) return;
  const blob = await leerGrabacion(audio.dataset.audioFamilia);
  if (!blob) return;
  audio.src = URL.createObjectURL(blob);
  audio.hidden = false;
  raiz.querySelector('[data-sin-audio]')?.remove();
}

// ---------- Modo pausa (familia y docente) ----------

export function borradorPausa(app, hoy) {
  const b = app.ui.pausa || {};
  return { motivo: b.motivo || 'salud', desde: b.desde || hoy, hasta: b.hasta || sumarDias(hoy, 6) };
}

export function efectoPausa({ curso, alumno, p, hoy, nueva }) {
  const tri = trimestreDe(curso, nueva.desde);
  const antes = resumenTrimestre({ curso, alumno, p, hoy, trimestreId: tri.id });
  const despues = resumenTrimestre({ curso, alumno: { ...alumno, pausas: [...(alumno.pausas || []), nueva] }, p, hoy, trimestreId: tri.id });
  const referencia = antes.siguiente || antes.umbrales[2] || antes.actual;
  const nuevo = despues.umbrales.find((u) => u.id === referencia.id);
  return { tri, antes, despues, referencia, nuevo, semanas: despues.semanasActivas < antes.semanasActivas ? antes.semanasActivas - despues.semanasActivas : 0 };
}

export function textoEfectoPausa(e) {
  if (!e.semanas) {
    return `Esta pausa no ocupa ninguna semana entera: los días en pausa no rompen la racha y el trimestre sigue contando ${e.antes.semanasActivas} semanas activas.`;
  }
  return `Con ${e.semanas === 1 ? 'una semana' : `${e.semanas} semanas`} en pausa, el ${e.tri.nombre || 'trimestre'} cuenta ${e.despues.semanasActivas} semanas activas: ${e.referencia.nombre} pasa de ${e.referencia.xp} a ${e.nuevo.xp} XP.`;
}

export function formularioPausa(ctx, { por = 'familia', codigo = ctx.alumno.codigo } = {}) {
  const b = borradorPausa(ctx.app, ctx.hoy);
  const valida = b.desde && b.hasta && b.hasta >= b.desde;
  const efecto = valida ? efectoPausa({ curso: ctx.curso, alumno: ctx.alumno, p: ctx.p, hoy: ctx.hoy, nueva: { desde: b.desde, hasta: b.hasta } }) : null;
  return `<fieldset class="campo campo--grupo"><legend class="etiqueta">Motivo</legend>
      <div class="opciones">${Object.entries(MOTIVOS_PAUSA).map(([id, texto]) => `<label class="opcion"><input type="radio" name="pausa-motivo" value="${id}" data-cambio="pausa-campo" data-campo="motivo" ${b.motivo === id ? 'checked' : ''}> ${texto}</label>`).join('')}</div>
    </fieldset>
    <div class="rejilla-2">
      <div class="campo"><label for="pausa-desde">Desde</label><input id="pausa-desde" type="date" value="${b.desde}" data-cambio="pausa-campo" data-campo="desde" data-repintar></div>
      <div class="campo"><label for="pausa-hasta">Hasta</label><input id="pausa-hasta" type="date" value="${b.hasta}" min="${b.desde}" data-cambio="pausa-campo" data-campo="hasta" data-repintar></div>
    </div>
    ${efecto ? `<p class="pequeno">${esc(textoEfectoPausa(efecto))}</p>` : '<p class="pequeno aviso-texto">La fecha final tiene que ser igual o posterior a la inicial.</p>'}
    ${por === 'familia' ? '<p class="pequeno tenue">El docente recibe un aviso y puede hablarlo con vosotros.</p>' : ''}
    <button type="button" class="boton ${por === 'familia' ? 'boton--ambar' : 'boton--teal'} boton--bloque" data-accion="pausa-activar" data-por="${por}" data-codigo="${esc(codigo)}" ${valida ? '' : 'disabled'}>Activar el modo pausa</button>`;
}

export function listaPausas(ctx, { codigo = ctx.alumno.codigo } = {}) {
  const pausas = [...(ctx.alumno.pausas || [])].sort((x, y) => y.desde.localeCompare(x.desde));
  if (!pausas.length) return '<p class="pequeno tenue">No hay pausas.</p>';
  return `<ul class="lista-limpia pila">${pausas.map((p) => {
    const activa = p.desde <= ctx.hoy && ctx.hoy <= p.hasta;
    const futura = p.desde > ctx.hoy;
    const dias = diasEntre(p.desde, p.hasta) + 1;
    return `<li class="fila fila--arriba pequeno"><span><b>${esc(MOTIVOS_PAUSA[p.motivo] || 'Pausa')}</b> · del ${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)} (${dias} ${dias === 1 ? 'día' : 'días'})<br><span class="tenue">La activó ${p.por === 'docente' ? 'el docente' : 'la familia'}${activa ? ' · en curso' : ''}</span></span>
      ${activa ? `<button type="button" class="boton boton--claro boton--mini" data-accion="pausa-terminar" data-id="${esc(p.id)}" data-codigo="${esc(codigo)}">Terminar hoy</button>` : ''}
      ${futura ? `<button type="button" class="boton boton--claro boton--mini" data-accion="pausa-anular" data-id="${esc(p.id)}" data-codigo="${esc(codigo)}">Anular</button>` : ''}</li>`;
  }).join('')}</ul>`;
}

export function vistaPausa(ctx) {
  const activa = (ctx.alumno.pausas || []).find((p) => diaEnPausa(ctx.hoy, [p]));
  return `<div class="familia__titulo"><h1>Modo pausa</h1>
      <p class="pequeno tenue">Para enfermedad, lesión, vacaciones o exámenes. Congela la racha y saca esas semanas del cálculo del rango. Lo pueden activar la familia o el docente.</p></div>
    ${activa ? `<section class="tarjeta tarjeta--aviso"><b>En pausa hasta el ${fechaCorta(activa.hasta)}</b><span class="pequeno">${esc(MOTIVOS_PAUSA[activa.motivo] || '')}. La racha no se rompe estos días.</span></section>` : ''}
    <section class="tarjeta">${formularioPausa(ctx, { por: 'familia' })}</section>
    <section class="tarjeta"><span class="etiqueta">Pausas de este curso</span>${listaPausas(ctx)}</section>`;
}

// ---------- Confirmar el registro (de 8 a 10 años) ----------

export function vistaConfirmar(ctx) {
  if (!ctx.p.franja.familiaConfirma) {
    return `<div class="familia__titulo"><h1>Confirmar el registro</h1></div>
      <section class="tarjeta"><p>Solo hace falta de 8 a 10 años. A partir de los 11, el alumno lleva su propio registro y la familia recibe el resumen semanal.</p></section>`;
  }
  const semanas = [semanaDelCurso(ctx.curso, sumarDias(ctx.semana ? ctx.semana.inicio : ctx.hoy, -1)), ctx.semana].filter(Boolean);
  return `<div class="familia__titulo"><h1>Confirmar el registro</h1>
      <p class="pequeno tenue">Revisad los días y los minutos que ha anotado y confirmadlos. El docente ve qué semanas están confirmadas.</p></div>
    ${semanas.map((s) => {
      const res = resumenSemana(ctx.vistaAlumno.sesiones, s, ctx.p, ctx.alumno.pausas);
      const conf = ctx.alumno.semanas?.[s.clave]?.confirmadoFamilia;
      return `<section class="tarjeta">
        <div class="fila"><b>Semana ${s.numero}</b>${conf ? chip(`Confirmada el ${fechaCorta(conf.fecha)}`, 'teal') : chip('Sin confirmar', 'ambar')}</div>
        ${tiraSemana(res, { hoy: ctx.hoy, letra: letraDia })}
        <p class="pequeno">${res.diasEstudio} días de estudio · ${minutosTexto(res.minutosReales)}</p>
        <button type="button" class="boton ${conf ? 'boton--secundario' : 'boton--ambar'} boton--bloque" data-accion="confirmar-registro" data-clave="${s.clave}">${conf ? 'Quitar la confirmación' : 'Confirmamos el registro de esta semana'}</button>
      </section>`;
    }).join('')}`;
}
