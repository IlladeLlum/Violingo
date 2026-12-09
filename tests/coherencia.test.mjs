import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosCoherencia, misionesDeUd, rangosTexto } from '../js/engine/coherencia.js';

// Programación de prueba, inventada: solo reproduce la forma de los datos.
const curso = {
  calendario: { trimestres: [{ id: 'T1', nombre: '1.er trimestre', inicio: '2026-09-14', semanas: 4 }] },
  rubrica: { bloques: [{ id: 'B1', nombre: 'Interpretación', peso: 100, criterios: [
    { id: 'Q1', codigo: 'Q.1', peso: 50 }, { id: 'Q2', codigo: 'Q.2', peso: 30 }, { id: 'Q3', codigo: 'Q.3', peso: 20 }] }] },
  uds: [
    { id: 'U1', objetivos: ['O.5'], criteriosEvaluacion: ['C.E.6'], competencias: ['LEN1'], trimestres: { T1: 'principal' } },
    { id: 'U2', objetivos: ['O.1', 'O.2', 'O.3', 'O.6'], criteriosEvaluacion: ['C.E.2', 'C.E.3', 'C.E.6'], competencias: ['ART2', 'CIE2'], trimestres: { T1: 'principal' } },
  ],
  misiones: [{ id: 'T1-S1', criterios: ['Q1'], uds: ['U2'] }, { id: 'T1-S3', criterios: ['Q2'], uds: ['U2'] }],
  programacion: {
    tablas: { relaciones: 'tabla 9', competencias: 'tabla 4' },
    objetivos: ['O.1', 'O.2', 'O.3', 'O.4', 'O.5', 'O.6'].map((id) => ({ id })),
    criteriosEvaluacion: ['C.E.1', 'C.E.2', 'C.E.3', 'C.E.4', 'C.E.5', 'C.E.6', 'C.E.7'].map((id) => ({ id })),
    relaciones: [
      { objetivo: 'O.1', criterios: ['C.E.1'], calificacion: ['Q1'], uds: ['U2'] },
      { objetivo: 'O.2', criterios: ['C.E.2'], calificacion: ['Q2'], uds: ['U2'] },
      { objetivo: 'O.4', criterios: ['C.E.4'], calificacion: ['Q2'], uds: ['U2'] },
      { objetivo: 'O.3', criterios: ['C.E.3'], calificacion: ['Q1'], uds: ['U2'] },
      { objetivo: 'O.5', criterios: ['C.E.6'], calificacion: ['Q1'], uds: ['U1'] },
      { objetivo: 'O.6', criterios: ['C.E.7'], calificacion: ['Q2'], uds: ['U2'] },
    ],
    competencias: [{ id: 'LEN', uds: ['U1', 'X2'] }, { id: 'ART', uds: ['U2'] }, { id: 'CIE', uds: ['U1'] }],
  },
};

test('coherencia de una UD con la tabla de relaciones', () => {
  const { porUd } = avisosCoherencia(curso);
  const textos = porUd.U2.map((a) => a.texto);
  assert.ok(textos.includes('La tabla 9 asigna O.4 y C.E.4 a esta UD, pero la ficha no los recoge.'));
  assert.ok(textos.includes('La ficha incluye O.1 y O.6, pero no sus criterios, C.E.1 y C.E.7.'));
  assert.ok(textos.includes('La ficha evalúa C.E.6 sin incluir su objetivo, O.5.'));
  assert.ok(textos.includes('La ficha cita CIE2, pero la tabla 4 no vincula la CIE a esta UD.'));
  assert.equal(porUd.U1.filter((a) => a.tipo === 'relaciones').length, 0);
});

test('avisos generales: criterios sin UD, erratas, rúbrica y misiones', () => {
  const { generales, porUd } = avisosCoherencia(curso);
  const textos = generales.map((a) => a.texto);
  assert.ok(textos.includes('C.E.5 no aparece en ninguna ficha de UD: no se evalúa en ninguna unidad.'));
  assert.ok(textos.some((t) => t.startsWith('La tabla 4 cita «X2» entre las UD de la LEN') && t.endsWith('¿es la U2?')));
  assert.ok(textos.includes('Q.3 no está vinculado a ningún criterio de evaluación en la tabla 9.'));
  assert.ok(textos.includes('En el 1.er trimestre, ninguna misión del banco valora Q.3.'));
  assert.ok(porUd.U1.some((a) => a.texto.startsWith('Es principal en el 1.er trimestre')));
});

test('semanas del banco por UD y rangos en texto', () => {
  assert.deepEqual(misionesDeUd(curso, 'U2').map((x) => x.semanas), [[1, 3]]);
  assert.equal(rangosTexto([12, 2, 4, 5, 6, 7, 8, 9, 10]), '2, 4 a 10 y 12');
  assert.equal(rangosTexto([2, 3]), '2 y 3');
});
