// Racha: días seguidos de estudio. No da puntos. Un día de descanso por semana no la rompe,
// los días en modo pausa la congelan y un comodín protege un día.
import { sumarDias, lunesDe } from './fechas.js';
import { diaEnPausa } from './calendario.js';

// diasEstudio: Set de días con el umbral alcanzado.
// protegidos: días cubiertos por un comodín ya gastado.
// comodinesDisponibles: se gastan solos en un hueco reciente (ayer o anteayer) si así se salva la racha.
export function calcularRacha({ diasEstudio, hoy, p, pausas = [], protegidos = [], comodinesDisponibles = 0 }) {
  const protegidosSet = new Set(protegidos);
  const descansos = new Map(); // lunes de la semana → días de descanso usados
  const nuevosProtegidos = [];
  let pendientes = [];
  let disponibles = comodinesDisponibles;
  let dias = 0;
  let inicio = null;

  // Hoy cuenta si ya se ha llegado al umbral; si no, el día aún no ha terminado.
  let d = diasEstudio.has(hoy) ? hoy : sumarDias(hoy, -1);
  for (let i = 0; i < 800; i++, d = sumarDias(d, -1)) {
    if (diaEnPausa(d, pausas)) continue;
    if (diasEstudio.has(d)) {
      dias++;
      inicio = d;
      if (pendientes.length) {
        nuevosProtegidos.push(...pendientes);
        pendientes = [];
      }
      continue;
    }
    if (protegidosSet.has(d)) continue;
    const lunes = lunesDe(d);
    const usados = descansos.get(lunes) || 0;
    if (usados < p.racha.descansosSemana) {
      descansos.set(lunes, usados + 1);
      continue;
    }
    if (disponibles > 0 && d >= sumarDias(hoy, -2)) {
      disponibles--;
      pendientes.push(d);
      continue;
    }
    break;
  }
  const descansoUsadoEstaSemana = (descansos.get(lunesDe(hoy)) || 0) >= p.racha.descansosSemana;
  return { dias, inicio, nuevosProtegidos, descansoUsadoEstaSemana };
}
