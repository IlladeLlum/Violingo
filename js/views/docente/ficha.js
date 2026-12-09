// Docente: ficha del alumno con su historial, la evaluación trimestral, las insignias y mínimos, y sus ajustes.
import { esc, minutosTexto, tiraSemana, chip, barra } from '../../ui/componentes.js';
import { emblemaRango, iconoInsignia } from '../../ui/iconos.js';
import { TIPOS_HEXAD, ordenHexad, nombreTipo } from '../../data/hexad.js';
import { NIVELES_LIGA } from '../../data/liga.js';
import { evaluacionTrimestre } from '../../engine/evaluacion.js';
import { resolverParametros, FRANJAS } from '../../engine/parametros.js';
import { TIPOS_ALERTA } from '../../engine/alertas.js';
import { letraDia, fechaCorta } from '../../engine/fechas.js';
import { decimal } from '../../engine/texto.js';
import { contextoAlumno, misionDe, ESTADOS_MISION } from '../../contexto.js';
import { listaPausas, formularioPausa } from '../familia/familia.js';
import { cabeceraDocente, pestanas, nombreCursoCorto } from './comun.js';

const SECCIONES = [['resumen', 'Resumen'], ['evaluacion', 'Evaluación'], ['insignias', 'Insignias y mínimos'], ['ajustes', 'Ajustes']];

function estadoSemana(r = {}, s, hoy) {
  if (r.validada) return chip(ESTADOS_MISION[r.estado] || 'Validada', r.estado === 'repetir' ? 'ambar' : r.estado === 'lograda' ? 'teal' : '');
  if (r.enviada) return chip('Por valorar', 'azul');
  if (s.inicio > hoy) return r.misionPropia ? chip('Pactada', 'gris') : '';
  return s.fin < hoy ? chip('Sin entregar', 'ambar') : chip('En curso', 'gris');
}

function seccionResumen(ctx, c) {
  const a = c.alumno;
  const t = c.resumenT;
  const filas = t.semanas.filter((s) => (s.empezada && !s.antesAlta) || a.semanas?.[s.clave]?.misionPropia).map((s) => {
    const r = a.semanas?.[s.clave] || {};
    const m = misionDe(c.curso, s, r);
    return `<tr ${s.actual ? 'class="fila-actual"' : ''}>
      <th scope="row">${s.numero}</th>
      <td>${esc(m?.titulo || '—')}${r.misionPropia ? ' <span class="tenue pequeno">(pactada)</span>' : ''}</td>
      <td>${s.enPausa ? chip('En pausa', 'gris') : estadoSemana(r, s, c.hoy)}</td>
      <td class="num">${s.empezada ? s.resumen.diasEstudio : ''}</td>
      <td class="num">${s.empezada ? s.resumen.minutosReales : ''}</td>
      <td class="num">${s.xp ? s.xp.total : ''}</td>
      <td class="acciones-celda">${s.empezada && !s.enPausa ? `<a href="#/docente/valorar/${esc(a.codigo)}/${s.clave}">Valorar</a>` : ''}
        ${!r.validada ? `<a href="#/docente/misiones/${esc(a.codigo)}/${s.clave}">Pactar</a>` : ''}</td>
    </tr>`;
  }).join('');
  const alertas = ctx.alertas.filter((x) => x.codigo === a.codigo);
  const propuestas = (a.propuestas || []).slice().reverse();
  return `<div class="cifras">
      <div class="cifra"><span>Rango del trimestre</span><b class="fila" style="justify-content:flex-start;gap:8px">${emblemaRango(t.actual.id, { tam: 28 })}${esc(t.actual.nombre)}</b><span class="pequeno tenue">${t.xpTotal} XP${t.siguiente ? ` · ${t.siguiente.nombre} a ${t.siguiente.xp}` : ''}</span></div>
      <div class="cifra"><span>Racha</span><b>${c.racha.dias} ${c.racha.dias === 1 ? 'día' : 'días'}</b></div>
      <div class="cifra"><span>Colofonia</span><b>${c.colofonia.saldo}</b><span class="pequeno tenue">${a.comodines?.stock || 0} comodines guardados</span></div>
      <div class="cifra"><span>Esta semana</span><b>${c.resumenSemana ? `${c.resumenSemana.diasEstudio} días` : '—'}</b><span class="pequeno tenue">${c.resumenSemana ? minutosTexto(c.resumenSemana.minutosReales) : ''}</span></div>
    </div>
    ${c.resumenSemana ? `<section class="tarjeta"><span class="etiqueta etiqueta--teal">Semana en curso</span>${tiraSemana(c.resumenSemana, { hoy: c.hoy, letra: letraDia })}</section>` : ''}
    <section class="tarjeta"><span class="etiqueta etiqueta--teal">${esc(c.trimestre.nombre)}: semana a semana</span>
      <div class="tabla-scroll"><table class="tabla">
        <thead><tr><th scope="col">Sem.</th><th scope="col">Misión</th><th scope="col">Estado</th><th scope="col" class="num">Días</th><th scope="col" class="num">Min.</th><th scope="col" class="num">XP</th><th scope="col"><span class="oculto-visual">Acciones</span></th></tr></thead>
        <tbody>${filas}</tbody></table></div>
    </section>
    <div class="rejilla-docente rejilla-docente--2">
      <section class="tarjeta"><span class="etiqueta etiqueta--teal">Alertas recientes</span>
        ${alertas.length ? `<ul class="lista-limpia pila">${alertas.map((x) => `<li class="pequeno"><b>${esc(TIPOS_ALERTA[x.id] || x.texto)}</b> · ${esc(x.detalle || '')} ${x.abierta ? chip('Abierta', 'ambar') : chip('Hablada', 'teal')}</li>`).join('')}</ul>` : '<p class="pequeno tenue">Ninguna.</p>'}
        <a class="pequeno" href="#/docente/alertas">Ir a las alertas</a></section>
      <section class="tarjeta"><span class="etiqueta etiqueta--teal">Propuestas del alumno</span>
        ${propuestas.length ? `<ul class="lista-limpia pila">${propuestas.map((x) => `<li class="pequeno">${x.tipo === 'reto' ? 'Reto' : 'Misión'} · «${esc(x.texto)}» ${chip(x.estado && x.estado !== 'pendiente' ? x.estado : 'pendiente', x.estado === 'aceptada' || x.estado === 'aprobada' ? 'teal' : 'gris')}</li>`).join('')}</ul>` : '<p class="pequeno tenue">Ninguna todavía.</p>'}
      </section>
    </div>`;
}

function seccionEvaluacion(ctx, c) {
  const triId = ctx.app.ui.fichaTrimestre && c.curso.calendario.trimestres.some((t) => t.id === ctx.app.ui.fichaTrimestre) ? ctx.app.ui.fichaTrimestre : c.trimestre.id;
  const tri = c.curso.calendario.trimestres.find((t) => t.id === triId);
  const ev = evaluacionTrimestre({ curso: c.curso, alumno: c.alumno, trimestre: tri });
  const niveles = c.curso.rubrica?.niveles || [];
  const nombreNivel = (m) => (m == null ? '' : niveles.find((n) => n.valor === Math.round(m))?.nombre || '');
  const bloques = ev.bloques.map((b) => `<tbody>
      <tr class="fila-bloque"><th scope="rowgroup" colspan="2">${esc(b.nombre)} <span class="tenue">· peso ${b.peso ?? '—'} %</span></th><td class="num"><b>${decimal(b.media, 2)}</b></td></tr>
      ${b.criterios.map((cr) => `<tr><th scope="row">${esc(cr.codigo)} · ${esc(cr.nombre)}</th>
        <td>${cr.valores.length ? cr.valores.map((v) => `<span class="valor-semana" title="Semana ${v.semana}">S${v.semana}: <b>${v.valor}</b></span>`).join(' ') : '<span class="tenue">Sin valorar</span>'}</td>
        <td class="num">${decimal(cr.media, 2)}</td></tr>`).join('')}
    </tbody>`).join('');
  return `<div class="fila fila--envuelve">${c.curso.calendario.trimestres.map((t) => `<button type="button" class="boton boton--mini ${t.id === tri.id ? 'boton--teal' : 'boton--claro'}" data-accion="ficha-trimestre" data-trimestre="${t.id}">${esc(t.nombre)}</button>`).join('')}</div>
    <div class="cifras">
      <div class="cifra"><span>Media global (de 1 a 4)</span><b>${decimal(ev.global, 2)}</b><span class="pequeno tenue">${esc(nombreNivel(ev.global))} · ${ev.valoradas} valoraciones</span></div>
      ${c.p.evaluacion?.equivalencia10
        ? `<div class="cifra cifra--azul"><span>Equivalencia orientativa de 1 a 10</span><b>${decimal(ev.nota10, 1)}</b><span class="pequeno tenue">${esc(ev.nivel?.nombre || '')} · el alumno no la ve</span></div>`
        : '<div class="cifra"><span>Equivalencia de 1 a 10</span><b class="tenue">Desactivada</b><span class="pequeno tenue">Se activa en <a href="#/docente/parametros/puntos">Parámetros</a></span></div>'}
    </div>
    <section class="tarjeta"><span class="etiqueta etiqueta--teal">Rúbrica: valoraciones validadas del trimestre</span>
      <div class="tabla-scroll"><table class="tabla tabla--rubrica"><thead><tr><th scope="col">Criterio</th><th scope="col">Valoraciones por semana</th><th scope="col" class="num">Media</th></tr></thead>${bloques}</table></div>
      <p class="pequeno tenue">Media de cada criterio; la de cada bloque se pondera con los pesos de los criterios y la global, con los de los bloques. La equivalencia multiplica la media global por 2,5.</p>
    </section>`;
}

function seccionInsignias(ctx, c) {
  const a = c.alumno;
  const dadas = new Set((a.insignias || []).map((x) => x.id));
  const boton = (i) => `<button type="button" class="boton boton--mini ${dadas.has(i.id) ? 'boton--claro' : 'boton--teal'}" data-accion="insignia-alternar" data-codigo="${esc(a.codigo)}" data-id="${esc(i.id)}">${dadas.has(i.id) ? 'Quitar' : 'Conceder'}</button>`;
  const item = (i) => `<li class="fila insignia-val">${iconoInsignia({ ...i, obtenida: dadas.has(i.id) }, { tam: 40 })}<span class="pequeno"><b>${esc(i.nombre)}</b>${i.descripcion ? `<br><span class="tenue">${esc(i.descripcion)}</span>` : ''}</span>${boton(i)}</li>`;
  const enLiga = new Set(Object.values(c.curso.liga?.niveles || {}).flat());
  const niveles = c.liga.niveles.filter((n) => n.insignias.length).map((n) => `<section class="tarjeta">
      <div class="fila"><b>Nivel ${n.n} · ${esc(NIVELES_LIGA[n.n - 1]?.nombre || '')}</b>${chip({ reconocido: 'Reconocido', completado: 'Completado', actual: 'Nivel actual', bloqueado: 'Bloqueado' }[n.estado] || n.estado, n.estado === 'completado' || n.estado === 'reconocido' ? 'teal' : n.estado === 'actual' ? '' : 'gris')}</div>
      <ul class="lista-limpia pila">${n.insignias.map(item).join('')}</ul></section>`).join('');
  const sueltas = (c.curso.insignias || []).filter((i) => i.tipo === 'dominio' && !enLiga.has(i.id));
  const minimos = c.minimos.map((m) => {
    const nota = a.notasExencion?.[m.id];
    const estado = m.pendienteEvaluacion ? chip('Se decide con la rúbrica', 'gris') : m.exento ? chip('Exento', 'azul') : m.cumplido ? chip('Cumplido', 'teal') : chip('Pendiente', 'ambar');
    return `<li class="pila pila--apretada">
      <div class="fila"><span><b>${esc(m.id)} · ${esc(m.texto)}</b>${m.detalle ? ` <span class="tenue pequeno">${esc(m.detalle)}</span>` : ''}</span>${estado}</div>
      ${m.requeridas && !m.pendienteEvaluacion ? barra((Math.min(m.conseguidas, m.requeridas) / m.requeridas) * 100, { clase: 'barra--teal', etiqueta: m.texto }) : ''}
      ${nota ? `<span class="pequeno tenue">Nota de la exención: ${esc(nota)}</span>` : ''}
      ${m.pendienteEvaluacion ? '' : `<div>${(a.exenciones || []).includes(m.id)
        ? `<button type="button" class="enlace pequeno" data-accion="minimo-exento" data-codigo="${esc(a.codigo)}" data-id="${esc(m.id)}">Quitar la exención</button>`
        : `<button type="button" class="enlace pequeno" data-accion="minimo-exento" data-codigo="${esc(a.codigo)}" data-id="${esc(m.id)}">Marcar como exento…</button>`}</div>`}
    </li>`;
  }).join('');
  return `<p class="pequeno tenue">Las insignias de dominio las concede el docente. Cuentan para los niveles de la Liga Histórica y para los mínimos exigibles.</p>
    <div class="rejilla-docente rejilla-docente--2"><div class="pila">${niveles}${sueltas.length ? `<section class="tarjeta"><b>Otras insignias de dominio</b><ul class="lista-limpia pila">${sueltas.map(item).join('')}</ul></section>` : ''}</div>
    <section class="tarjeta"><span class="etiqueta etiqueta--teal">Mínimos exigibles</span><ul class="lista-limpia pila">${minimos || '<li class="pequeno tenue">El curso no tiene mínimos.</li>'}</ul>
      <p class="pequeno tenue">Para las situaciones excepcionales justificadas, como una ausencia por motivos médicos, un mínimo se puede marcar como exento con una nota.</p></section></div>`;
}

function seccionAjustes(ctx, c) {
  const a = c.alumno;
  const orden = ordenHexad(a.hexad);
  const opciones = (sel) => TIPOS_HEXAD.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.nombre}</option>`).join('');
  const base = resolverParametros(c.curso, { ...a, tiempo: null });
  const propio = a.tiempo || {};
  const fila = (clave, texto) => `<tr><th scope="row">${texto}</th><td class="num">${base.tiempo[clave]} min</td><td class="num">${propio[clave] != null ? `<b>${propio[clave]} min</b>` : '<span class="tenue">—</span>'}</td></tr>`;
  return `<div class="rejilla-docente rejilla-docente--2">
    <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Datos del alumno</span>
      <div class="rejilla-2">
        <div class="campo"><label for="ficha-edad">Edad</label><input id="ficha-edad" type="number" min="6" max="25" value="${a.edad}" data-cambio="alumno-edad" data-codigo="${esc(a.codigo)}" data-repintar></div>
        <div class="campo"><label for="ficha-liga">Nivel de la Liga al darlo de alta</label><select id="ficha-liga" data-cambio="alumno-liga" data-codigo="${esc(a.codigo)}">${NIVELES_LIGA.map((n) => `<option value="${n.n}" ${n.n === c.liga.inicial ? 'selected' : ''}>${n.n} · ${esc(n.nombre)}</option>`).join('')}</select></div>
      </div>
      <p class="pequeno tenue">Franja: ${esc(FRANJAS[c.p.franja.id]?.nombre || '')}. Los niveles anteriores al de alta quedan reconocidos.</p>
      <div class="rejilla-2">
        <div class="campo"><label for="ficha-tipo1">Tipo de jugador</label><select id="ficha-tipo1" data-cambio="alumno-hexad" data-orden="1" data-codigo="${esc(a.codigo)}">${opciones(orden[0].id)}</select></div>
        <div class="campo"><label for="ficha-tipo2">Segundo tipo</label><select id="ficha-tipo2" data-cambio="alumno-hexad" data-orden="2" data-codigo="${esc(a.codigo)}">${opciones(orden[1].id)}</select></div>
      </div>
      <p class="pequeno tenue">${{ cuestionario: `Sale del cuestionario Hexad que ha respondido el alumno${a.hexadFecha ? ` el ${fechaCorta(a.hexadFecha)}` : ''}.`, docente: 'Lo has anotado tú.', provisional: 'Provisional: falta el cuestionario.' }[a.hexadOrigen] || 'Sale del cuestionario Hexad.'} Se puede corregir con lo que observas.</p>
      <details class="desplegable" data-clave="ficha-hexad"><summary>Anotar las medias del cuestionario (de 1 a 7)</summary>
        <div class="rejilla-3">${TIPOS_HEXAD.map((t) => `<div class="campo"><label for="hx-${t.id}">${esc(t.nombre)}</label><input id="hx-${t.id}" type="number" min="1" max="7" step="0.25" inputmode="decimal" value="${a.hexad?.[t.id] ?? ''}" data-cambio="alumno-hexad-valor" data-tipo="${t.id}" data-codigo="${esc(a.codigo)}" data-repintar></div>`).join('')}</div>
        <p class="pequeno tenue">Para cuando el cuestionario se pasa en papel o en un formulario del centro: la media de las cuatro frases de cada tipo.</p></details>
    </section>
    <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Tiempo de estudio</span>
      <table class="tabla tabla--compacta"><thead><tr><th scope="col"></th><th scope="col" class="num">Del curso</th><th scope="col" class="num">Solo para ${esc(a.codigo)}</th></tr></thead>
        <tbody>${fila('umbral', 'Umbral mínimo')}${fila('tope', 'Tope diario')}${fila('bloque', 'Bloque sugerido')}${fila('sesionLarga', 'Aviso de sesión larga')}</tbody></table>
      <button type="button" class="boton boton--secundario boton--teal-borde" data-accion="param-alumno" data-codigo="${esc(a.codigo)}">Ajustar el tiempo solo para ${esc(a.codigo)}</button>
    </section>
    <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Modo pausa</span>${listaPausas(c, { codigo: a.codigo })}
      <details class="desplegable"><summary>Activar una pausa</summary>${formularioPausa(c, { por: 'docente', codigo: a.codigo })}</details></section>
  </div>`;
}

export function vistaFichaAlumno(ctx) {
  const codigo = ctx.ruta.parametro;
  const a = ctx.estado.alumnos[codigo];
  if (!a || !ctx.cursos[a.curso]) {
    return `${cabeceraDocente({ titulo: 'Ficha del alumno', volver: { href: '#/docente/grupo', texto: 'Grupo' } })}<p>No se encuentra a ${esc(codigo)}.</p>`;
  }
  const c = contextoAlumno(ctx.app, a, ctx.ruta);
  const seccion = SECCIONES.some(([id]) => id === ctx.ruta.extra[0]) ? ctx.ruta.extra[0] : 'resumen';
  const tipos = `${nombreTipo(c.tipos.principal)} y ${nombreTipo(c.tipos.segundo).toLowerCase()}`;
  const cuerpo = { resumen: seccionResumen, evaluacion: seccionEvaluacion, insignias: seccionInsignias, ajustes: seccionAjustes }[seccion](ctx, c);
  return `${cabeceraDocente({
    titulo: a.codigo,
    sub: `${esc(nombreCursoCorto(c.curso))} · ${a.edad} años · ${esc(tipos)}${a.demo ? ' · ficticio' : ''}`,
    volver: { href: '#/docente/grupo', texto: 'Grupo' },
    derecha: `${ctx.estado.modo === 'real' ? `<a class="boton boton--teal" href="#/docente/respuesta/${esc(a.codigo)}">Respuesta para el alumno</a>` : ''}<a class="boton boton--secundario boton--teal-borde" href="#/docente/misiones/${esc(a.codigo)}">Pactar la misión</a>`,
  })}
    ${pestanas(SECCIONES.map(([id, texto]) => [`#/docente/alumno/${esc(a.codigo)}/${id}`, texto, id]), seccion, { etiqueta: 'Secciones de la ficha' })}
    ${cuerpo}`;
}
