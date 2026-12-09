// Utilidades de fechas. Un "día" es una cadena local AAAA-MM-DD.

const DIA_MS = 24 * 60 * 60 * 1000;

export function diaISO(fecha) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const a = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${a}-${m}-${dd}`;
}

export function parseDia(dia) {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(dia, n) {
  const d = parseDia(dia);
  d.setDate(d.getDate() + n);
  return diaISO(d);
}

// 0 = lunes ... 6 = domingo
export function diaSemana(dia) {
  return (parseDia(dia).getDay() + 6) % 7;
}

export function lunesDe(dia) {
  return sumarDias(dia, -diaSemana(dia));
}

export function diasEntre(desde, hasta) {
  return Math.round((parseDia(hasta) - parseDia(desde)) / DIA_MS);
}

export function rangoDias(desde, hasta) {
  const dias = [];
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) dias.push(d);
  return dias;
}

export function horaDe(isoDatetime) {
  return new Date(isoDatetime).getHours();
}

const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function letraDia(dia) {
  return DIAS_CORTOS[diaSemana(dia)];
}

export function nombreDia(dia) {
  return DIAS_LARGOS[diaSemana(dia)];
}

export function fechaLarga(dia) {
  const d = parseDia(dia);
  return `${nombreDia(dia)}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function fechaCorta(dia) {
  const d = parseDia(dia);
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function horaMinutos(isoDatetime) {
  const d = new Date(isoDatetime);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
