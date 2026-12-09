// Alertas para el docente. No restan puntos: abren una conversación.
import { semanasDeTrimestre, semanaEnPausa } from './calendario.js';
import { resumenSemana } from './estudio.js';
import { horaDe, diaISO } from './fechas.js';

export function alertasDeSemana({ curso, alumno, p, semana, hoy }) {
  const alertas = [];
  const pausas = alumno.pausas || [];
  if (semanaEnPausa(semana, pausas)) return alertas;
  const sesiones = (alumno.sesiones || []).filter((s) => s.dia >= semana.inicio && s.dia <= semana.fin);
  const r = resumenSemana(alumno.sesiones || [], semana, p, pausas);

  if (semana.fin < hoy && r.diasEstudio === 0) {
    alertas.push({ id: 'sin-estudio', texto: 'Una semana sin estudio' });
  }
  if (r.diasTope >= p.alertas.topeDiasSemana) {
    alertas.push({ id: 'tope', texto: `Tope diario superado ${r.diasTope} días esta semana` });
  }
  // Toda la semana anotada de golpe: varias sesiones manuales registradas el mismo día.
  const manuales = sesiones.filter((s) => s.manual);
  if (manuales.length >= 3 && manuales.length === sesiones.length) {
    const diasRegistro = new Set(manuales.map((s) => diaISO(s.registradoEn)));
    if (diasRegistro.size === 1) alertas.push({ id: 'registro-golpe', texto: 'Toda la semana anotada de golpe' });
  }
  const inusuales = sesiones.filter((s) => {
    const h = horaDe(s.inicio);
    return h >= p.alertas.horaInusualDesde || h < p.alertas.horaInusualHasta;
  });
  if (inusuales.length) alertas.push({ id: 'horas-inusuales', texto: `Estudio a horas inusuales (${inusuales.length})` });

  // Dos misiones seguidas «a repetir» con mucho tiempo declarado.
  const semanas = semanasDeTrimestre(curso.calendario.trimestres.find((t) => t.id === semana.trimestre));
  const i = semanas.findIndex((s) => s.clave === semana.clave);
  if (i >= 1) {
    const prev = semanas[i - 1];
    const reg = alumno.semanas || {};
    const mucho = (s) => resumenSemana(alumno.sesiones || [], s, p, pausas).minutos >= p.tiempo.umbral * 5;
    if (reg[semana.clave]?.estado === 'repetir' && reg[prev.clave]?.estado === 'repetir' && mucho(semana) && mucho(prev)) {
      alertas.push({ id: 'repetir-seguidas', texto: 'Dos misiones seguidas «a repetir» con mucho tiempo de estudio' });
    }
  }
  return alertas;
}
