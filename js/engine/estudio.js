// Registro del estudio: sesiones, temporizador con pausa y resumen por día.
// Un día puede tener varias sesiones: «más veces y menos tiempo» es mejor que una sesión larga.
import { diaISO, sumarDias } from './fechas.js';
import { diaEnPausa } from './calendario.js';

const MIN_MS = 60 * 1000;

// ---------- Temporizador ----------
// activa = { inicio, desde, acumuladoMs, enPausa, pausadaEn, dia, trabajo }

export function iniciarSesion(ahora, trabajo = []) {
  const iso = ahora.toISOString();
  return { inicio: iso, desde: iso, acumuladoMs: 0, enPausa: false, pausadaEn: null, dia: diaISO(ahora), trabajo };
}

export function msActivos(activa, ahora) {
  if (!activa) return 0;
  if (activa.enPausa) return activa.acumuladoMs;
  return activa.acumuladoMs + Math.max(0, ahora - new Date(activa.desde));
}

export function pausarSesion(activa, ahora) {
  if (!activa || activa.enPausa) return activa;
  return { ...activa, acumuladoMs: msActivos(activa, ahora), enPausa: true, pausadaEn: ahora.toISOString() };
}

export function reanudarSesion(activa, ahora) {
  if (!activa || !activa.enPausa) return activa;
  return { ...activa, enPausa: false, pausadaEn: null, desde: ahora.toISOString() };
}

// Cierra la sesión y devuelve el registro definitivo (o null si no llega a un minuto).
export function terminarSesion(activa, ahora, id) {
  if (!activa) return null;
  const ms = msActivos(activa, ahora);
  const minutos = Math.round(ms / MIN_MS);
  if (minutos < 1) return null;
  const fin = activa.enPausa && activa.pausadaEn ? activa.pausadaEn : ahora.toISOString();
  return {
    id, dia: activa.dia, inicio: activa.inicio, fin, minutos,
    trabajo: activa.trabajo || [], manual: false, registradoEn: ahora.toISOString(),
  };
}

// Si la sesión quedó abierta de un día anterior, se cierra en la pausa o al final de aquel día.
export function cerrarSiCambioDeDia(activa, ahora, id) {
  if (!activa || activa.dia === diaISO(ahora)) return { activa, cerrada: null };
  const finDia = new Date(`${sumarDias(activa.dia, 1)}T00:00:00`);
  const momento = activa.enPausa && activa.pausadaEn ? new Date(activa.pausadaEn) : finDia;
  return { activa: null, cerrada: terminarSesion(activa, momento, id) };
}

export function sesionManual({ id, dia, hora, minutos, trabajo = [], ahora }) {
  const inicio = new Date(`${dia}T${hora || '18:00'}:00`);
  const fin = new Date(inicio.getTime() + minutos * MIN_MS);
  return {
    id, dia, inicio: inicio.toISOString(), fin: fin.toISOString(), minutos,
    trabajo, manual: true, registradoEn: ahora.toISOString(),
  };
}

// ---------- Resúmenes ----------

export function sesionesDelDia(sesiones, dia) {
  return sesiones.filter((s) => s.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export function resumenDia(sesiones, dia, p, { pausas = [], extraMin = 0 } = {}) {
  const lista = sesionesDelDia(sesiones, dia);
  const minutos = lista.reduce((t, s) => t + s.minutos, 0) + extraMin;
  const validas = lista.filter((s) => s.minutos >= p.repartido.minutosSesionMin).length;
  return {
    dia,
    sesiones: lista,
    minutos,
    computables: Math.min(minutos, p.tiempo.tope), // el tiempo por encima del tope no suma
    cuenta: minutos >= p.tiempo.umbral && !diaEnPausa(dia, pausas),
    superaTope: minutos > p.tiempo.tope,
    repartido: validas >= p.repartido.sesionesMin,
    enPausa: diaEnPausa(dia, pausas),
  };
}

export function resumenSemana(sesiones, semana, p, pausas = []) {
  const dias = [];
  for (let d = semana.inicio; d <= semana.fin; d = sumarDias(d, 1)) dias.push(resumenDia(sesiones, d, p, { pausas }));
  const diasEstudio = dias.filter((d) => d.cuenta).length;
  return {
    dias,
    diasEstudio,
    minutos: dias.reduce((t, d) => t + d.computables, 0),
    minutosReales: dias.reduce((t, d) => t + d.minutos, 0), // sin aplicar el tope
    sesiones: dias.reduce((t, d) => t + d.sesiones.length, 0),
    diasRepartidos: dias.filter((d) => d.repartido).length,
    diasTope: dias.filter((d) => d.superaTope).length,
  };
}

export function diasDeEstudio(sesiones, p, pausas = []) {
  const porDia = new Map();
  for (const s of sesiones) porDia.set(s.dia, (porDia.get(s.dia) || 0) + s.minutos);
  const set = new Set();
  for (const [dia, min] of porDia) if (min >= p.tiempo.umbral && !diaEnPausa(dia, pausas)) set.add(dia);
  return set;
}
