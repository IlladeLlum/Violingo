// Docente: simulador del trimestre, dentro del panel de parámetros. Usa los parámetros en borrador.
import { esc } from '../../ui/componentes.js';
import { emblemaRango } from '../../ui/iconos.js';
import { simularTrimestre, normalizarEscenario, PATRONES_MISION } from '../../engine/simulador.js';
import { TIPOS_ALERTA } from '../../engine/alertas.js';
import { ESTADOS_MISION } from '../../contexto.js';

const ANCHO = 720;
const ALTO = 270;
const M = { izq: 46, der: 18, arriba: 22, abajo: 30 };

function paso(max) {
  const bruto = max / 4;
  const pot = 10 ** Math.floor(Math.log10(bruto || 1));
  return [1, 2, 2.5, 5, 10].map((f) => f * pot).find((x) => x >= bruto) || pot * 10;
}

function grafica(sim) {
  const ws = sim.semanas;
  const ancho = ANCHO - M.izq - M.der;
  const alto = ALTO - M.arriba - M.abajo;
  const tope = Math.max(sim.xpTotal, ...sim.umbrales.map((u) => u.xp), 1);
  const dy = paso(tope);
  const yMax = Math.ceil(tope / dy) * dy;
  const banda = ancho / ws.length;
  const x = (i) => M.izq + banda * (i + 0.5);
  const y = (v) => M.arriba + alto - (v / yMax) * alto;
  const ticks = Array.from({ length: Math.round(yMax / dy) + 1 }, (_, i) => i * dy);
  const puntos = ws.map((s, i) => `${x(i).toFixed(1)},${y(s.acumulado).toFixed(1)}`).join(' ');
  const pausas = ws.map((s, i) => (s.enPausa ? `<rect class="sim-pausa" x="${(M.izq + banda * i).toFixed(1)}" y="${M.arriba}" width="${banda.toFixed(1)}" height="${alto}"></rect>
      <text class="sim-texto" x="${x(i).toFixed(1)}" y="${M.arriba - 6}" text-anchor="middle">Pausa</text>` : '')).join('');
  // Cada umbral se nombra sobre su línea, a la izquierda (donde la línea del alumno aún va baja), separados al menos 13 px.
  const etiquetasY = [];
  for (const u of sim.umbrales.slice(1)) {
    const previa = etiquetasY[etiquetasY.length - 1];
    etiquetasY.push(previa === undefined ? y(u.xp) - 4 : Math.min(y(u.xp) - 4, previa - 13));
  }
  const umbrales = sim.umbrales.slice(1).map((u, i) => `<line class="sim-umbral" x1="${M.izq}" x2="${M.izq + ancho}" y1="${y(u.xp).toFixed(1)}" y2="${y(u.xp).toFixed(1)}"></line>
      <text class="sim-texto sim-etiqueta" x="${M.izq + 6}" y="${etiquetasY[i].toFixed(1)}">${esc(u.nombre)} · ${u.xp}</text>`).join('');
  const ultima = ws[ws.length - 1];
  const zonas = ws.map((s, i) => {
    const valor = `${s.acumulado} XP acumulados`;
    const detalle = `Semana ${s.numero} · ${s.enPausa ? 'en pausa' : `+${s.xp?.total || 0} esta semana`} · ${s.rango.nombre}`;
    return `<rect class="sim-zona" x="${(M.izq + banda * i).toFixed(1)}" y="${M.arriba}" width="${banda.toFixed(1)}" height="${alto}" tabindex="0" role="img" aria-label="${esc(`${detalle}: ${valor}`)}" data-valor="${esc(valor)}" data-detalle="${esc(detalle)}" data-i="${i}"></rect>`;
  }).join('');
  return `<div class="sim-grafica" data-sim-grafica>
    <svg viewBox="0 0 ${ANCHO} ${ALTO}" role="group" aria-label="XP acumulados semana a semana frente a los umbrales de los rangos">
      ${pausas}
      ${ticks.map((t) => `<line class="sim-rejilla" x1="${M.izq}" x2="${M.izq + ancho}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"></line>
        <text class="sim-texto sim-num" x="${M.izq - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${t}</text>`).join('')}
      <line class="sim-base" x1="${M.izq}" x2="${M.izq + ancho}" y1="${y(0)}" y2="${y(0)}"></line>
      ${umbrales}
      ${ws.map((s, i) => `<text class="sim-texto sim-num" x="${x(i).toFixed(1)}" y="${ALTO - 10}" text-anchor="middle">S${s.numero}</text>`).join('')}
      <polyline class="sim-linea" points="${puntos}"></polyline>
      ${ws.map((s, i) => `<circle class="sim-punto" cx="${x(i).toFixed(1)}" cy="${y(s.acumulado).toFixed(1)}" r="4"></circle>`).join('')}
      <text class="sim-texto sim-final" x="${(x(ws.length - 1) - 2).toFixed(1)}" y="${(y(ultima.acumulado) - 12).toFixed(1)}" text-anchor="end">${ultima.acumulado} XP</text>
      <line class="sim-cruz" x1="0" x2="0" y1="${M.arriba}" y2="${M.arriba + alto}" hidden></line>
      ${zonas}
    </svg>
    <div class="sim-tooltip" hidden></div>
  </div>`;
}

function notas(s) {
  const n = [];
  if (s.enPausa) n.push('En pausa');
  if (s.floja) n.push('Semana floja');
  if (s.conComodin) n.push(s.comodinesUsados > 1 ? `${s.comodinesUsados} comodines` : 'Comodín');
  for (const a of s.alertas) n.push(`Alerta: ${TIPOS_ALERTA[a] || a}`);
  return n.join(' · ');
}

function tabla(sim) {
  return `<div class="tabla-scroll"><table class="tabla tabla--compacta sim-tabla">
    <caption class="oculto-visual">Simulación semana a semana</caption>
    <thead><tr><th scope="col">Sem.</th><th scope="col" class="num">Días</th><th scope="col" class="num">Min.</th><th scope="col">Misión</th>
      <th scope="col" class="num">Evaluación</th><th scope="col" class="num">Misión</th><th scope="col" class="num">Constancia</th><th scope="col" class="num">Retos</th><th scope="col" class="num">Total</th>
      <th scope="col" class="num">Acumulado</th><th scope="col">Rango</th><th scope="col" class="num">Racha</th><th scope="col">Notas</th></tr></thead>
    <tbody>${sim.semanas.map((s) => `<tr ${s.enPausa ? 'class="fila-pausa"' : ''}>
      <th scope="row">${s.numero}</th><td class="num">${s.dias}</td><td class="num">${s.minutos}</td><td>${esc(ESTADOS_MISION[s.mision] || '—')}</td>
      <td class="num">${s.xp?.evaluacion ?? 0}</td><td class="num">${s.xp?.mision ?? 0}</td><td class="num">${s.xp?.constancia ?? 0}</td><td class="num">${s.xp?.retos ?? 0}</td><td class="num"><b>${s.xp?.total ?? 0}</b></td>
      <td class="num">${s.acumulado}</td><td><span class="rango-celda">${emblemaRango(s.rango.id, { tam: 18 })}${esc(s.rango.nombre)}</span></td><td class="num">${s.racha}</td>
      <td class="pequeno">${esc(notas(s))}</td></tr>`).join('')}</tbody></table></div>`;
}

export function vistaSimulador(est, ctx) {
  const ui = ctx.app.ui.param?.simulador || {};
  const e = normalizarEscenario(ui);
  const curso = est.curso;
  const tri = curso.calendario.trimestres.find((t) => t.id === e.trimestre) || curso.calendario.trimestres[0];
  const sim = simularTrimestre({ curso, p: est.p, escenario: { ...e, trimestre: tri.id } });
  const semanas = Array.from({ length: tri.semanas }, (_, i) => i + 1);
  const opcionesSemana = (valor) => [`<option value="0" ${valor === 0 ? 'selected' : ''}>Ninguna</option>`, ...semanas.map((n) => `<option value="${n}" ${valor === n ? 'selected' : ''}>Semana ${n}</option>`)].join('');
  const select = (campo, texto, opciones) => `<div class="campo"><label for="sim-${campo}">${texto}</label><select id="sim-${campo}" data-cambio="sim-campo" data-campo="${campo}">${opciones}</select></div>`;
  const rango = (desde, hasta, valor, sufijo = '') => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((v) => `<option value="${v}" ${v === valor ? 'selected' : ''}>${v}${sufijo}</option>`).join('');
  const maximo = sim.semanasActivas * sim.xpMaxSemana;
  const comodinesMax = est.p.taller?.comodinesMax ?? 2;
  return `<section class="tarjeta pila">
      <p class="pequeno">Un alumno ficticio estudia según este escenario y Violingo calcula, con los parámetros del borrador, lo que pasaría semana a semana: puntos, rango, racha, comodines y alertas. No cambia nada del curso ni del alumnado.</p>
      <div class="sim-escenario">
        ${select('trimestre', 'Trimestre', curso.calendario.trimestres.map((t) => `<option value="${esc(t.id)}" ${t.id === tri.id ? 'selected' : ''}>${esc(t.nombre)}</option>`).join(''))}
        ${select('dias', 'Días de estudio por semana', rango(0, 7, e.dias))}
        <div class="campo"><label for="sim-minutos">Minutos al día</label><input id="sim-minutos" type="number" min="0" max="300" step="5" value="${e.minutos}" data-cambio="sim-campo" data-campo="minutos" data-repintar></div>
        ${select('sesiones', 'Sesiones al día', rango(1, 3, e.sesiones))}
        ${select('valoracion', 'Valoración media en clase', [1, 1.5, 2, 2.5, 3, 3.5, 4].map((v) => `<option value="${v}" ${v === e.valoracion ? 'selected' : ''}>${String(v).replace('.', ',')} de 4</option>`).join(''))}
        ${select('misiones', 'Misiones', Object.entries(PATRONES_MISION).map(([id, x]) => `<option value="${id}" ${id === e.misiones ? 'selected' : ''}>${esc(x.nombre)}</option>`).join(''))}
        ${select('semanaComodin', 'Semana con un día menos', opcionesSemana(e.semanaComodin))}
        ${select('semanaFloja', 'Semana floja: un día y «a repetir»', opcionesSemana(e.semanaFloja))}
        ${select('semanaPausa', 'Semana en pausa por exámenes', opcionesSemana(e.semanaPausa))}
        ${select('comodines', 'Comodines guardados al empezar', rango(0, Math.max(comodinesMax, e.comodines), e.comodines))}
        <label class="check sim-check"><input type="checkbox" data-cambio="sim-campo" data-campo="retos" ${e.retos ? 'checked' : ''}> Participa en el reto de cada temporada</label>
      </div>
      <div class="botones-linea"><button type="button" class="boton boton--claro boton--mini" data-accion="sim-restablecer">Volver al escenario de ejemplo</button>
        <span class="pequeno tenue">Estudio regular, un día menos en la semana 3, una semana floja (6) y otra en pausa por exámenes (9).</span></div>
    </section>
    <div class="cifras">
      <div class="cifra"><span>XP del trimestre</span><b>${sim.xpTotal}</b><span class="pequeno tenue">de ${maximo} posibles (${sim.semanasActivas} semanas activas × ${sim.xpMaxSemana})</span></div>
      <div class="cifra"><span>Rango final</span><b class="fila" style="justify-content:flex-start;gap:8px">${emblemaRango(sim.rango.id, { tam: 26 })}${esc(sim.rango.nombre)}</b><span class="pequeno tenue">${maximo ? Math.round((sim.xpTotal / maximo) * 100) : 0} % del máximo</span></div>
      <div class="cifra"><span>Racha más larga</span><b>${sim.rachaMax} días</b><span class="pequeno tenue">${sim.comodines.usados} de ${sim.comodines.alEmpezar} comodines gastados</span></div>
      <div class="cifra ${sim.alertas ? 'cifra--ambar' : ''}"><span>Alertas</span><b>${sim.alertas}</b><span class="pequeno tenue">en todo el trimestre</span></div>
    </div>
    <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">XP acumulados y umbrales de los rangos · ${esc(tri.nombre)}</span>
      ${grafica(sim)}
      <p class="pequeno tenue">La línea es lo que el alumno acumula; las líneas discontinuas, lo que pide cada rango. Pasa el ratón o el dedo por una semana para ver el detalle, o consulta la tabla.</p></section>
    <section class="tarjeta"><span class="etiqueta etiqueta--teal">Semana a semana</span>${tabla(sim)}
      <p class="pequeno tenue">La racha es la del domingo de cada semana. Los comodines se gastan solos cuando salvan la racha, también en una semana floja, aunque después se rompa.</p></section>`;
}

// Capa de lectura: línea vertical y tooltip en la semana más cercana al puntero o al foco.
export function montarSimulador(ctx, raiz) {
  const caja = raiz.querySelector('[data-sim-grafica]');
  if (!caja) return;
  const svg = caja.querySelector('svg');
  const cruz = caja.querySelector('.sim-cruz');
  const tip = caja.querySelector('.sim-tooltip');
  const zonas = [...caja.querySelectorAll('.sim-zona')];
  const mostrar = (zona) => {
    const i = Number(zona.dataset.i);
    const r = zona.getBoundingClientRect();
    const base = caja.getBoundingClientRect();
    const xc = Number(zona.getAttribute('x')) + Number(zona.getAttribute('width')) / 2;
    cruz.setAttribute('x1', xc);
    cruz.setAttribute('x2', xc);
    cruz.hidden = false;
    tip.replaceChildren();
    const valor = document.createElement('b');
    valor.textContent = zona.dataset.valor;
    const detalle = document.createElement('span');
    detalle.textContent = zona.dataset.detalle;
    tip.append(valor, detalle);
    tip.hidden = false;
    const izquierda = r.left - base.left + caja.scrollLeft + r.width / 2;
    tip.style.left = `${Math.min(Math.max(izquierda, 80), caja.scrollWidth - 80)}px`;
    zonas.forEach((z, k) => z.classList.toggle('sim-zona--activa', k === i));
  };
  const ocultar = () => {
    cruz.hidden = true;
    tip.hidden = true;
  };
  for (const z of zonas) {
    z.addEventListener('pointerenter', () => mostrar(z));
    z.addEventListener('focus', () => mostrar(z));
    z.addEventListener('blur', ocultar);
  }
  svg.addEventListener('pointerleave', ocultar);
}
