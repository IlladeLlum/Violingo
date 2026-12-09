// Simulador del trimestre (panel de parámetros): un alumno ficticio estudia según un escenario y se calcula,
// semana a semana y con el mismo motor que usa la aplicación, qué XP gana, a qué rango llega, cómo va su racha,
// cuándo gasta un comodín y qué alertas saltarían. Sirve para ajustar los parámetros antes de usarlos de verdad.
import { semanasDeTrimestre, temporadaDe } from './calendario.js';
import { sumarDias } from './fechas.js';
import { resumenTrimestre, rangoDe } from './puntos.js';
import { calcularRacha } from './racha.js';
import { diasDeEstudio, resumenSemana } from './estudio.js';
import { alertasDeSemana } from './alertas.js';
import { xpMaxSemana } from './parametros.js';

export const PATRONES_MISION = {
  buena: { nombre: 'Casi siempre lograda', ciclo: ['lograda', 'lograda', 'lograda', 'progreso'] },
  media: { nombre: 'Lograda y en progreso, alternas', ciclo: ['lograda', 'progreso'] },
  dificil: { nombre: 'Con dificultades', ciclo: ['progreso', 'repetir', 'progreso', 'lograda'] },
};

// Estudio regular con una semana floja, una semana en pausa por exámenes y un comodín que salva la racha.
export const ESCENARIO_BASE = {
  trimestre: '', // vacío: el primero
  dias: 6, // días de estudio por semana
  minutos: 30, // minutos al día
  sesiones: 2, // sesiones al día
  valoracion: 3, // media de la evaluación en clase, de 1 a 4
  misiones: 'buena',
  retos: true, // participa en el reto de cada temporada
  semanaComodin: 3, // 0: ninguna. Esa semana falta un día más de la cuenta
  semanaFloja: 6, // 0: ninguna. Esa semana estudia un día y la misión queda «a repetir»
  semanaPausa: 9, // 0: ninguna. Semana entera en modo pausa (exámenes)
  comodines: 1, // comodines guardados al empezar
};

// Orden en que se reparten los días de estudio de la semana (0 = lunes): alterna para no amontonarlos.
const ORDEN_DIAS = [0, 2, 4, 6, 1, 3, 5];
const HORAS = ['17:00', '19:00', '20:30'];

function sesionesDelDia(dia, minutos, n) {
  const partes = Array.from({ length: n }, (_, i) => Math.floor(minutos / n) + (i < minutos % n ? 1 : 0)).filter((m) => m > 0);
  return partes.map((m, i) => {
    const inicio = new Date(`${dia}T${HORAS[i] || '21:00'}:00`);
    return {
      id: `sim-${dia}-${i}`, dia, inicio: inicio.toISOString(), fin: new Date(inicio.getTime() + m * 60000).toISOString(),
      minutos: m, trabajo: ['mision'], manual: false,
    };
  });
}

export function normalizarEscenario(e = {}) {
  const n = (v, min, max, def) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : def);
  const b = ESCENARIO_BASE;
  return {
    trimestre: e.trimestre || b.trimestre,
    dias: Math.round(n(e.dias, 0, 7, b.dias)),
    minutos: Math.round(n(e.minutos, 0, 300, b.minutos)),
    sesiones: Math.round(n(e.sesiones, 1, 3, b.sesiones)),
    valoracion: n(e.valoracion, 1, 4, b.valoracion),
    misiones: PATRONES_MISION[e.misiones] ? e.misiones : b.misiones,
    retos: e.retos ?? b.retos,
    semanaFloja: Math.round(n(e.semanaFloja, 0, 20, b.semanaFloja)),
    semanaPausa: Math.round(n(e.semanaPausa, 0, 20, b.semanaPausa)),
    semanaComodin: Math.round(n(e.semanaComodin, 0, 20, b.semanaComodin)),
    comodines: Math.round(n(e.comodines, 0, 5, b.comodines)),
  };
}

export function simularTrimestre({ curso, p, escenario }) {
  const e = normalizarEscenario(escenario);
  const tri = curso.calendario.trimestres.find((t) => t.id === e.trimestre) || curso.calendario.trimestres[0];
  const semanas = semanasDeTrimestre(tri);
  const ciclo = PATRONES_MISION[e.misiones].ciclo;
  const criterios = ['sim-1', 'sim-2', 'sim-3'].slice(0, Math.max(1, p.xp.criteriosMax));

  // 1. El alumno ficticio: sesiones, misiones valoradas y la pausa.
  const alumno = { codigo: 'SIM', sesiones: [], semanas: {}, pausas: [], comodines: { stock: e.comodines, usados: [] } };
  const temporadasConReto = new Set();
  let n = 0; // semanas activas, para el ciclo de misiones
  for (const s of semanas) {
    if (s.numero === e.semanaPausa) {
      alumno.pausas.push({ id: `sim-pausa-${s.numero}`, desde: s.inicio, hasta: s.fin, motivo: 'examenes', por: 'familia' });
      continue;
    }
    const floja = s.numero === e.semanaFloja;
    let dias = floja ? Math.min(1, e.dias) : e.dias;
    if (s.numero === e.semanaComodin && !floja) dias = Math.max(0, dias - 1);
    for (const k of ORDEN_DIAS.slice(0, dias).sort((a, b) => a - b)) alumno.sesiones.push(...sesionesDelDia(sumarDias(s.inicio, k), e.minutos, e.sesiones));
    const temporada = temporadaDe(curso, s);
    const reto = e.retos && temporada?.reto && !temporadasConReto.has(temporada.id);
    if (reto) temporadasConReto.add(temporada.id);
    const valor = floja ? Math.max(1, e.valoracion - 1) : e.valoracion;
    alumno.semanas[s.clave] = {
      enviada: true, validada: true, estado: floja ? 'repetir' : ciclo[n % ciclo.length],
      valoracion: Object.fromEntries(criterios.map((c) => [c, valor])), retos: !!reto,
    };
    n++;
  }

  // 2. Día a día, como si el alumno abriera la aplicación: los comodines se gastan solos si salvan la racha.
  const estudio = diasDeEstudio(alumno.sesiones, p, alumno.pausas);
  const finTrimestre = semanas[semanas.length - 1].fin;
  const rachaEn = {};
  let rachaMax = 0;
  for (let d = semanas[0].inicio; d <= finTrimestre; d = sumarDias(d, 1)) {
    const r = calcularRacha({
      diasEstudio: estudio, hoy: d, p, pausas: alumno.pausas, protegidos: alumno.comodines.usados, comodinesDisponibles: alumno.comodines.stock,
    });
    if (r.nuevosProtegidos.length) {
      alumno.comodines.usados.push(...r.nuevosProtegidos);
      alumno.comodines.stock -= r.nuevosProtegidos.length;
    }
    const despues = r.nuevosProtegidos.length
      ? calcularRacha({ diasEstudio: estudio, hoy: d, p, pausas: alumno.pausas, protegidos: alumno.comodines.usados })
      : r;
    rachaEn[d] = despues.dias;
    rachaMax = Math.max(rachaMax, despues.dias);
  }

  // 3. Puntos y rangos con el motor de la aplicación; alertas de cada semana al terminarla.
  const resumen = resumenTrimestre({ curso, alumno, p, hoy: finTrimestre, trimestreId: tri.id });
  let acumulado = 0;
  const filas = resumen.semanas.map((s) => {
    acumulado += s.xp?.total || 0;
    const usados = alumno.comodines.usados.filter((d) => d >= s.inicio && d <= s.fin).length;
    const alertas = alertasDeSemana({ curso, alumno, p, semana: s, hoy: sumarDias(s.fin, 1) }).map((a) => a.id);
    const r = resumenSemana(alumno.sesiones, s, p, alumno.pausas);
    return {
      numero: s.numero, clave: s.clave, inicio: s.inicio, fin: s.fin,
      enPausa: s.enPausa, floja: s.numero === e.semanaFloja, conComodin: usados > 0,
      dias: r.diasEstudio, minutos: r.minutosReales, repartidos: r.diasRepartidos,
      mision: alumno.semanas[s.clave]?.estado || null,
      xp: s.xp, acumulado, rango: rangoDe(acumulado, resumen.umbrales).actual,
      racha: rachaEn[s.fin] ?? 0, comodinesUsados: usados, alertas,
    };
  });
  return {
    escenario: e, trimestre: tri, semanas: filas, umbrales: resumen.umbrales, semanasActivas: resumen.semanasActivas,
    xpMaxSemana: xpMaxSemana(p), xpTotal: resumen.xpTotal, rango: resumen.actual, rachaMax,
    comodines: { alEmpezar: e.comodines, usados: alumno.comodines.usados.length },
    alertas: filas.reduce((t, f) => t + f.alertas.length, 0),
  };
}
