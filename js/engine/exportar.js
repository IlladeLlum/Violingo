// Exportaciones en CSV para Idoceo y hojas de cálculo: separador «;», coma decimal y BOM para que Excel lea los acentos.
import { evaluacionTrimestre } from './evaluacion.js';

function celda(valor) {
  if (valor == null) return '';
  let s = typeof valor === 'number' ? String(valor).replace('.', ',') : String(valor);
  if (/[";\r\n]/.test(s)) s = `"${s.replaceAll('"', '""')}"`;
  return s;
}

export function csv(filas) {
  return `﻿${filas.map((f) => f.map(celda).join(';')).join('\r\n')}\r\n`;
}

const dos = (x) => (x == null ? null : Math.round(x * 100) / 100);

// Una fila por alumno: media de cada criterio (de 1 a 4), de cada bloque y global; con la equivalencia si está activada.
export function csvValoraciones({ curso, alumnos, trimestre, equivalencia = false }) {
  const criterios = (curso.rubrica?.bloques || []).flatMap((b) => b.criterios);
  const bloques = curso.rubrica?.bloques || [];
  const cabecera = ['Código', 'Curso', 'Trimestre', ...criterios.map((c) => c.codigo || c.id), ...bloques.map((b) => `Media ${b.id}`), 'Media global'];
  if (equivalencia) cabecera.push('Equivalencia 1-10 (orientativa)');
  const filas = [cabecera];
  for (const a of alumnos) {
    const ev = evaluacionTrimestre({ curso, alumno: a, trimestre });
    const porCriterio = Object.fromEntries(ev.bloques.flatMap((b) => b.criterios.map((c) => [c.id, c.media])));
    const fila = [a.codigo, curso.nombre, trimestre.nombre || trimestre.id, ...criterios.map((c) => dos(porCriterio[c.id])), ...ev.bloques.map((b) => dos(b.media)), dos(ev.global)];
    if (equivalencia) fila.push(ev.nota10);
    filas.push(fila);
  }
  return csv(filas);
}

// Una fila por sesión de estudio.
export function csvRegistro({ alumnos, desde = null, hasta = null }) {
  const filas = [['Código', 'Curso', 'Día', 'Hora de inicio', 'Minutos', 'Qué trabajó', 'Anotada a mano', 'Registrada el']];
  for (const a of alumnos) {
    const sesiones = [...(a.sesiones || [])]
      .filter((s) => (!desde || s.dia >= desde) && (!hasta || s.dia <= hasta))
      .sort((x, y) => x.inicio.localeCompare(y.inicio));
    for (const s of sesiones) {
      const inicio = new Date(s.inicio);
      const hora = `${String(inicio.getHours()).padStart(2, '0')}:${String(inicio.getMinutes()).padStart(2, '0')}`;
      const registrada = s.registradoEn ? new Date(s.registradoEn).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '';
      filas.push([a.codigo, a.curso, s.dia, hora, s.minutos, (s.trabajo || []).join(', '), s.manual ? 'sí' : 'no', registrada]);
    }
  }
  return csv(filas);
}
