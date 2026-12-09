// Progreso del trimestre, insignias y Liga Histórica.
import { esc, cabecera, barra, segmentos, itemInsignia, escaleraRangos } from '../../ui/componentes.js';
import { emblemaRango, medallaLiga, iconoInsignia } from '../../ui/iconos.js';
import { criteriosDelCurso } from '../../contexto.js';
import { VIOLINISTAS_BIBLIOTECA } from '../../data/liga.js';

function tarjetaRango(ctx) {
  const t = ctx.resumenT;
  const sig = t.siguiente;
  const pct = sig ? ((t.xpTotal - t.actual.xp) / (sig.xp - t.actual.xp)) * 100 : 100;
  return `<section class="tarjeta" aria-label="Rango del trimestre">
    <div class="rango-grande">${emblemaRango(t.actual.id, { tam: 76, etiqueta: `Rango ${t.actual.nombre}` })}
      <div class="pila" style="flex:1;gap:6px">
        <div class="fila"><span class="titulo-tarjeta">${esc(t.actual.nombre)}</span><b>${t.xpTotal} XP</b></div>
        ${barra(pct, { clase: 'barra--gruesa', etiqueta: 'Progreso hacia el siguiente rango' })}
        <p class="pequeno tenue">${sig ? `${esc(sig.nombre)} a ${sig.xp} XP: te faltan ${sig.xp - t.xpTotal}.` : 'Has llegado al rango más alto.'}</p>
      </div></div>
    ${escaleraRangos(t.umbrales, t.actual.id)}
    <p class="pequeno tenue">Los umbrales salen de ${t.semanasActivas} semanas activas; las semanas en pausa no cuentan.</p>
  </section>`;
}

function tarjetaSemanas(ctx) {
  const semanas = ctx.resumenT.semanas.filter((s) => s.empezada && !s.antesAlta);
  const barras = semanas.map((s) => {
    const h = s.enPausa ? 4 : Math.max(4, Math.round(((s.xp?.total || 0) / 100) * 64));
    return `<div class="pila" style="flex:1;gap:4px;align-items:center;min-width:0">
      <div style="height:64px;display:flex;align-items:flex-end;width:100%"><div title="${s.xp?.total || 0} XP" style="width:100%;height:${h}px;border-radius:6px 6px 0 0;background:${s.actual ? 'var(--violeta-medio)' : 'var(--lila)'}"></div></div>
      <span style="font-size:11px" class="tenue">S${s.numero}${s.terminada || !s.actual ? ` · ${s.xp?.total || 0}` : ''}</span></div>`;
  }).join('');
  const ultima = [...semanas].reverse().find((s) => s.terminada && !s.enPausa);
  const x = ultima?.xp;
  return `<section class="tarjeta" aria-label="Puntos de cada semana">
    <div class="etiqueta">Puntos de cada semana</div>
    <div class="fila" style="align-items:flex-end;gap:8px">${barras}</div>
    ${x ? `<p class="pequeno tenue">Semana ${ultima.numero}: evaluación ${x.evaluacion} · misión ${x.mision} · constancia ${x.constancia} · retos ${x.retos} = <b>${x.total}</b></p>` : ''}
  </section>`;
}

function tarjetaCriterios(ctx) {
  const filas = criteriosDelCurso(ctx.curso).filter((c) => ctx.valoraciones[c.id]).map((c) =>
    `<div class="fila pequeno"><span>${esc(c.codigo)} · ${esc(c.nombre)}</span>${segmentos(ctx.valoraciones[c.id].valor)}</div>`).join('');
  return `<section class="tarjeta" aria-label="Criterios"><div class="etiqueta">Última valoración de cada criterio</div>${filas || '<p class="pequeno tenue">Todavía no hay valoraciones.</p>'}</section>`;
}

function tarjetaMinimos(ctx) {
  const filas = ctx.minimos.map((m) => {
    const ins = (ctx.curso.insignias || []).find((i) => i.id === m.insignias?.[0]);
    const estado = m.pendienteEvaluacion ? 'al final del trimestre' : m.exento ? 'exento' : `${m.conseguidas} de ${m.requeridas}`;
    return `<li class="fila pequeno">
      <span class="fila" style="justify-content:flex-start">${ins ? iconoInsignia({ ...ins, obtenida: m.cumplido }, { tam: 30 }) : ''}<span>${esc(m.texto)}${m.detalle ? `<br><span class="tenue">${esc(m.detalle)}</span>` : ''}</span></span>
      <b style="color:${m.cumplido ? 'var(--teal)' : 'var(--tenue)'};white-space:nowrap">${m.cumplido ? 'Cumplido' : esc(estado)}</b></li>`;
  }).join('');
  return `<section class="tarjeta" aria-label="Mínimos para promocionar"><div class="etiqueta">Mínimos para promocionar</div><ul class="lista-limpia">${filas}</ul></section>`;
}

function galeria(ctx) {
  const grupos = [
    ['dominio', 'Insignias de dominio'], ['hito', 'Hitos del curso'], ['constancia', 'Constancia y estudio repartido'], ['reto', 'Retos de temporada'],
  ];
  return grupos.map(([tipo, titulo]) => {
    const lista = ctx.insignias.filter((i) => i.tipo === tipo).sort((a, b) => Number(b.obtenida) - Number(a.obtenida));
    if (!lista.length) return '';
    const n = lista.filter((i) => i.obtenida).length;
    return `<section class="tarjeta" aria-label="${titulo}"><div class="fila"><div class="etiqueta">${titulo}</div><span class="pequeno tenue">${n} de ${lista.length}</span></div>
      <div class="galeria">${lista.map((i) => itemInsignia(i)).join('')}</div></section>`;
  }).join('');
}

export function vistaProgreso(ctx) {
  const t = ctx.trimestre;
  return `${cabecera({ titulo: 'Progreso', sub: `${t.nombre} «${t.titulo}» · semana ${ctx.semana?.numero ?? '-'} de ${t.semanas}` })}
    ${tarjetaRango(ctx)}
    <a class="tarjeta tarjeta--oscura" href="#/alumno/liga" style="text-decoration:none">
      <div class="fila" style="justify-content:flex-start">${medallaLiga(ctx.liga.actual, { tam: 52, estado: 'actual' })}
      <div><div class="etiqueta" style="color:#CFC2FF">Liga Histórica</div><b>Nivel ${ctx.liga.actual} · ${esc(ctx.liga.niveles[ctx.liga.actual - 1].nombre)}</b></div></div></a>
    ${tarjetaSemanas(ctx)}
    ${tarjetaMinimos(ctx)}
    ${galeria(ctx)}
    ${tarjetaCriterios(ctx)}`;
}

export function vistaLiga(ctx) {
  const liga = ctx.liga;
  const actual = liga.niveles[liga.actual - 1];
  const proximos = liga.niveles.filter((n) => n.n > liga.actual).slice(0, 3);
  const reconocidos = liga.niveles.filter((n) => n.estado === 'reconocido' || n.estado === 'completado');
  const insignias = actual.insignias.length
    ? actual.insignias.map((i) => `<div class="fila pequeno" style="justify-content:flex-start">${iconoInsignia(i, { tam: 40 })}<span>«${esc(i.nombre)}»<br><span style="color:#CFC2FF">${i.obtenida ? 'conseguida' : 'pendiente'}</span></span></div>`).join('')
    : `<p class="pequeno">${esc(actual.hito)}</p>`;
  return `${cabecera({ titulo: 'Liga Histórica', sub: 'Tu nivel general. No se reinicia nunca.', volver: { href: '#/alumno/progreso', texto: 'Progreso' } })}
    <section class="tarjeta tarjeta--oscura" aria-label="Nivel actual">
      <div class="fila" style="justify-content:flex-start">${medallaLiga(actual.n, { tam: 72, estado: 'actual' })}
        <div><div class="etiqueta" style="color:#CFC2FF">Nivel ${actual.n} · ${actual.obtenidas} de ${actual.insignias.length || '-'} insignias</div>
        <div class="titulo-tarjeta">${esc(actual.nombre)} (${esc(actual.fechas)})</div></div></div>
      ${insignias}
      <p class="pequeno" style="color:#CFC2FF">Al completarlo se desbloquea la escucha: ${esc(actual.escucha)}.</p>
    </section>
    <section class="tarjeta" aria-label="Próximos niveles"><div class="etiqueta">Próximos niveles</div>
      ${proximos.map((n) => `<div class="nivel-liga">${medallaLiga(n.n, { tam: 48 })}<p class="pequeno"><b>${n.n} · ${esc(n.nombre)}</b><br><span class="tenue">${esc(n.hito)}</span></p></div>`).join('')}
    </section>
    ${reconocidos.length ? `<section class="tarjeta" aria-label="Niveles conseguidos"><div class="etiqueta">Niveles conseguidos o reconocidos</div>
      <div class="galeria">${reconocidos.map((n) => `<div class="galeria__item">${medallaLiga(n.n, { tam: 52, estado: n.estado })}<span>${esc(n.nombre.split(' ').slice(-1)[0])}</span><span class="tenue">${esc(n.escucha)}</span></div>`).join('')}</div></section>` : ''}
    <section class="tarjeta tarjeta--punteada" aria-label="Biblioteca"><div class="etiqueta">Biblioteca</div>
      <p class="pequeno">Además de la Liga, la biblioteca tiene fichas de violinistas como ${VIOLINISTAS_BIBLIOTECA.map((v) => `${esc(v.nombre)} (${esc(v.fechas)})`).join(', ')}.</p></section>`;
}
