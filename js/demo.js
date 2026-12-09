// Datos ficticios para el modo demostración: un alumno con varias semanas de historial.
import { sumarDias, diaSemana } from './engine/fechas.js';
import { semanasDeTrimestre } from './engine/calendario.js';
import { puntuacionesPara } from './data/hexad.js';
import { resolverParametros } from './engine/parametros.js';

function generador(semilla) {
  let s = semilla % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function entre(azar, a, b) {
  return Math.round(a + azar() * (b - a));
}

function isoLocal(dia, hora, minuto) {
  return new Date(`${dia}T${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:00`).toISOString();
}

function sesion(dia, hora, minuto, minutos, trabajo, n) {
  const inicio = isoLocal(dia, hora, minuto);
  const fin = new Date(new Date(inicio).getTime() + minutos * 60000).toISOString();
  return { id: `demo-${dia}-${n}`, dia, inicio, fin, minutos, trabajo, manual: false, registradoEn: fin };
}

// Fecha simulada de la demo: miércoles de la semana indicada del primer trimestre, a las 18:30.
export function fechaDemo(curso, semana = 5) {
  const s = semanasDeTrimestre(curso.calendario.trimestres[0])[semana - 1];
  return new Date(`${sumarDias(s.inicio, 2)}T18:30:00`);
}

export function crearAlumnoDemo(curso, opciones = {}) {
  const {
    codigo = 'DEMO01', edad = 14, semanaActual = 5, principal = 'triunfador', segundo = 'espiritu', semilla = 20261014,
  } = opciones;
  const azar = generador(semilla);
  const t1 = curso.calendario.trimestres[0];
  const semanas = semanasDeTrimestre(t1);
  const hoy = sumarDias(semanas[semanaActual - 1].inicio, 2);
  const sesiones = [];
  const registro = {};
  const umbral = resolverParametros(curso, { edad }).tiempo.umbral;

  for (const s of semanas.slice(0, semanaActual)) {
    const floja = s.numero === 3;
    const descanso = s.numero % 2 ? 6 : 5; // domingo o sábado
    for (let d = s.inicio; d <= s.fin && d <= hoy; d = sumarDias(d, 1)) {
      const ds = diaSemana(d);
      if (ds === descanso) continue;
      if (floja && (ds === 1 || ds === 3)) continue;
      if (d === hoy) {
        sesiones.push(sesion(d, 8, 5, 20, ['mision'], 1));
        continue;
      }
      const dos = azar() < 0.62;
      const trabajo = azar() < 0.5 ? ['mision', 'escalas'] : ['mision', 'estudio'];
      if (dos) {
        sesiones.push(sesion(d, 8, entre(azar, 0, 15), entre(azar, 12, 20), ['escalas'], 1));
        sesiones.push(sesion(d, 18, entre(azar, 0, 40), entre(azar, 15, 28), trabajo, 2));
      } else {
        sesiones.push(sesion(d, 17, entre(azar, 15, 50), entre(azar, umbral + 3, umbral + 25), trabajo, 1));
      }
    }
  }

  const existentes = new Set((curso.insignias || []).map((i) => i.id));
  const insigniasIniciales = (opciones.insignias || ['dobles-sencillas', 'reto-T1-1'])
    .filter((id) => existentes.has(id) || id.startsWith('reto-'));
  const misiones = curso.misiones || [];
  const valores = [[3, 3, 3], [3, 4, 3], [3, 2, 3], [4, 3, 3]];
  for (const s of semanas.slice(0, semanaActual)) {
    const m = misiones.find((x) => x.id === s.clave);
    if (!m) continue;
    if (s.numero === semanaActual) {
      registro[s.clave] = { mision: m.id };
      continue;
    }
    const v = valores[(s.numero - 1) % valores.length];
    const valoracion = Object.fromEntries(m.criterios.slice(0, 3).map((c, i) => [c, v[i]]));
    registro[s.clave] = {
      mision: m.id,
      estado: s.numero === 3 ? 'progreso' : 'lograda',
      validada: true,
      valoracion,
      autoevaluacion: valoracion,
      comentario: s.numero === 3 ? 'Vas por buen camino. Repite los cambios lentos con dedo guía.' : 'Buen trabajo esta semana.',
      reflexion: { mejora: 'Ya no me paro en los cambios de cuerda.', falta: 'Mantener el pulso en los pasajes rápidos.' },
      grabacion: { entregada: true, fecha: s.fin },
      retos: s.numero === 2 || s.numero === 4,
    };
  }

  return {
    codigo,
    curso: curso.id,
    edad,
    nivelLiga: curso.liga?.nivelInicial ?? 1,
    hexad: puntuacionesPara(principal, segundo),
    ajustes: { modoEstudio: false, ocultos: [] },
    sesiones,
    activa: null,
    semanas: registro,
    pausas: [],
    insignias: insigniasIniciales.map((id) => ({ id, fecha: semanas[2].fin, por: 'docente' })),
    compras: [{ id: 'pegatina-nota', precio: 10, fecha: semanas[1].fin }],
    equipado: { funda: 'base', pegatinas: ['nota'], arco: null },
    comodines: { stock: 0, usados: [] },
    retos: { 'T1-1': true, 'T1-2': true },
    secundarias: {},
    propuestas: [],
    itinerario: {},
    vistas: { insignias: [] },
  };
}
