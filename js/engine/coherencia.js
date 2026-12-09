// Avisos de coherencia de una programación didáctica: compara las fichas de las UD con la tabla de relaciones
// (objetivos, criterios de evaluación y UD), las competencias con su tabla y la rúbrica con el banco de misiones.
// Solo usa los datos que trae el archivo del curso: si falta una tabla, se salta sus comprobaciones.
import { listaY } from './texto.js';
import { semanasDeTrimestre } from './calendario.js';

const unico = (xs) => [...new Set(xs)];
const orden = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
const lista = (xs) => listaY(unico(xs).sort(orden));

function mapaDe(pares) {
  const m = new Map();
  for (const [k, v] of pares) {
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(v);
  }
  return m;
}

export function nombresTablas(curso) {
  const t = curso.programacion?.tablas || {};
  return {
    relaciones: t.relaciones || 'la tabla de relaciones',
    competencias: t.competencias || 'la tabla de competencias',
    rubrica: t.rubrica || 'la rúbrica',
  };
}

// Relaciones de la programación: objetivo ↔ criterios de evaluación ↔ UD ↔ criterios de calificación.
export function indicesRelaciones(curso) {
  const rel = curso.programacion?.relaciones || [];
  const objCrit = mapaDe(rel.flatMap((r) => r.criterios.map((c) => [r.objetivo, c])));
  const critObj = mapaDe(rel.flatMap((r) => r.criterios.map((c) => [c, r.objetivo])));
  const objUds = mapaDe(rel.flatMap((r) => r.uds.map((u) => [r.objetivo, u])));
  const critCal = mapaDe(rel.flatMap((r) => r.criterios.flatMap((c) => (r.calificacion || []).map((q) => [c, q]))));
  const calCrit = mapaDe(rel.flatMap((r) => (r.calificacion || []).flatMap((q) => r.criterios.map((c) => [q, c]))));
  return { rel, objCrit, critObj, objUds, critCal, calCrit };
}

function avisosDeUd(curso, ud, ix, tablas) {
  const out = [];
  const fichaO = new Set(ud.objetivos || []);
  const fichaCA = new Set(ud.criteriosEvaluacion || []);
  if (!ix.rel.length || (!fichaO.size && !fichaCA.size)) return out;
  const asignados = [...ix.objUds].filter(([, uds]) => uds.has(ud.id)).map(([o]) => o);

  // 1. La tabla de relaciones asigna objetivos (y sus criterios) que la ficha no recoge.
  const faltanO = asignados.filter((o) => !fichaO.has(o));
  if (faltanO.length) {
    const faltanCA = faltanO.flatMap((o) => [...(ix.objCrit.get(o) || [])]).filter((c) => !fichaCA.has(c));
    const todos = [...unico(faltanO).sort(orden), ...unico(faltanCA).sort(orden)];
    out.push({ tipo: 'relaciones', gravedad: 'media', ud: ud.id, codigos: todos,
      texto: `La ${tablas.relaciones} asigna ${listaY(todos)} a esta UD, pero la ficha no ${todos.length === 1 ? 'lo' : 'los'} recoge.` });
  }
  // 2. La ficha incluye objetivos sin sus criterios de evaluación.
  const sinCriterio = [...fichaO].map((o) => [o, [...(ix.objCrit.get(o) || [])].filter((c) => !fichaCA.has(c))]).filter(([, cs]) => cs.length);
  if (sinCriterio.length) {
    const os = sinCriterio.map(([o]) => o);
    const cs = sinCriterio.flatMap(([, c]) => c);
    out.push({ tipo: 'relaciones', gravedad: 'media', ud: ud.id, codigos: [...os, ...cs],
      texto: `La ficha incluye ${lista(os)}, pero no ${unico(cs).length === 1 ? 'su criterio' : 'sus criterios'}, ${lista(cs)}.` });
  }
  // 3. La ficha evalúa criterios sin incluir su objetivo.
  for (const c of [...fichaCA].sort(orden)) {
    const objs = [...(ix.critObj.get(c) || [])];
    if (objs.length && !objs.some((o) => fichaO.has(o))) {
      out.push({ tipo: 'relaciones', gravedad: 'media', ud: ud.id, codigos: [c, ...objs],
        texto: `La ficha evalúa ${c} sin incluir ${objs.length === 1 ? 'su objetivo' : 'sus objetivos'}, ${lista(objs)}.` });
    }
  }
  // 4. La ficha trabaja objetivos que la tabla de relaciones no vincula a esta UD.
  const noVinculados = [...fichaO].filter((o) => ix.objUds.has(o) && !ix.objUds.get(o).has(ud.id));
  if (noVinculados.length) {
    out.push({ tipo: 'relaciones', gravedad: 'info', ud: ud.id, codigos: noVinculados,
      texto: `La ficha trabaja ${lista(noVinculados)}, pero la ${tablas.relaciones} no ${noVinculados.length === 1 ? 'lo vincula' : 'los vincula'} a esta UD.` });
  }
  // 5. Competencias que la ficha cita y la tabla de competencias no vincula a esta UD.
  const grupos = curso.programacion?.competencias || [];
  if (grupos.length) {
    for (const cod of ud.competencias || []) {
      const g = grupos.find((x) => cod.startsWith(x.id) && /^\d+$/.test(cod.slice(x.id.length)));
      if (g && !(g.uds || []).includes(ud.id)) {
        out.push({ tipo: 'competencias', gravedad: 'info', ud: ud.id, codigos: [cod],
          texto: `La ficha cita ${cod}, pero la ${tablas.competencias} no vincula la ${g.id} a esta UD.` });
      }
    }
  }
  return out;
}

function trimestresConMisiones(curso) {
  return (curso.calendario?.trimestres || []).filter((t) => semanasDeTrimestre(t).some((s) => (curso.misiones || []).some((m) => m.id === s.clave)));
}

export function avisosCoherencia(curso) {
  const tablas = nombresTablas(curso);
  const ix = indicesRelaciones(curso);
  const P = curso.programacion || {};
  const uds = curso.uds || [];
  const porUd = {};
  for (const ud of uds) porUd[ud.id] = avisosDeUd(curso, ud, ix, tablas);
  const generales = [];

  // Criterios de evaluación y objetivos que no recoge ninguna ficha de UD.
  if (uds.some((u) => (u.criteriosEvaluacion || []).length)) {
    for (const c of P.criteriosEvaluacion || []) {
      if (!uds.some((u) => (u.criteriosEvaluacion || []).includes(c.id))) {
        generales.push({ tipo: 'cobertura', gravedad: 'alta', codigos: [c.id], texto: `${c.id} no aparece en ninguna ficha de UD: no se evalúa en ninguna unidad.` });
      }
    }
    for (const o of P.objetivos || []) {
      if (!uds.some((u) => (u.objetivos || []).includes(o.id))) {
        generales.push({ tipo: 'cobertura', gravedad: 'alta', codigos: [o.id], texto: `${o.id} no aparece en ninguna ficha de UD.` });
      }
    }
  }
  // Criterios de calificación sin criterio de evaluación en la tabla de relaciones.
  if (ix.rel.length) {
    for (const b of curso.rubrica?.bloques || []) {
      for (const q of b.criterios) {
        if (!ix.calCrit.has(q.id)) generales.push({ tipo: 'relaciones', gravedad: 'media', codigos: [q.id], texto: `${q.codigo || q.id} no está vinculado a ningún criterio de evaluación en la ${tablas.relaciones}.` });
      }
    }
  }
  // UD citadas en la tabla de competencias que no existen (por ejemplo, una errata).
  const idsUd = new Set(uds.map((u) => u.id));
  for (const g of P.competencias || []) {
    for (const u of g.uds || []) {
      if (!idsUd.has(u)) {
        const parecida = uds.find((x) => x.id.endsWith(u.replace(/^\D+/, '')) && x.id.replace(/\d+$/, '') !== u.replace(/\d+$/, ''));
        generales.push({ tipo: 'referencias', gravedad: 'media', codigos: [u], ud: parecida?.id,
          texto: `La ${tablas.competencias} cita «${u}» entre las UD de la ${g.id}, pero no existe esa UD${parecida ? `: ¿es la ${parecida.id}?` : '.'}` });
      }
    }
  }
  // Pesos de la rúbrica.
  const bloques = curso.rubrica?.bloques || [];
  const suma = bloques.reduce((t, b) => t + (Number(b.peso) || 0), 0);
  if (bloques.length && Math.abs(suma - 100) > 0.01) generales.push({ tipo: 'rubrica', gravedad: 'media', codigos: [], texto: `Los pesos de los bloques de la rúbrica suman ${suma} %, no 100 %.` });
  for (const b of bloques) {
    const s = b.criterios.reduce((t, c) => t + (Number(c.peso) || 0), 0);
    if (b.criterios.every((c) => c.peso != null) && Math.abs(s - (Number(b.peso) || 0)) > 0.01) {
      generales.push({ tipo: 'rubrica', gravedad: 'media', codigos: [b.id], texto: `Los criterios del bloque «${b.nombre}» suman ${s} %, pero el bloque pesa ${b.peso} %.` });
    }
  }
  // Banco de misiones: criterios de calificación sin misión y UD principales sin misión, por trimestre.
  for (const t of trimestresConMisiones(curso)) {
    const misiones = semanasDeTrimestre(t).map((s) => (curso.misiones || []).find((m) => m.id === s.clave)).filter(Boolean);
    const valorados = new Set(misiones.flatMap((m) => m.criterios || []));
    const sin = bloques.flatMap((b) => b.criterios).filter((q) => !valorados.has(q.id));
    if (sin.length) {
      generales.push({ tipo: 'misiones', gravedad: 'info', codigos: sin.map((q) => q.id),
        texto: `En el ${t.nombre || t.id}, ninguna misión del banco valora ${listaY(sin.map((q) => q.codigo || q.id))}.` });
    }
    const trabajadas = new Set(misiones.flatMap((m) => m.uds || []));
    for (const ud of uds) {
      if (ud.trimestres?.[t.id] === 'principal' && !trabajadas.has(ud.id)) {
        porUd[ud.id].push({ tipo: 'misiones', gravedad: 'info', ud: ud.id, codigos: [], texto: `Es principal en el ${t.nombre || t.id}, pero ninguna misión del banco la trabaja.` });
      }
    }
  }
  // Notas que trae el propio archivo (por ejemplo, decisiones ya tomadas).
  for (const n of P.notas || []) generales.push({ tipo: 'nota', gravedad: 'info', codigos: [], texto: n });
  const todos = [...generales, ...Object.values(porUd).flat()];
  return { porUd, generales, todos };
}

// Semanas del banco en las que una UD aparece, agrupadas por trimestre.
export function misionesDeUd(curso, udId) {
  return (curso.calendario?.trimestres || []).map((t) => ({
    trimestre: t,
    semanas: semanasDeTrimestre(t).filter((s) => (curso.misiones || []).find((m) => m.id === s.clave)?.uds?.includes(udId)).map((s) => s.numero),
  })).filter((x) => x.semanas.length);
}

// «2, 4 a 10 y 12»
export function rangosTexto(numeros) {
  const ns = [...new Set(numeros)].sort((a, b) => a - b);
  const tramos = [];
  for (const n of ns) {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && n === ultimo[1] + 1) ultimo[1] = n;
    else tramos.push([n, n]);
  }
  return listaY(tramos.flatMap(([a, b]) => (a === b ? [`${a}`] : b === a + 1 ? [`${a}`, `${b}`] : [`${a} a ${b}`])));
}
