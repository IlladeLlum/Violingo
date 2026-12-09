// Docente: vista de estudio de la programación didáctica del curso, organizada por trimestres y unidades didácticas.
// Muestra lo que trae el archivo del curso (los textos originales, en su idioma) y avisa de las incoherencias.
import { esc } from '../../ui/componentes.js';
import { iconoInsignia } from '../../ui/iconos.js';
import { avisosCoherencia, indicesRelaciones, misionesDeUd, rangosTexto, nombresTablas } from '../../engine/coherencia.js';
import { semanasDeTrimestre } from '../../engine/calendario.js';
import { cabeceraDocente, pestanas, nombreCursoCorto, selectorCurso } from './comun.js';

export const PESTANAS_PROG = [['mapa', 'Mapa por trimestres'], ['relaciones', 'Relaciones'], ['rubrica', 'Rúbrica'], ['competencias', 'Competencias'], ['minimos', 'Mínimos'], ['repertorio', 'Repertorio']];
const TIPOS = { estructural: ['Estructurales', 'UD estructural'], tecnica: ['Técnicas', 'UD técnica'], repertorio: ['Repertorio', 'UD de repertorio'] };
const SIMBOLOS = { principal: ['●', 'trabajo principal'], seguimiento: ['○', 'presencia puntual o seguimiento'] };

function cursoDe(ctx) {
  const cursos = Object.values(ctx.cursos);
  return ctx.cursos[ctx.app.ui.cursoProgramacion] || ctx.cursos[ctx.estado.alumnos[ctx.estado.alumnoActivo]?.curso] || cursos[0];
}

function codigos(lista, textos = {}, { vacio = '—' } = {}) {
  if (!lista?.length) return `<span class="tenue">${vacio}</span>`;
  return `<span class="codigos">${lista.map((c) => `<span class="codigo-chip" ${textos[c] ? `title="${esc(textos[c])}"` : ''}>${esc(c)}</span>`).join('')}</span>`;
}

function textosDe(lista, campo = 'texto') {
  return Object.fromEntries((lista || []).map((x) => [x.id, x.nombre && campo === 'texto' ? `${x.nombre}. ${x.texto || ''}` : x[campo]]));
}

function listaCodigos(items) {
  if (!items?.length) return '<p class="pequeno tenue">—</p>';
  return `<ul class="lista-codigos">${items.map((x) => `<li><b>${esc(x.id)}</b><span>${esc(x.texto)}</span></li>`).join('')}</ul>`;
}

function avisosHtml(avisos, { titulo = true } = {}) {
  if (!avisos.length) return '<p class="pequeno tenue">Sin avisos de coherencia.</p>';
  return `${titulo ? `<b class="pequeno">${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'} de coherencia</b>` : ''}
    <ul class="avisos-prog">${avisos.map((a) => `<li class="aviso-prog aviso-prog--${a.gravedad}">${esc(a.texto)}</li>`).join('')}</ul>`;
}

function nombreTri(curso, id) {
  return curso.calendario.trimestres.find((t) => t.id === id)?.nombre || id;
}

// ---------- Mapa por trimestres y ficha de la UD ----------

function fichaUd(ctx, curso, ud, coh) {
  const P = curso.programacion || {};
  const o = ud.original || {};
  const ix = indicesRelaciones(curso);
  const principal = Object.entries(ud.trimestres || {}).filter(([, r]) => r === 'principal').map(([t]) => nombreTri(curso, t));
  const kicker = [TIPOS[ud.tipo]?.[1] || 'UD', principal.join(' y '), ud.intervenciones ? `${ud.intervenciones} intervenciones` : ''].filter(Boolean).join(' · ');
  const objTextos = { ...textosDe(P.objetivos), ...textosDe(o.objetivos) };
  const caTextos = { ...textosDe(P.criteriosEvaluacion), ...textosDe(o.criterios) };
  const criterios = (ud.criteriosEvaluacion || []).map((c) => {
    const cal = [...(ix.critCal.get(c) || [])].map((q) => (curso.rubrica.bloques.flatMap((b) => b.criterios).find((x) => x.id === q)?.codigo || q));
    return `<li><b>${esc(c)}</b><span>${cal.length ? `<span class="flecha-cq">→ ${esc(cal.join(', '))}</span> ` : ''}${esc(caTextos[c] || '')}</span></li>`;
  }).join('');
  const misiones = misionesDeUd(curso, ud.id);
  const materiales = (P.materiales || []).filter((m) => (m.uds || []).includes(ud.id));
  const glos = P.glosario || {};
  const avisos = coh.porUd[ud.id] || [];
  const seccion = (clave, titulo, cuerpo) => (cuerpo ? `<details class="desplegable" data-clave="prog-${ud.id}-${clave}"><summary>${titulo}</summary>${cuerpo}</details>` : '');
  const parrafo = (t) => (t ? `<p class="texto-original">${esc(t)}</p>` : '');
  const fases = (o.fases || []).length ? `<ol class="fases">${o.fases.map((f) => `<li><b>${esc(f.id)} ${esc(f.texto)}</b>${f.actividades.length ? `<ul>${f.actividades.map((a) => `<li>${esc(a.id)} ${esc(a.texto)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>` : '';
  const diversidad = o.diversidad ? (o.diversidad.texto ? parrafo(o.diversidad.texto) : `<p class="texto-original"><b>Refuerzo.</b> ${esc(o.diversidad.refuerzo || '')}</p><p class="texto-original"><b>Ampliación.</b> ${esc(o.diversidad.ampliacion || '')}</p>`) : '';
  const vinculacion = (o.vinculacion || []).length ? `<ul class="lista-codigos">${o.vinculacion.map((c) => `<li><b>${esc(c)}</b><span>${esc(glos[c] || '')}</span></li>`).join('')}</ul>` : '';
  return `<article class="tarjeta ud-ficha" id="ficha-ud" tabindex="-1">
    <span class="etiqueta etiqueta--azul">${esc(kicker)}</span>
    <h2 class="ud-ficha__titulo">${esc(ud.id)} · ${esc(ud.titulo)}</h2>
    ${o.tituloOriginal && !o.tituloOriginal.endsWith(ud.titulo) ? `<p class="pequeno tenue">${esc(o.tituloOriginal)}</p>` : ''}
    ${o.temporalizacion ? `<p><b>Temporalización.</b> <span class="texto-original">${esc(o.temporalizacion)}</span></p>` : ''}
    <div class="ud-ficha__datos">
      <div><span class="etiqueta">Objetivos</span>${codigos(ud.objetivos, objTextos)}</div>
      <div><span class="etiqueta">Competencias</span>${codigos(ud.competencias, textosDe(o.competencias))}</div>
      <div><span class="etiqueta">Evaluación</span>${codigos([...(ud.procedimientos || []), ...(ud.instrumentos || [])], { ...textosDe(P.procedimientos), ...textosDe(P.instrumentos) })}</div>
      <div><span class="etiqueta">Misiones del banco</span>${misiones.length ? misiones.map((m) => `<span class="pequeno">${esc(m.trimestre.nombre)}: ${m.semanas.length === 1 ? 'semana' : 'semanas'} ${esc(rangosTexto(m.semanas))}</span>`).join('<br>') : '<span class="tenue pequeno">Ninguna todavía</span>'}</div>
    </div>
    <div><span class="etiqueta">Criterios de evaluación y de calificación</span><ul class="lista-codigos">${criterios || '<li class="tenue">—</li>'}</ul></div>
    ${ud.resumen ? `<p><b>Contenidos.</b> ${esc(ud.resumen)}</p>` : ''}
    ${seccion('contenidos', 'Contenidos (texto original)', parrafo(o.contenidos))}
    ${seccion('objetivos', 'Objetivos (texto de la ficha)', o.objetivos?.length ? listaCodigos(o.objetivos) : '')}
    ${seccion('justificacion', 'Justificación', parrafo(o.justificacion))}
    ${seccion('vinculacion', 'Vinculación curricular', vinculacion)}
    ${seccion('competencias', 'Competencias clave y capacidades', o.competencias?.length ? listaCodigos(o.competencias) : '')}
    ${seccion('fases', 'Fases y actividades', fases)}
    ${seccion('metodologia', 'Metodología', parrafo(o.metodologia))}
    ${seccion('diversidad', 'Atención a la diversidad', diversidad)}
    ${seccion('tic', 'TIC', parrafo(o.tic))}
    ${seccion('recursos', 'Recursos', parrafo(o.recursos))}
    ${seccion('materiales', 'Repertorio, estudios y materiales', materiales.map((m) => parrafo(m.texto)).join(''))}
    ${seccion('evaluacion', 'Evaluación de la UD', o.criterios?.length || o.procedimientos?.length ? `${listaCodigos(o.criterios)}${listaCodigos(o.procedimientos)}${listaCodigos(o.instrumentos)}` : '')}
    <div class="ud-ficha__avisos">${avisosHtml(avisos)}</div>
  </article>`;
}

function vistaMapa(ctx, curso, coh) {
  const ui = ctx.app.ui.prog || {};
  const tri = ui.trimestre || 'todo';
  const tipo = ui.tipo || 'todas';
  const trimestres = curso.calendario.trimestres;
  const uds = (curso.uds || []).filter((u) => (tipo === 'todas' || u.tipo === tipo) && (tri === 'todo' || u.trimestres?.[tri]));
  const elegida = (curso.uds || []).find((u) => u.id === ctx.ruta.extra[0]) || uds[0] || (curso.uds || [])[0];
  const celda = (u, t) => {
    const r = u.trimestres?.[t.id];
    const [s, texto] = SIMBOLOS[r] || ['—', 'sin trabajo específico'];
    return `<td class="simbolo ${r ? `simbolo--${r}` : ''}" aria-label="${esc(t.nombre)}: ${texto}">${s}</td>`;
  };
  const filas = uds.map((u) => {
    const n = (coh.porUd[u.id] || []).length;
    return `<tr ${elegida?.id === u.id ? 'class="fila-actual" aria-current="true"' : ''}>
      <th scope="row"><a href="#/docente/programacion/mapa/${esc(u.id)}">${esc(u.id)} · ${esc(u.titulo)}</a></th>
      ${trimestres.map((t) => celda(u, t)).join('')}
      <td class="num">${n ? `<span class="chip chip--ambar">${n}</span>` : '<span class="tenue">0</span>'}</td></tr>`;
  }).join('');
  const segmento = (accion, valor, actual, texto) => `<button type="button" data-accion="${accion}" data-valor="${valor}" aria-pressed="${valor === actual}">${esc(texto)}</button>`;
  return `<div class="fila fila--envuelve filtros-prog">
      <div class="segmentado" role="group" aria-label="Trimestre">${segmento('prog-trimestre', 'todo', tri, 'Todo el curso')}${trimestres.map((t) => segmento('prog-trimestre', t.id, tri, t.nombre.replace(' trimestre', ''))).join('')}</div>
      <div class="segmentado" role="group" aria-label="Tipo de UD">${segmento('prog-tipo', 'todas', tipo, 'Todas')}${Object.entries(TIPOS).map(([id, [t]]) => segmento('prog-tipo', id, tipo, t)).join('')}</div>
    </div>
    <div class="prog-mapa">
      <section class="tarjeta">
        <div class="tabla-scroll"><table class="tabla tabla-mapa">
          <thead><tr><th scope="col">Unidad didáctica</th>${trimestres.map((t) => `<th scope="col" class="simbolo">${esc(t.nombre.replace(' trimestre', ''))}</th>`).join('')}<th scope="col" class="num">Avisos</th></tr></thead>
          <tbody>${filas || `<tr><td colspan="${trimestres.length + 2}" class="tenue">No hay UD con este filtro.</td></tr>`}</tbody></table></div>
        <p class="pequeno tenue">● trabajo principal · ○ presencia puntual o seguimiento · — sin trabajo específico</p>
        ${coh.generales.length ? `<details class="desplegable" data-clave="prog-generales" open><summary>Avisos de toda la programación (${coh.generales.length})</summary>${avisosHtml(coh.generales, { titulo: false })}</details>` : ''}
      </section>
      ${elegida ? fichaUd(ctx, curso, elegida, coh) : ''}
    </div>`;
}

// ---------- Relaciones ----------

function marcaMatriz(enFicha, enTabla) {
  if (enFicha && enTabla) return '<span class="marca marca--ambos" aria-label="en la ficha y en la tabla">●</span>';
  if (enTabla) return '<span class="marca marca--tabla" aria-label="solo en la tabla de relaciones">○</span>';
  if (enFicha) return '<span class="marca marca--ficha" aria-label="solo en la ficha">■</span>';
  return '';
}

function vistaRelaciones(ctx, curso) {
  const P = curso.programacion || {};
  const tablas = nombresTablas(curso);
  const rel = P.relaciones || [];
  if (!rel.length) return '<section class="tarjeta"><p>Este curso no trae la tabla de relaciones entre objetivos, criterios y UD.</p></section>';
  const ix = indicesRelaciones(curso);
  const objTextos = textosDe(P.objetivos);
  const bloques = Object.fromEntries((P.bloquesContenido || []).map((b) => [b.id, b.nombre]));
  const caTextos = textosDe(P.criteriosEvaluacion);
  const filas = rel.map((r) => `<tr>
      <th scope="row"><span title="${esc(objTextos[r.objetivo] || '')}">${esc(r.objetivo)}</span></th>
      <td>${codigos(r.bloques, bloques)}</td><td>${codigos(r.criterios, caTextos)}</td>
      <td class="pequeno">${esc(r.calificacionTexto || r.calificacion.join(', '))}</td>
      <td>${codigos(r.instrumentos, textosDe(P.instrumentos))}</td><td>${codigos(r.uds)}</td><td class="pequeno">${esc(r.temporalizacion || '')}</td></tr>`).join('');
  const uds = curso.uds || [];
  const objetivos = (P.objetivos || []).map((o) => o.id);
  const criterios = (P.criteriosEvaluacion || []).map((c) => c.id);
  const matriz = (filasIds, enFicha, enTabla, textos) => `<div class="tabla-scroll"><table class="tabla tabla--compacta matriz">
      <thead><tr><th scope="col"></th>${uds.map((u) => `<th scope="col" title="${esc(u.titulo)}">${esc(u.id.replace('UD', ''))}</th>`).join('')}</tr></thead>
      <tbody>${filasIds.map((id) => `<tr><th scope="row" title="${esc(textos[id] || '')}">${esc(id)}</th>${uds.map((u) => `<td>${marcaMatriz(enFicha(u, id), enTabla(u, id))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const objTabla = (u, o) => ix.objUds.get(o)?.has(u.id);
  const caTabla = (u, c) => [...(ix.critObj.get(c) || [])].some((o) => ix.objUds.get(o)?.has(u.id));
  return `<section class="tarjeta">
      <span class="etiqueta etiqueta--azul">Objetivos, contenidos, criterios e instrumentos (${esc(tablas.relaciones)})</span>
      <div class="tabla-scroll"><table class="tabla tabla--compacta">
        <thead><tr><th scope="col">Objetivo</th><th scope="col">Bloques</th><th scope="col">Criterios de evaluación</th><th scope="col">Calificación</th><th scope="col">Instrumentos</th><th scope="col">UD</th><th scope="col">Temporalización</th></tr></thead>
        <tbody>${filas}</tbody></table></div>
      <p class="pequeno tenue">Pasa el ratón por un código para leer su texto.</p>
    </section>
    <div class="rejilla-docente">
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Objetivos en las fichas de UD y en la ${esc(tablas.relaciones)}</span>${matriz(objetivos, (u, o) => (u.objetivos || []).includes(o), objTabla, objTextos)}</section>
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Criterios de evaluación en las fichas y en la ${esc(tablas.relaciones)}</span>${matriz(criterios, (u, c) => (u.criteriosEvaluacion || []).includes(c), caTabla, caTextos)}</section>
    </div>
    <p class="pequeno tenue leyenda-matriz"><span class="marca marca--ambos">●</span> en la ficha y en la tabla · <span class="marca marca--tabla">○</span> solo en la tabla · <span class="marca marca--ficha">■</span> solo en la ficha. Una fila vacía es un objetivo o criterio que no trabaja ninguna UD.</p>
    <div class="rejilla-docente">
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Objetivos</span>${listaCodigos(P.objetivos)}</section>
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Criterios de evaluación</span>${listaCodigos(P.criteriosEvaluacion)}</section>
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Procedimientos de evaluación</span>${listaCodigos((P.procedimientos || []).map((p) => ({ id: p.id, texto: `${p.nombre}. ${p.texto}` })))}</section>
      <section class="tarjeta"><span class="etiqueta etiqueta--azul">Instrumentos de evaluación</span>${listaCodigos(P.instrumentos)}</section>
    </div>
    ${(P.bloquesContenido || []).length ? `<section class="tarjeta"><span class="etiqueta etiqueta--azul">Bloques de contenido</span>
      ${P.bloquesContenido.map((b) => `<details class="desplegable" data-clave="prog-bloque-${esc(b.id)}"><summary>${esc(b.id)} · ${esc(b.nombre)}</summary><p class="texto-original">${esc(b.contenidos.join('; '))}.</p></details>`).join('')}</section>` : ''}
    ${Object.keys(P.glosario || {}).length ? `<section class="tarjeta"><details class="desplegable" data-clave="prog-glosario"><summary>Objetivos del currículo (vinculación curricular)</summary><ul class="lista-codigos">${Object.entries(P.glosario).map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul></details></section>` : ''}`;
}

// ---------- Rúbrica ----------

function vistaRubrica(ctx, curso) {
  const idioma = ctx.app.ui.prog?.idioma || 'original';
  const ix = indicesRelaciones(curso);
  const niveles = curso.rubrica.niveles || [];
  const tieneOriginal = curso.rubrica.bloques.some((b) => b.criterios.some((c) => c.descriptoresOriginal));
  const porTrimestre = (q) => curso.calendario.trimestres.map((t) => {
    const n = semanasDeTrimestre(t).filter((s) => (curso.misiones || []).find((m) => m.id === s.clave)?.criterios?.includes(q.id)).length;
    return `${t.nombre.replace(' trimestre', '')}: ${n}`;
  }).join(' · ');
  return `${tieneOriginal ? `<div class="segmentado" role="group" aria-label="Idioma de los descriptores">
      <button type="button" data-accion="prog-idioma" data-valor="original" aria-pressed="${idioma === 'original'}">Texto original</button>
      <button type="button" data-accion="prog-idioma" data-valor="traduccion" aria-pressed="${idioma === 'traduccion'}">Traducción</button></div>` : ''}
    <p class="pequeno tenue">Niveles: ${niveles.map((n) => `${esc(n.nombre)} (${esc(n.nota || '')})`).join(' · ')}</p>
    ${curso.rubrica.bloques.map((b) => `<section class="tarjeta">
      <div class="fila"><span class="etiqueta etiqueta--azul">${esc(b.nombre)}</span><b>${b.peso ?? '—'} %</b></div>
      ${b.criterios.map((q) => {
        const d = idioma === 'original' && q.descriptoresOriginal ? q.descriptoresOriginal : q.descriptores || {};
        const cas = [...(ix.calCrit.get(q.id) || [])];
        return `<details class="desplegable" data-clave="prog-cq-${esc(q.id)}"><summary>${esc(q.codigo)} · ${esc(idioma === 'original' && q.nombreOriginal ? q.nombreOriginal : q.nombre)} <span class="tenue">· ${q.peso ?? '—'} %${cas.length ? ` · ${esc(cas.join(', '))}` : ''}</span></summary>
          <dl class="descriptores">${[4, 3, 2, 1].map((n) => `<dt>${n} · ${esc(niveles.find((x) => x.valor === n)?.nombre || '')}</dt><dd>${d[n] ? esc(d[n]) : '<span class="tenue">Pendiente</span>'}</dd>`).join('')}</dl>
          <p class="pequeno tenue">Misiones del banco que lo valoran · ${esc(porTrimestre(q))}</p></details>`;
      }).join('')}</section>`).join('')}`;
}

// ---------- Competencias ----------

function vistaCompetencias(ctx, curso) {
  const P = curso.programacion || {};
  const grupos = P.competencias || [];
  if (!grupos.length) return '<section class="tarjeta"><p>Este curso no trae la tabla de competencias.</p></section>';
  const ids = new Set((curso.uds || []).map((u) => u.id));
  const citado = (cod) => (curso.uds || []).filter((u) => (u.competencias || []).includes(cod)).map((u) => u.id);
  return `<div class="rejilla-docente">${grupos.map((g) => `<section class="tarjeta pila">
      <span class="etiqueta etiqueta--azul">${esc(g.id)}</span><b>${esc(g.nombre)}</b>
      <div class="pequeno">UD de la ${esc(nombresTablas(curso).competencias)}: <span class="codigos">${(g.uds || []).map((u) => `<span class="codigo-chip ${ids.has(u) ? '' : 'codigo-chip--error'}" ${ids.has(u) ? '' : 'title="No existe esta UD"'}>${esc(u)}</span>`).join('')}</span></div>
      <ul class="lista-codigos">${(g.descriptores || []).map((d) => {
        const en = citado(d.id);
        return `<li><b>${esc(d.id)}</b><span>${esc(d.texto)}<br><span class="pequeno tenue">${en.length ? `Lo citan las fichas de ${esc(en.join(', '))}` : 'Ninguna ficha de UD lo cita'}</span></span></li>`;
      }).join('')}</ul></section>`).join('')}</div>`;
}

// ---------- Mínimos y repertorio ----------

function vistaMinimos(ctx, curso) {
  const insignias = Object.fromEntries((curso.insignias || []).map((i) => [i.id, i]));
  const donde = (id) => (curso.misiones || []).filter((m) => (m.insignias || []).includes(id) || (m.hitos || []).includes(id)).map((m) => m.id.replace('-S', ' · semana '));
  return `<p class="pequeno tenue">Los mínimos exigibles se siguen con insignias: el docente las concede y cuentan para la Liga y para estos mínimos.</p>
    <div class="rejilla-docente">${(curso.minimos || []).map((m) => `<section class="tarjeta pila">
      <span class="etiqueta etiqueta--azul">${esc(m.id)}</span><b>${esc(m.texto)}</b>${m.detalle ? `<span class="pequeno">${esc(m.detalle)}</span>` : ''}
      ${m.tipo === 'rubrica' ? '<p class="pequeno tenue">Se decide con la rúbrica en la evaluación del trimestre.</p>' : `<span class="pequeno">Hacen falta ${m.requeridas} de ${(m.insignias || []).length}:</span>
      <ul class="lista-limpia pila">${(m.insignias || []).map((id) => {
        const i = insignias[id];
        const d = donde(id);
        return `<li class="fila insignia-val">${i ? iconoInsignia({ ...i, obtenida: true }, { tam: 34 }) : ''}<span class="pequeno"><b>${esc(i?.nombre || id)}</b><br><span class="tenue">${d.length ? `En el banco: ${esc(d.join(', '))}` : 'Todavía no hay ninguna misión que la trabaje'}</span></span></li>`;
      }).join('')}</ul>`}
    </section>`).join('')}</div>`;
}

function vistaRepertorio(ctx, curso) {
  const P = curso.programacion || {};
  const rep = curso.repertorio || {};
  const campo = (k, v) => {
    if (!v || (Array.isArray(v) && !v.length)) return '';
    const etiquetas = { obra: 'Obra', alternativas: 'Alternativas', estudios: 'Estudios', escalas: 'Escalas', arco: 'Arco', dobles: 'Dobles cuerdas' };
    return `<div><span class="etiqueta">${esc(etiquetas[k] || k)}</span>${Array.isArray(v) ? `<ul class="lista-limpia pequeno">${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="pequeno">${esc(v)}</p>`}</div>`;
  };
  return `<div class="rejilla-docente">${curso.calendario.trimestres.map((t) => `<section class="tarjeta pila">
      <span class="etiqueta etiqueta--azul">${esc(t.nombre)}${t.titulo ? ` · ${esc(t.titulo)}` : ''}</span>
      ${rep[t.id] ? Object.entries(rep[t.id]).map(([k, v]) => campo(k, v)).join('') : '<p class="pequeno tenue">Sin repertorio.</p>'}</section>`).join('')}</div>
    ${(P.materiales || []).length ? `<section class="tarjeta"><span class="etiqueta etiqueta--azul">Repertorio, estudios y materiales por UD${P.tablas?.materiales ? ` (${esc(P.tablas.materiales)})` : ''}</span>
      ${P.materiales.map((m, i) => `<details class="desplegable" data-clave="prog-mat-${i}"><summary>${esc(m.titulo || m.uds.map((u) => `${u} · ${(curso.uds || []).find((x) => x.id === u)?.titulo || ''}`).join(', '))}</summary><p class="texto-original">${esc(m.texto)}</p></details>`).join('')}</section>` : ''}`;
}

export function vistaProgramacion(ctx) {
  const curso = cursoDe(ctx);
  const pestana = PESTANAS_PROG.some(([id]) => id === ctx.ruta.parametro) ? ctx.ruta.parametro : 'mapa';
  const coh = avisosCoherencia(curso);
  const P = curso.programacion || {};
  const vistas = { mapa: vistaMapa, relaciones: vistaRelaciones, rubrica: vistaRubrica, competencias: vistaCompetencias, minimos: vistaMinimos, repertorio: vistaRepertorio };
  return `<div class="prog">
    ${cabeceraDocente({
      titulo: `Programación de ${nombreCursoCorto(curso)}`,
      sub: `Vista de estudio: ${P.titulo ? esc(P.titulo) : 'la programación del curso'}, organizada por trimestres y unidades didácticas.${P.idioma && P.idioma !== 'es' ? ' Los textos de la programación se muestran en su idioma original.' : ''}`,
      derecha: `${selectorCurso(ctx, { valor: curso.id, cambio: 'curso-programacion', todos: false, id: 'curso-programacion' })}<span class="chip ${coh.todos.length ? 'chip--ambar' : 'chip--teal'}">${coh.todos.length} avisos de coherencia</span>`,
    })}
    ${pestanas(PESTANAS_PROG.map(([id, texto]) => [`#/docente/programacion/${id}`, id === 'relaciones' && P.tablas?.relaciones ? `${texto} (${P.tablas.relaciones})` : texto, id]), pestana, { etiqueta: 'Secciones de la programación' })}
    ${vistas[pestana](ctx, curso, coh)}
  </div>`;
}

// En pantallas estrechas, al elegir una UD se baja hasta su ficha.
export function montarProgramacion(ctx) {
  if (ctx.ruta.parametro !== 'mapa' || !ctx.ruta.extra[0] || window.innerWidth >= 1000) return;
  setTimeout(() => document.getElementById('ficha-ud')?.scrollIntoView({ block: 'start' }), 0);
}
