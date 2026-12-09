// Insignias, Liga Histórica y mínimos exigibles.
import { NIVELES_LIGA } from '../data/liga.js';
import { semanasDeTrimestre, semanaEnPausa } from './calendario.js';
import { resumenSemana, resumenDia } from './estudio.js';

const NOMBRES_CONSTANCIA = { 4: 'Cuatro semanas constantes', 8: 'Ocho semanas constantes', 16: 'Dieciséis semanas constantes', 32: 'Treinta y dos semanas constantes' };

function concedidas(alumno) {
  return new Map((alumno.insignias || []).map((i) => [i.id, i]));
}

// Semanas terminadas (no necesariamente seguidas) con al menos cuatro días de estudio.
export function semanasConstantes({ curso, alumno, p, hoy }) {
  let n = 0;
  for (const t of curso.calendario.trimestres) {
    for (const s of semanasDeTrimestre(t)) {
      if (s.fin >= hoy) continue;
      if (semanaEnPausa(s, alumno.pausas)) continue;
      const r = resumenSemana(alumno.sesiones || [], s, p, alumno.pausas);
      if (r.diasEstudio >= p.constancia.diasMinimos) n++;
    }
  }
  return n;
}

// Días con el estudio repartido en dos sesiones o más (nuevo).
export function diasRepartidos({ alumno, p }) {
  const dias = new Set((alumno.sesiones || []).map((s) => s.dia));
  let n = 0;
  for (const d of dias) if (resumenDia(alumno.sesiones, d, p).repartido) n++;
  return n;
}

export function insigniasAutomaticas({ curso, alumno, p, hoy }) {
  const semanas = semanasConstantes({ curso, alumno, p, hoy });
  const repartidos = diasRepartidos({ alumno, p });
  const lista = p.constancia.umbralesSemanas.map((u) => ({
    id: `constancia-${u}`, tipo: 'constancia', icono: 'constancia', meta: u, actual: Math.min(semanas, u),
    nombre: NOMBRES_CONSTANCIA[u] || `${u} semanas constantes`,
    descripcion: `${u} semanas con al menos ${p.constancia.diasMinimos} días de estudio`, obtenida: semanas >= u,
  }));
  for (const u of p.repartido.umbralesDias) {
    lista.push({
      id: `repartido-${u}`, tipo: 'constancia', icono: 'repartido', meta: u, actual: Math.min(repartidos, u),
      nombre: `Estudio repartido · ${u} días`,
      descripcion: `${u} días con dos sesiones o más de al menos ${p.repartido.minutosSesionMin} minutos`,
      obtenida: repartidos >= u,
    });
  }
  return lista;
}

// Catálogo completo para el alumno: dominio e hitos del curso, retos de temporada y automáticas.
export function todasLasInsignias({ curso, alumno, p, hoy }) {
  const dadas = concedidas(alumno);
  const delCurso = (curso.insignias || []).map((i) => ({ ...i, obtenida: dadas.has(i.id), fecha: dadas.get(i.id)?.fecha }));
  const retos = (curso.temporadas || []).map((t) => {
    const id = `reto-${t.id}`;
    return {
      id, tipo: 'reto', icono: 'reto', nombre: t.reto?.nombre || t.nombre,
      descripcion: 'Por participar en el reto cooperativo de la temporada', obtenida: dadas.has(id), fecha: dadas.get(id)?.fecha,
    };
  });
  return [...delCurso, ...retos, ...insigniasAutomaticas({ curso, alumno, p, hoy })];
}

export function estadoLiga({ curso, alumno }) {
  const dadas = concedidas(alumno);
  const inicial = alumno.nivelLiga ?? curso.liga?.nivelInicial ?? 1;
  const porNivel = curso.liga?.niveles || {};
  const insignia = (id) => (curso.insignias || []).find((i) => i.id === id) || { id, nombre: id, tipo: 'dominio', icono: 'nota' };
  let actual = null;
  const niveles = NIVELES_LIGA.map((nivel) => {
    const ids = porNivel[nivel.n] || [];
    const insignias = ids.map((id) => ({ ...insignia(id), obtenida: dadas.has(id) }));
    let estado;
    if (nivel.n < inicial) estado = 'reconocido';
    else if (ids.length && insignias.every((i) => i.obtenida)) estado = 'completado';
    else if (!actual) {
      estado = 'actual';
      actual = nivel.n;
    } else estado = 'bloqueado';
    return { ...nivel, insignias, estado, obtenidas: insignias.filter((i) => i.obtenida).length };
  });
  return { niveles, actual: actual || 12, inicial };
}

export function estadoMinimos({ curso, alumno }) {
  const dadas = concedidas(alumno);
  return (curso.minimos || []).map((m) => {
    if (m.tipo === 'rubrica') return { ...m, conseguidas: 0, cumplido: false, pendienteEvaluacion: true };
    if (m.exento || (alumno.exenciones || []).includes(m.id)) return { ...m, conseguidas: m.requeridas, cumplido: true, exento: true };
    const conseguidas = (m.insignias || []).filter((id) => dadas.has(id)).length;
    return { ...m, conseguidas, cumplido: conseguidas >= m.requeridas };
  });
}

// Próxima insignia: la que trabaja la misión de la semana o, si no, la siguiente del nivel actual de la Liga.
export function proximaInsignia({ curso, alumno, mision = null }) {
  const liga = estadoLiga({ curso, alumno });
  const dadas = concedidas(alumno);
  const propia = (mision?.insignias || []).map((id) => (curso.insignias || []).find((i) => i.id === id)).find((i) => i && !dadas.has(i.id));
  if (propia) {
    const nivel = liga.niveles.find((n) => n.insignias.some((i) => i.id === propia.id)) || null;
    return { insignia: { ...propia, obtenida: false }, nivel };
  }
  const nivel = liga.niveles.find((n) => n.n === liga.actual);
  const pendiente = nivel?.insignias.find((i) => !i.obtenida);
  return pendiente ? { insignia: pendiente, nivel } : null;
}
