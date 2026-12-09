// Calendario del curso: trimestres formados por semanas de lunes a domingo.
import { sumarDias, lunesDe, diasEntre } from './fechas.js';

export function semanasDeTrimestre(trimestre) {
  const inicio = lunesDe(trimestre.inicio);
  const semanas = [];
  for (let n = 1; n <= trimestre.semanas; n++) {
    const lunes = sumarDias(inicio, (n - 1) * 7);
    semanas.push({
      trimestre: trimestre.id,
      numero: n,
      inicio: lunes,
      fin: sumarDias(lunes, 6),
      clave: `${trimestre.id}-S${n}`,
    });
  }
  return semanas;
}

export function semanaDelCurso(curso, dia) {
  for (const t of curso.calendario.trimestres) {
    const inicio = lunesDe(t.inicio);
    const d = diasEntre(inicio, dia);
    if (d >= 0 && d < t.semanas * 7) {
      const numero = Math.floor(d / 7) + 1;
      return semanasDeTrimestre(t)[numero - 1];
    }
  }
  return null;
}

export function semanaPorClave(curso, clave) {
  for (const t of curso.calendario.trimestres) {
    for (const s of semanasDeTrimestre(t)) if (s.clave === clave) return s;
  }
  return null;
}

// Trimestre en curso o, entre trimestres, el último que ha empezado.
export function trimestreDe(curso, dia) {
  const ts = curso.calendario.trimestres;
  let actual = ts[0];
  for (const t of ts) if (lunesDe(t.inicio) <= dia) actual = t;
  return actual;
}

export function diaEnPausa(dia, pausas = []) {
  return pausas.some((p) => p.desde <= dia && dia <= p.hasta);
}

// Una semana está en pausa si todos sus días lo están.
export function semanaEnPausa(semana, pausas = []) {
  for (let d = semana.inicio; d <= semana.fin; d = sumarDias(d, 1)) {
    if (!diaEnPausa(d, pausas)) return false;
  }
  return true;
}

export function temporadaDe(curso, semana) {
  if (!semana) return null;
  return (curso.temporadas || []).find(
    (t) => t.trimestre === semana.trimestre && semana.numero >= t.semanas[0] && semana.numero <= t.semanas[1],
  ) || null;
}
