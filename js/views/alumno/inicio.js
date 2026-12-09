// Pantalla de inicio del alumno. El tipo de jugador decide la primera tarjeta y el segundo añade otra.
import { esc, barra, segmentos, minutosTexto, cabecera } from '../../ui/componentes.js';
import { emblemaRango, iconoInsignia } from '../../ui/iconos.js';
import { criterio } from '../../contexto.js';
import { letraDia, sumarDias, fechaCorta } from '../../engine/fechas.js';
import { diaEnPausa } from '../../engine/calendario.js';

function progresoReto(ctx) {
  const t = ctx.temporada;
  if (!t?.reto) return null;
  const meta = t.reto.meta || 6;
  const base = Math.round(meta * 0.55);
  const propio = ctx.alumno.retos?.[t.id] ? Math.max(1, Math.round(meta / 6)) : 0;
  return { meta, actual: Math.min(meta, base + propio), unidad: t.reto.unidad || '' };
}

const TARJETAS = {
  triunfador(ctx) {
    const filas = (ctx.mision?.criterios || []).slice(0, 3).map((id) => {
      const c = criterio(ctx.curso, id);
      const v = ctx.valoraciones[id]?.valor || 0;
      return `<div class="fila pequeno"><span>${esc(c.codigo)} · ${esc(c.corto || c.nombre)}</span>${v ? segmentos(v) : '<span class="tenue">sin valorar</span>'}</div>`;
    }).join('');
    const prox = ctx.proxima;
    return `<section class="tarjeta" aria-label="Tus criterios">
      <div class="etiqueta">Tus criterios esta semana</div>${filas || '<p class="tenue pequeno">Todavía no hay criterios valorados.</p>'}
      ${prox ? `<div class="fila fila--arriba" style="justify-content:flex-start">${iconoInsignia(prox.insignia, { tam: 44 })}
        <p class="pequeno"><span class="tenue">${prox.insignia.tipo === 'hito' ? 'Próximo hito' : 'Próxima insignia de dominio'}</span><br><b>«${esc(prox.insignia.nombre)}»</b>${prox.nivel ? ` · Liga, nivel ${prox.nivel.n}` : ''}</p></div>` : ''}
    </section>`;
  },
  jugador(ctx) {
    const t = ctx.resumenT;
    const sig = t.siguiente;
    const pct = sig ? ((t.xpTotal - t.actual.xp) / (sig.xp - t.actual.xp)) * 100 : 100;
    return `<section class="tarjeta" aria-label="Hacia el siguiente rango">
      <div class="fila"><div class="etiqueta">${sig ? `Hacia ${esc(sig.nombre)}` : 'Rango máximo'}</div><span class="pequeno tenue">${t.xpTotal} XP</span></div>
      <div class="fila">${emblemaRango(t.actual.id, { tam: 40 })}<div style="flex:1">${barra(pct, { etiqueta: 'Progreso hacia el siguiente rango' })}</div>${sig ? emblemaRango(sig.id, { tam: 40, bloqueado: true }) : ''}</div>
      <p class="pequeno tenue">${sig ? `Te faltan ${sig.xp - t.xpTotal} XP. Esta semana puedes ganar hasta 100.` : '¡Lo has conseguido!'}</p>
      ${ctx.tallerVisible ? `<a class="pequeno" href="#/alumno/taller"><b>${ctx.colofonia.saldo} colofonias</b> para el taller</a>` : ''}
    </section>`;
  },
  espiritu(ctx) {
    const sec = ctx.temporada?.secundarias || [];
    return `<section class="tarjeta" aria-label="Misiones secundarias">
      <div class="etiqueta">Elige una misión secundaria</div>
      ${sec.length ? `<ul class="lista-limpia pequeno">${sec.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="pequeno tenue">Esta temporada no tiene misiones secundarias.</p>'}
      <a class="pequeno" href="#/alumno/temporada">Ver la temporada y la biblioteca</a>
    </section>`;
  },
  socializador(ctx) {
    const r = progresoReto(ctx);
    const aud = ctx.trimestre.semanaAudicion;
    return `<section class="tarjeta" aria-label="Reto del grupo">
      <div class="etiqueta">Reto del grupo</div>
      ${r ? `<p class="pequeno"><b>${esc(ctx.temporada.reto.nombre)}</b> · ${r.actual} de ${r.meta} ${esc(r.unidad)}</p>${barra((r.actual / r.meta) * 100, { clase: 'barra--teal' })}` : ''}
      ${aud ? `<p class="pequeno tenue">Próxima actuación compartida: audición del trimestre, semana ${aud}.</p>` : ''}
    </section>`;
  },
  filantropo(ctx) {
    const r = progresoReto(ctx);
    return `<section class="tarjeta" aria-label="Reto cooperativo">
      <div class="etiqueta">Reto cooperativo</div>
      ${r ? `<p class="pequeno"><b>${esc(ctx.temporada.reto.nombre)}</b>: faltan ${r.meta - r.actual} para llenar la barra del grupo.</p>${barra((r.actual / r.meta) * 100, { clase: 'barra--teal' })}` : ''}
      <a class="boton boton--secundario" href="#/alumno/temporada">Recomendar materiales</a>
    </section>`;
  },
  disruptor() {
    return `<section class="tarjeta" aria-label="Propón un reto">
      <div class="etiqueta">Propón un reto</div>
      <p class="pequeno">Tu propuesta puede ser el reto cooperativo de la próxima temporada. ¿Qué cambiarías de Violingo? Tu docente lee todas las propuestas.</p>
      <a class="boton boton--secundario" href="#/alumno/temporada">Escribir una propuesta</a>
    </section>`;
  },
};

function tarjetaMision(ctx) {
  const m = ctx.mision;
  if (!m) {
    return `<section class="tarjeta tarjeta--destacada"><div class="etiqueta">Misión de la semana</div>
      <p>Tu docente todavía no ha pactado la misión de esta semana.</p></section>`;
  }
  const estado = ctx.registro.enviada ? 'Enviada a tu docente' : `${m.minutosDia} min al día · ${m.dias || 5} días`;
  return `<section class="tarjeta tarjeta--destacada" aria-label="Misión de la semana">
    <div class="etiqueta">Misión de la semana</div>
    <div class="titulo-tarjeta">${esc(m.titulo)}</div>
    <p class="pequeno">${esc(m.objetivos[0])}</p>
    <p class="pequeno" style="opacity:.85">${esc(estado)}</p>
    <a class="boton boton--claro" style="align-self:flex-start" href="#/alumno/mision">Abrir misión</a>
  </section>`;
}

function tarjetaSemana(ctx) {
  const s = ctx.semana;
  if (!s) return '';
  const dias = [];
  for (let d = s.inicio; d <= s.fin; d = sumarDias(d, 1)) {
    const r = ctx.resumenSemana.dias.find((x) => x.dia === d);
    const clases = ['dia'];
    if (r?.cuenta) clases.push('dia--hecho');
    else if (d === ctx.hoy) clases.push('dia--hoy');
    if (diaEnPausa(d, ctx.alumno.pausas)) clases.push('dia--pausa');
    const doble = r?.repartido ? '<span class="dia__doble" title="Estudio repartido"></span>' : '';
    dias.push(`<span class="${clases.join(' ')}" aria-label="${letraDia(d)}${r?.cuenta ? ', día de estudio' : ''}${r?.repartido ? ', repartido' : ''}">${letraDia(d)}${doble}</span>`);
  }
  const falta = Math.max(0, ctx.p.tiempo.umbral - ctx.dia.minutos);
  return `<section class="tarjeta" aria-label="Esta semana">
    <div class="fila"><b>Esta semana</b><span class="pequeno tenue">${minutosTexto(ctx.resumenSemana.minutos)} · ${ctx.resumenSemana.diasEstudio} días</span></div>
    <div class="semana-dias">${dias.join('')}</div>
    <p class="pequeno tenue">${ctx.dia.cuenta ? `Hoy ya cuenta como día de estudio (${ctx.dia.minutos} min en ${ctx.dia.sesiones.length} ${ctx.dia.sesiones.length === 1 ? 'sesión' : 'sesiones'}).` : `Hoy llevas ${ctx.dia.minutos} min: te faltan ${falta} para que cuente.`} El punto amarillo marca los días con el estudio repartido.</p>
    <a class="boton boton--secundario" href="#/alumno/estudiar">Estudiar ahora</a>
  </section>`;
}

function datos(ctx) {
  const r = ctx.resumenT;
  return `<div class="rejilla-3">
    <div class="dato">Racha<b>${ctx.racha.dias} ${ctx.racha.dias === 1 ? 'día' : 'días'}</b></div>
    <a class="dato" href="#/alumno/progreso" style="text-decoration:none">Rango<span class="fila" style="justify-content:flex-start;gap:6px">${emblemaRango(r.actual.id, { tam: 24 })}<b>${esc(r.actual.nombre)}</b></span>${r.xpTotal} XP</a>
    ${ctx.tallerVisible ? `<a class="dato solo-juego" href="#/alumno/taller" style="text-decoration:none">Colofonia<b>${ctx.colofonia.saldo}</b></a>` : `<div class="dato">Semana<b>${ctx.semana?.numero ?? '-'}</b>de ${ctx.trimestre.semanas}</div>`}
  </div>`;
}

function tarjetaTemporada(ctx) {
  const t = ctx.temporada;
  if (!t) return '';
  const r = progresoReto(ctx);
  return `<a class="tarjeta tarjeta--punteada" href="#/alumno/temporada" style="text-decoration:none;color:inherit">
    <div class="etiqueta">Temporada · ${esc(t.nombre)}</div>
    <p class="pequeno"><b>${esc(t.ambientacion)}</b>${r ? ` · reto «${esc(t.reto.nombre)}»: ${r.actual} de ${r.meta}` : ''}</p>
  </a>`;
}

export function vistaInicio(ctx) {
  const t = ctx.temporada;
  const sub = `${ctx.alumno.codigo} · ${ctx.curso.identificacion.curso}.º de ${ctx.curso.identificacion.ensenanza}`;
  const titulo = ctx.semana ? `Semana ${ctx.semana.numero}${t ? ` · ${t.nombre}` : ''}` : 'Vacaciones';
  const iniciales = ctx.alumno.codigo.slice(0, 2);
  const principal = TARJETAS[ctx.tipos.principal] || TARJETAS.triunfador;
  const segunda = TARJETAS[ctx.tipos.segundo];
  const pausa = (ctx.alumno.pausas || []).find((p) => diaEnPausa(ctx.hoy, [p]));
  return `${cabecera({ titulo, sub, derecha: `<a class="avatar" href="#/alumno/ajustes" aria-label="Ajustes y perfil">${esc(iniciales)}</a>` })}
    ${pausa ? `<section class="tarjeta tarjeta--aviso"><b>Modo pausa hasta el ${fechaCorta(pausa.hasta)}</b><span class="pequeno">Tu racha está congelada y estas semanas no cuentan para el rango. ¡Cuídate!</span></section>` : ''}
    ${principal(ctx)}
    ${tarjetaMision(ctx)}
    ${segunda && ctx.tipos.segundo !== ctx.tipos.principal ? segunda(ctx) : ''}
    ${tarjetaSemana(ctx)}
    ${datos(ctx)}
    ${tarjetaTemporada(ctx)}`;
}
