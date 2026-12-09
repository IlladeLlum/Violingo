// Tipos de jugador (Hexad) y lo que destaca la pantalla de inicio para cada uno.

export const TIPOS_HEXAD = [
  { id: 'filantropo', nombre: 'Filántropo', motivacion: 'Ayudar a los demás' },
  { id: 'socializador', nombre: 'Socializador', motivacion: 'Relación con los demás' },
  { id: 'espiritu', nombre: 'Espíritu libre', motivacion: 'Autonomía y exploración' },
  { id: 'triunfador', nombre: 'Triunfador', motivacion: 'Competencia y dominio' },
  { id: 'jugador', nombre: 'Jugador', motivacion: 'Recompensas' },
  { id: 'disruptor', nombre: 'Disruptor', motivacion: 'Cambiar y poner a prueba el sistema' },
];

export function nombreTipo(id) {
  return TIPOS_HEXAD.find((t) => t.id === id)?.nombre || id;
}

// Devuelve los tipos ordenados de mayor a menor puntuación.
export function ordenHexad(puntuaciones = {}) {
  return TIPOS_HEXAD.map((t) => ({ ...t, puntos: puntuaciones[t.id] ?? 0 })).sort((a, b) => b.puntos - a.puntos);
}

// Perfil mixto (nuevo): el primero ordena el inicio y el segundo añade una tarjeta.
export function tiposInicio(puntuaciones) {
  const orden = ordenHexad(puntuaciones);
  return { principal: orden[0].id, segundo: orden[1].id };
}

// Puntuaciones de ejemplo para el selector de la demostración (escala de 1 a 7).
export function puntuacionesPara(principal, segundo) {
  const base = { filantropo: 3.6, socializador: 3.4, espiritu: 3.8, triunfador: 3.9, jugador: 3.7, disruptor: 3.0 };
  const out = { ...base };
  if (segundo && segundo !== principal) out[segundo] = 5.4;
  out[principal] = 6.2;
  return out;
}
