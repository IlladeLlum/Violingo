// Evaluación para el docente: medias por criterio y por bloque, equivalencia orientativa de 1 a 10
// y cobertura de la rúbrica con las misiones de cada semana. El alumno nunca ve la equivalencia.
import { semanasDeTrimestre } from './calendario.js';

const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// Media ponderada de pares {valor, peso}; ignora los valores nulos y usa peso 1 si falta.
export function mediaPonderada(pares) {
  const validos = pares.filter((x) => x.valor != null);
  if (!validos.length) return null;
  const peso = (x) => (x.peso > 0 ? x.peso : 1);
  const total = validos.reduce((t, x) => t + peso(x), 0);
  return validos.reduce((t, x) => t + x.valor * peso(x), 0) / total;
}

// Misión de una semana: la pactada con el alumno o, si no la hay, la del banco del curso.
export function misionSemana(curso, semana, registro = {}) {
  if (registro.misionPropia) return registro.misionPropia;
  const id = registro.mision || semana.clave;
  return (curso.misiones || []).find((m) => m.id === id) || null;
}

// Valoraciones validadas del trimestre: { criterio: [{ semana, clave, valor }] }
export function valoracionesTrimestre(alumno, trimestre) {
  const out = {};
  for (const s of semanasDeTrimestre(trimestre)) {
    const r = alumno.semanas?.[s.clave];
    if (!r?.validada || !r.valoracion) continue;
    for (const [c, v] of Object.entries(r.valoracion)) {
      if (typeof v !== 'number') continue;
      (out[c] = out[c] || []).push({ semana: s.numero, clave: s.clave, valor: v });
    }
  }
  return out;
}

// Nivel de logro que corresponde a una nota de 1 a 10, según los tramos de la rúbrica («10-9», «8-7»…).
export function nivelDeNota(nota, niveles = []) {
  const conMinimo = niveles
    .map((n) => {
      const xs = String(n.nota || '').split('-').map(Number).filter(Number.isFinite);
      return { ...n, min: xs.length ? Math.min(...xs) : null };
    })
    .filter((n) => n.min != null)
    .sort((a, b) => b.min - a.min);
  return conMinimo.find((n) => nota >= n.min) || conMinimo[conMinimo.length - 1] || null;
}

// Media de cada criterio, de cada bloque (ponderada con los pesos de los criterios) y global (con los de los bloques).
// Equivalencia orientativa: media global × 2,5, con un decimal (nuevo, paso 4).
export function evaluacionTrimestre({ curso, alumno, trimestre }) {
  const vals = valoracionesTrimestre(alumno, trimestre);
  const bloques = (curso.rubrica?.bloques || []).map((b) => {
    const criterios = b.criterios.map((c) => {
      const lista = vals[c.id] || [];
      return { ...c, valores: lista, media: media(lista.map((x) => x.valor)), ultima: lista.length ? lista[lista.length - 1].valor : null };
    });
    return { ...b, criterios, media: mediaPonderada(criterios.map((c) => ({ valor: c.media, peso: c.peso }))) };
  });
  const global = mediaPonderada(bloques.map((b) => ({ valor: b.media, peso: b.peso })));
  const nota10 = global == null ? null : Math.round(global * 25) / 10;
  return {
    bloques,
    global,
    nota10,
    nivel: nota10 == null ? null : nivelDeNota(nota10, curso.rubrica?.niveles),
    valoradas: Object.values(vals).reduce((t, l) => t + l.length, 0),
  };
}

function bloquePorCriterio(curso) {
  const mapa = {};
  for (const b of curso.rubrica?.bloques || []) for (const c of b.criterios) mapa[c.id] = b;
  return mapa;
}

// Cuántas veces se valora cada bloque en el banco del trimestre (el plan) y cuántas lleva el alumno
// hasta la semana indicada, contando la misión que se está pactando.
export function coberturaBloques({ curso, alumno, trimestre, semanaObjetivo, borrador = null, margen = 0.15 }) {
  const mapa = bloquePorCriterio(curso);
  const semanas = semanasDeTrimestre(trimestre);
  const bloques = (curso.rubrica?.bloques || []).map((b) => ({ id: b.id, nombre: b.nombre, plan: 0, hecho: 0, despues: [] }));
  const porId = Object.fromEntries(bloques.map((b) => [b.id, b]));
  for (const s of semanas) {
    const banco = (curso.misiones || []).find((m) => m.id === s.clave);
    for (const c of (banco?.criterios || []).slice(0, 3)) {
      const b = porId[mapa[c]?.id];
      if (!b) continue;
      b.plan++;
      if (s.numero > semanaObjetivo.numero && !b.despues.includes(s.numero)) b.despues.push(s.numero);
    }
    if (s.numero > semanaObjetivo.numero) continue;
    const m = s.clave === semanaObjetivo.clave && borrador ? borrador : misionSemana(curso, s, alumno.semanas?.[s.clave] || {});
    for (const c of (m?.criterios || []).slice(0, 3)) {
      const b = porId[mapa[c]?.id];
      if (b) b.hecho++;
    }
  }
  const plan = bloques.reduce((t, b) => t + b.plan, 0);
  const hecho = bloques.reduce((t, b) => t + b.hecho, 0);
  const ritmo = plan ? hecho / plan : 0;
  for (const b of bloques) b.retrasado = b.plan > 0 && b.hecho / b.plan < ritmo - margen;
  return { bloques, plan, hecho, ritmo };
}

// Criterios de la rúbrica que no aparecen en ninguna misión del banco del trimestre.
// Si el trimestre todavía no tiene banco, no se avisa de nada.
export function criteriosSinMision(curso, trimestre) {
  const usados = new Set();
  let hayBanco = false;
  for (const s of semanasDeTrimestre(trimestre)) {
    const m = (curso.misiones || []).find((x) => x.id === s.clave);
    if (!m) continue;
    hayBanco = true;
    for (const c of m.criterios || []) usados.add(c);
  }
  if (!hayBanco) return [];
  const lista = [];
  for (const b of curso.rubrica?.bloques || []) for (const c of b.criterios) if (!usados.has(c.id)) lista.push({ ...c, bloque: b });
  return lista;
}

// Unidades didácticas que mencionan un criterio (por su identificador o su código) en cualquiera de sus listas.
export function udsDeCriterio(curso, criterioId) {
  const c = (curso.rubrica?.bloques || []).flatMap((b) => b.criterios).find((x) => x.id === criterioId);
  const claves = new Set([criterioId, c?.codigo].filter(Boolean));
  return (curso.uds || []).filter((ud) => Object.values(ud).some((v) => Array.isArray(v) && v.some((x) => claves.has(x))));
}
