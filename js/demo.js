// Datos ficticios para el modo demostración: un grupo de alumnos con varias semanas de historial
// y las situaciones que el docente tiene que ver (entregas por valorar y alertas).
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

function sesion(dia, hora, minuto, minutos, trabajo, n, extra = {}) {
  const inicio = isoLocal(dia, hora, minuto);
  const fin = new Date(new Date(inicio).getTime() + minutos * 60000).toISOString();
  return { id: `demo-${dia}-${n}`, dia, inicio, fin, minutos, trabajo, manual: false, registradoEn: fin, ...extra };
}

const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

// Fecha simulada de la demo: miércoles de la semana indicada del primer trimestre, a las 18:30.
export function fechaDemo(curso, semana = 5) {
  const s = semanasDeTrimestre(curso.calendario.trimestres[0])[semana - 1];
  return new Date(`${sumarDias(s.inicio, 2)}T18:30:00`);
}

export function codigoPrincipal(curso) {
  const id = curso.identificacion || {};
  return curso.alumnoDemo?.codigo || `${id.curso || ''}${id.ensenanza || ''}01`;
}

export function crearAlumnoDemo(curso, opciones = {}) {
  const {
    codigo = codigoPrincipal(curso), edad = 14, semanaActual = 5, principal = 'triunfador', segundo = 'espiritu', semilla = 20261014,
    situaciones = [],
  } = opciones;
  const azar = generador(semilla);
  const t1 = curso.calendario.trimestres[0];
  const semanas = semanasDeTrimestre(t1);
  const hoy = sumarDias(semanas[semanaActual - 1].inicio, 2);
  let sesiones = [];
  const registro = {};
  const p = resolverParametros(curso, { edad });
  const { umbral, tope } = p.tiempo;
  const tiene = (s) => situaciones.includes(s);
  const semanaFloja = tiene('repetir') ? 0 : 3;

  for (const s of semanas.slice(0, semanaActual)) {
    const floja = s.numero === semanaFloja;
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
    // Los compañeros ficticios varían un poco sus valoraciones para que el grupo no salga idéntico.
    const ajuste = () => (!situaciones.length ? 0 : azar() < 0.3 ? -1 : azar() > 0.75 ? 1 : 0);
    const valoracion = Object.fromEntries(m.criterios.slice(0, 3).map((c, i) => [c, Math.max(1, Math.min(4, v[i] + ajuste()))]));
    registro[s.clave] = {
      mision: m.id,
      estado: s.numero === 3 || (situaciones.length && semilla % 3 === 1 && s.numero === 2) ? 'progreso' : 'lograda',
      validada: true,
      valoracion,
      autoevaluacion: valoracion,
      comentario: s.numero === 3 ? 'Vas por buen camino. Repite los cambios lentos con dedo guía.' : 'Buen trabajo esta semana.',
      reflexion: { mejora: 'Ya no me paro en los cambios de cuerda.', falta: 'Mantener el pulso en los pasajes rápidos.' },
      grabacion: { entregada: true, fecha: s.fin },
      retos: s.numero === 2 || s.numero === 4,
    };
  }

  // ---------- Situaciones para la vista del docente ----------
  const anterior = semanas[semanaActual - 2];
  const actual = semanas[semanaActual - 1];
  const pausas = [];
  const enSemana = (s) => (x) => x.dia >= s.inicio && x.dia <= s.fin;

  if (tiene('tope') && anterior) {
    // Tres días por encima del tope diario.
    const dias = [...new Set(sesiones.filter(enSemana(anterior)).map((x) => x.dia))].slice(0, 3);
    const extra = [10, 4, 2];
    sesiones = sesiones.filter((x) => !dias.includes(x.dia));
    dias.forEach((d, i) => sesiones.push(sesion(d, 16, 30, tope + extra[i], ['mision', 'obra'], 1)));
  }
  if (tiene('golpe') && anterior) {
    // Toda la semana anotada a mano la víspera de la clase.
    const clase = Math.max(0, DIAS_SEMANA.indexOf(curso.calendario.diaClase || 'lunes'));
    const vispera = sumarDias(sumarDias(actual.inicio, clase), -1);
    const registrada = isoLocal(vispera, 21, 40);
    sesiones = sesiones.map((x) => (enSemana(anterior)(x) && x.dia <= vispera ? { ...x, manual: true, registradoEn: registrada } : x))
      .filter((x) => !(enSemana(anterior)(x) && x.dia > vispera));
  }
  if (tiene('repetir')) {
    for (const s of semanas.slice(semanaActual - 3, semanaActual - 1)) {
      const r = registro[s.clave];
      if (!r) continue;
      r.estado = 'repetir';
      r.valoracion = Object.fromEntries(Object.keys(r.valoracion).map((c) => [c, 2]));
      r.comentario = 'Todavía no sale. Vamos a revisar cómo lo estás estudiando.';
    }
  }
  if (tiene('nocturno') && actual) {
    sesiones.push(sesion(actual.inicio, 0, 40, 35, ['obra'], 3));
    sesiones.push(sesion(sumarDias(actual.inicio, 1), 1, 10, 30, ['obra'], 3));
  }
  if (tiene('entregada') && actual && registro[actual.clave]) {
    const m = misiones.find((x) => x.id === actual.clave);
    const auto = Object.fromEntries((m?.criterios || []).slice(0, 3).map((c, i) => [c, [3, 3, 4][i]]));
    Object.assign(registro[actual.clave], {
      enviada: true, enviadaEn: isoLocal(sumarDias(actual.inicio, 1), 20, 15),
      reflexion: { mejora: 'El pulso ya no se acelera en el pasaje difícil.', falta: 'Que el arco no salte tanto en la cuerda la.' },
      autoevaluacion: auto, grabacion: { classroom: true, entregada: true, fecha: sumarDias(actual.inicio, 1) },
    });
  }
  if (tiene('entregada-anterior') && anterior && registro[anterior.clave]) {
    const r = registro[anterior.clave];
    delete r.valoracion;
    delete r.estado;
    delete r.comentario;
    Object.assign(r, { validada: false, enviada: true, enviadaEn: isoLocal(anterior.fin, 19, 30), grabacion: { classroom: true, entregada: true, fecha: anterior.fin } });
  }
  if (tiene('pausa') && semanas[1]) {
    // Semana 2 en pausa por exámenes: no cuenta para el rango.
    const s = semanas[1];
    pausas.push({ id: `pausa-${s.clave}`, desde: s.inicio, hasta: s.fin, motivo: 'examenes', por: 'familia', creada: s.inicio });
    sesiones = sesiones.filter((x) => !enSemana(s)(x));
    delete registro[s.clave];
  }

  return {
    codigo,
    curso: curso.id,
    edad,
    demo: true,
    nivelLiga: curso.liga?.nivelInicial ?? 1,
    hexad: puntuacionesPara(principal, segundo),
    ajustes: { modoEstudio: false, ocultos: [] },
    sesiones,
    activa: null,
    semanas: registro,
    pausas,
    insignias: insigniasIniciales.map((id) => ({ id, fecha: semanas[2].fin, por: 'docente' })),
    compras: [{ id: 'pegatina-nota', precio: 10, fecha: semanas[1].fin }],
    equipado: { funda: 'base', pegatinas: ['nota'], arco: null },
    comodines: { stock: 0, usados: [] },
    retos: tiene('pausa') ? { 'T1-1': true } : { 'T1-1': true, 'T1-2': true },
    secundarias: {},
    propuestas: [],
    itinerario: {},
    vistas: { insignias: [] },
  };
}

// Compañeros ficticios: cada uno trae una situación que el docente debería ver.
const COMPANEROS = [
  { principal: 'jugador', segundo: 'triunfador', dEdad: -1, situaciones: ['tope', 'entregada'], semilla: 1101 },
  { principal: 'socializador', segundo: 'filantropo', dEdad: 0, situaciones: ['golpe'], semilla: 2202 },
  { principal: 'filantropo', segundo: 'socializador', dEdad: 1, situaciones: ['entregada-anterior', 'pausa'], semilla: 3303 },
  { principal: 'espiritu', segundo: 'jugador', dEdad: 1, situaciones: ['repetir'], semilla: 4404 },
  { principal: 'disruptor', segundo: 'espiritu', dEdad: 2, situaciones: ['nocturno', 'entregada'], semilla: 5505 },
];

// Alumno principal del curso (el de alumnoDemo, si el archivo lo trae) y cinco compañeros.
export function crearGrupoDemo(curso, { soloCompaneros = false, existentes = new Set() } = {}) {
  const id = curso.identificacion || {};
  const base = curso.alumnoDemo || {};
  const edad = base.edad || 14;
  const grupo = [];
  if (!soloCompaneros) grupo.push(crearAlumnoDemo(curso, { ...base, codigo: codigoPrincipal(curso), edad }));
  const nivel = String(curso.liga?.nivelInicial ?? '');
  const delNivel = curso.liga?.niveles?.[nivel] || [];
  COMPANEROS.forEach((c, i) => {
    const codigo = `${id.curso || ''}${id.ensenanza || ''}${String(i + 2).padStart(2, '0')}`;
    if (existentes.has(codigo)) return;
    const insignias = [...delNivel.slice(i % 2, (i % 2) + (i % 3)), ...(i === 3 ? [] : ['reto-T1-1'])];
    grupo.push(crearAlumnoDemo(curso, { ...c, codigo, edad: Math.max(8, edad + c.dEdad), insignias }));
  });
  return grupo;
}
