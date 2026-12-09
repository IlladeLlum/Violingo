// Alertas para el docente. No restan puntos: abren una conversación con el alumno y, si hace falta, con la familia.
import { semanasDeTrimestre, semanaEnPausa, trimestreDe } from './calendario.js';
import { resumenSemana } from './estudio.js';
import { horaDe, diaISO, diaSemana, fechaCorta, horaMinutos, sumarDias, diasEntre } from './fechas.js';
import { listaY, numeroTexto } from './texto.js';

const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export const TIPOS_ALERTA = {
  'sin-estudio': 'Sin estudio',
  tope: 'Tope superado',
  'registro-golpe': 'Registro de golpe',
  'horas-inusuales': 'Horas inusuales',
  'repetir-seguidas': 'Dos «a repetir»',
  pausa: 'Modo pausa',
  'sin-resumen': 'Sin resumen semanal',
};

export function alertasDeSemana({ curso, alumno, p, semana, hoy }) {
  const alertas = [];
  const pausas = alumno.pausas || [];
  if (semanaEnPausa(semana, pausas)) return alertas;
  const sesiones = (alumno.sesiones || []).filter((s) => s.dia >= semana.inicio && s.dia <= semana.fin);
  const r = resumenSemana(alumno.sesiones || [], semana, p, pausas);
  const n = semana.numero;

  if (semana.fin < hoy && r.diasEstudio === 0) {
    alertas.push({
      id: 'sin-estudio', texto: 'Una semana sin estudio',
      detalle: `Ningún día de estudio en la semana ${n}.`,
      sugerencia: 'Preguntar qué ha pasado; si hay un motivo, se puede activar el modo pausa.',
    });
  }
  const diasTope = r.dias.filter((d) => d.superaTope);
  if (diasTope.length >= p.alertas.topeDiasSemana) {
    alertas.push({
      id: 'tope', texto: `Tope diario superado ${diasTope.length} días esta semana`,
      detalle: `${listaY(diasTope.map((d) => d.minutos))} minutos con un tope de ${p.tiempo.tope}.`,
      sugerencia: 'Conviene hablar del descanso.',
    });
  }
  // Toda la semana anotada de golpe: varias sesiones manuales registradas el mismo día.
  const manuales = sesiones.filter((s) => s.manual);
  if (manuales.length >= 3 && manuales.length === sesiones.length) {
    const diasRegistro = new Set(manuales.map((s) => diaISO(s.registradoEn)));
    if (diasRegistro.size === 1) {
      const dia = [...diasRegistro][0];
      const clase = DIAS_SEMANA.indexOf(curso.calendario?.diaClase || 'lunes');
      const vispera = clase >= 0 && diaSemana(dia) === (clase + 6) % 7;
      alertas.push({
        id: 'registro-golpe', texto: 'Toda la semana anotada de golpe',
        detalle: `Toda la semana ${n} se anotó ${vispera ? 'la víspera de la clase' : 'el mismo día'} (${fechaCorta(dia)}).`,
        sugerencia: 'Hablar de cómo lleva el registro: mejor anotarlo cada día.',
      });
    }
  }
  const inusuales = sesiones.filter((s) => {
    const h = horaDe(s.inicio);
    return h >= p.alertas.horaInusualDesde || h < p.alertas.horaInusualHasta;
  }).sort((a, b) => a.inicio.localeCompare(b.inicio));
  if (inusuales.length) {
    const k = inusuales.length;
    alertas.push({
      id: 'horas-inusuales', texto: `Estudio a horas inusuales (${k})`,
      detalle: `${numeroTexto(k, { mayuscula: true })} ${k === 1 ? 'sesión' : 'sesiones'} entre las ${p.alertas.horaInusualDesde}:00 y las ${p.alertas.horaInusualHasta}:00 (${listaY(inusuales.map((s) => horaMinutos(s.inicio)))}).`,
      sugerencia: 'Revisar el horario de estudio y el descanso.',
    });
  }

  // Varias misiones seguidas «a repetir» con mucho tiempo de estudio declarado.
  const tri = curso.calendario.trimestres.find((t) => t.id === semana.trimestre);
  const semanas = tri ? semanasDeTrimestre(tri) : [];
  const i = semanas.findIndex((s) => s.clave === semana.clave);
  const seguidas = Math.max(2, p.alertas.repetirSeguidas || 2);
  if (i >= seguidas - 1) {
    const tramo = semanas.slice(i - seguidas + 1, i + 1);
    const reg = alumno.semanas || {};
    const minimo = p.tiempo.umbral * (p.alertas.repetirFactorUmbral || 5);
    const mucho = (s) => resumenSemana(alumno.sesiones || [], s, p, pausas).minutosReales >= minimo;
    if (tramo.every((s) => reg[s.clave]?.validada && reg[s.clave]?.estado === 'repetir' && mucho(s))) {
      alertas.push({
        id: 'repetir-seguidas', texto: `${numeroTexto(seguidas, { mayuscula: true })} misiones seguidas «a repetir» con mucho tiempo de estudio`,
        detalle: `Semanas ${listaY(tramo.map((s) => s.numero))}, con mucho tiempo declarado.`,
        sugerencia: 'Revisar la estrategia de estudio.',
      });
    }
  }
  return alertas.map((a) => ({ ...a, semana }));
}

// Alertas de las semanas del trimestre en curso hasta hoy, con una clave estable para guardar la conversación.
// Siguen abiertas hasta que el docente las marca como habladas.
// Desde el alta del alumno (en la prueba real): las semanas anteriores no cuentan.
// En el dispositivo del docente (remoto), el trabajo llega con cada resumen: solo se revisan las semanas que el
// último resumen cubre enteras, y si pasa una semana sin resumen se avisa de eso, no de que no haya estudiado.
export function alertasRecientes({ curso, alumno, p, hoy, remoto = false }) {
  const t = trimestreDe(curso, hoy);
  const hasta = remoto ? alumno.ultimoResumen || '' : hoy;
  const semanas = semanasDeTrimestre(t).filter((s) => s.inicio <= hoy && (!alumno.alta || s.fin >= alumno.alta));
  const alertas = semanas
    .filter((s) => !remoto || s.fin <= hasta)
    .flatMap((semana) => alertasDeSemana({ curso, alumno, p, semana, hoy: remoto && hasta < hoy ? sumarDias(hasta, 1) : hoy })
      .map((a) => ({ ...a, clave: `${alumno.codigo}|${semana.clave}|${a.id}`, codigo: alumno.codigo })));
  const desde = alumno.ultimoResumen || alumno.alta;
  if (remoto && desde && diasEntre(desde, hoy) >= 7) {
    const semana = semanas.find((s) => s.inicio <= hoy && hoy <= s.fin) || semanas[semanas.length - 1];
    if (semana) {
      alertas.push({
        id: 'sin-resumen', texto: 'Sin resumen semanal', semana,
        detalle: alumno.ultimoResumen ? `El último resumen llega hasta el ${fechaCorta(alumno.ultimoResumen)}.` : 'Todavía no ha enviado ningún resumen.',
        sugerencia: 'Recordarle que lo envíe por Classroom o por el correo del centro.',
        clave: `${alumno.codigo}|${semana.clave}|sin-resumen`, codigo: alumno.codigo,
      });
    }
  }
  return alertas;
}
