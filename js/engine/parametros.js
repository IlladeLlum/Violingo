// Parámetros del sistema (TFM, versión 1.1) y su resolución por curso y alumno.
// Las marcas "nuevo" señalan valores propuestos en la ficha del prototipo.

export const PARAMETROS_BASE = {
  xp: {
    evaluacionMax: 50,
    criteriosMax: 3,
    mision: { lograda: 30, progreso: 15, repetir: 0 },
    constanciaDia: 3,
    constanciaDiasMax: 5,
    retos: 5,
  },
  rangos: [
    { id: 'bronce', nombre: 'Bronce', pct: 0 },
    { id: 'plata', nombre: 'Plata', pct: 27.5 },
    { id: 'oro', nombre: 'Oro', pct: 55 },
    { id: 'platino', nombre: 'Platino', pct: 75 },
    { id: 'diamante', nombre: 'Diamante', pct: 87.5 },
  ],
  colofonia: { porXP: 10 },
  taller: { comodin: 20, comun: 10, especial: 30, temporada: 40, comodinesMax: 2 }, // precios: nuevo
  racha: { descansosSemana: 1 },
  constancia: { diasMinimos: 4, umbralesSemanas: [4, 8, 16, 32] },
  // Estudio repartido (nuevo): días con dos o más sesiones de al menos 10 minutos.
  repartido: { sesionesMin: 2, minutosSesionMin: 10, umbralesDias: [5, 15, 30] },
  alertas: {
    topeDiasSemana: 3, // nuevo: el TFM decía «varios días»
    horaInusualDesde: 23, // nuevo
    horaInusualHasta: 7, // nuevo
    repetirSeguidas: 2, // nuevo
    repetirFactorUmbral: 5, // nuevo: «mucho tiempo» = al menos 5 veces el umbral diario en la semana
  },
  // Equivalencia orientativa de 1 a 10 en la vista del docente (nuevo): desactivada por defecto.
  evaluacion: { equivalencia10: false },
};

// Valores por edad. Bloque sugerido y aviso de sesión larga: nuevos (paso 3).
export const FRANJAS = {
  '8-10': {
    nombre: '8 a 10 años', umbral: 10, tope: 40, bloque: 10, sesionLarga: 20,
    estetica: 'mascota', objetivosMision: 1, reflexion: 'oral', familiaConfirma: true, modoEstudio: false,
  },
  '11-13': {
    nombre: '11 a 13 años', umbral: 15, tope: 60, bloque: 15, sesionLarga: 30,
    estetica: 'videojuego', objetivosMision: 2, reflexion: 'escrita', familiaConfirma: false, modoEstudio: false,
  },
  '14+': {
    nombre: '14 años o más', umbral: 20, tope: 90, bloque: 25, sesionLarga: 45,
    estetica: 'videojuego', objetivosMision: 3, reflexion: 'rubrica', familiaConfirma: false, modoEstudio: true,
  },
};

// Enseñanzas profesionales: umbral y tope por curso (nuevo).
export const TIEMPO_EP = {
  1: { umbral: 25, tope: 100 }, 2: { umbral: 25, tope: 100 },
  3: { umbral: 30, tope: 120 }, 4: { umbral: 30, tope: 120 },
  5: { umbral: 40, tope: 150 }, 6: { umbral: 40, tope: 150 },
};

export function franjaDeEdad(edad) {
  if (edad <= 10) return '8-10';
  if (edad <= 13) return '11-13';
  return '14+';
}

export function fusionar(base, extra) {
  if (!extra) return base;
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(extra)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') {
      out[k] = fusionar(base[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

// Orden: base → franja de edad → curso de EP → ajustes del curso → ajustes del alumno.
export function resolverParametros(curso, alumno) {
  const idFranja = alumno?.edad ? franjaDeEdad(alumno.edad) : (curso?.franjaEdad || '14+');
  const franja = FRANJAS[idFranja] || FRANJAS['14+'];
  let tiempo = { umbral: franja.umbral, tope: franja.tope, bloque: franja.bloque, sesionLarga: franja.sesionLarga };
  const id = curso?.identificacion;
  if (id?.ensenanza === 'EP' && TIEMPO_EP[id.curso]) tiempo = { ...tiempo, ...TIEMPO_EP[id.curso] };
  if (curso?.tiempo) tiempo = { ...tiempo, ...curso.tiempo };
  if (alumno?.tiempo) tiempo = { ...tiempo, ...alumno.tiempo };
  let p = fusionar(PARAMETROS_BASE, curso?.parametros);
  p = { ...p, franja: { id: idFranja, ...franja }, tiempo };
  return p;
}

export function xpMaxSemana(p) {
  return p.xp.evaluacionMax + p.xp.mision.lograda + p.xp.constanciaDia * p.xp.constanciaDiasMax + p.xp.retos;
}
