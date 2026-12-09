import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolverParametros } from '../js/engine/parametros.js';
import { semanaDelCurso } from '../js/engine/calendario.js';
import { evaluacionTrimestre, coberturaBloques, criteriosSinMision, nivelDeNota } from '../js/engine/evaluacion.js';
import { alertasDeSemana } from '../js/engine/alertas.js';
import { csvValoraciones, csv } from '../js/engine/exportar.js';
import { listaY } from '../js/engine/texto.js';
import { sumarDias } from '../js/engine/fechas.js';

const niveles = [
  { valor: 4, nombre: 'Excelente', nota: '10-9' }, { valor: 3, nombre: 'Notable', nota: '8-7' },
  { valor: 2, nombre: 'Básico', nota: '6-5' }, { valor: 1, nombre: 'No logrado', nota: '4-1' },
];
const curso = {
  nombre: 'Curso de prueba',
  identificacion: { ensenanza: 'EP', curso: 3 },
  calendario: { diaClase: 'lunes', trimestres: [{ id: 'T1', nombre: '1.er trimestre', inicio: '2026-09-14', semanas: 12 }] },
  rubrica: {
    niveles,
    bloques: [
      { id: 'B1', nombre: 'Técnica', peso: 40, criterios: [{ id: 'A1', codigo: 'A.1', peso: 20 }, { id: 'A2', codigo: 'A.2', peso: 20 }] },
      { id: 'B2', nombre: 'Interpretación', peso: 60, criterios: [{ id: 'X1', codigo: 'X.1', peso: 50 }, { id: 'C9', codigo: 'C.9', peso: 10 }] },
    ],
  },
  misiones: [
    { id: 'T1-S1', criterios: ['A1', 'X1'] }, { id: 'T1-S2', criterios: ['A2', 'X1'] },
    { id: 'T1-S3', criterios: ['X1'] }, { id: 'T1-S4', criterios: ['A1'] },
  ],
};
const alumno = {
  codigo: 'P01', curso: 'prueba', edad: 14,
  semanas: {
    'T1-S1': { validada: true, estado: 'lograda', valoracion: { A1: 4, X1: 3 } },
    'T1-S2': { validada: true, estado: 'progreso', valoracion: { A2: 1, X1: 3 } },
    'T1-S3': { enviada: true, valoracion: { X1: 1 } }, // sin validar: no cuenta
  },
};
const t1 = curso.calendario.trimestres[0];
const p = resolverParametros(curso, { edad: 14 });

function sesion(dia, minutos, hora = '18:00', extra = {}) {
  const inicio = new Date(`${dia}T${hora}:00`);
  return { id: `${dia}-${hora}`, dia, inicio: inicio.toISOString(), fin: inicio.toISOString(), minutos, manual: false, registradoEn: inicio.toISOString(), ...extra };
}

test('evaluación trimestral: medias ponderadas por criterio y bloque; equivalencia × 2,5', () => {
  const ev = evaluacionTrimestre({ curso, alumno, trimestre: t1 });
  assert.equal(ev.bloques[0].media, 2.5); // (4 × 20 + 1 × 20) ÷ 40
  assert.equal(ev.bloques[1].media, 3); // C9 sin valorar no cuenta
  assert.equal(ev.global, 2.8); // (2,5 × 40 + 3 × 60) ÷ 100
  assert.equal(ev.nota10, 7);
  assert.equal(ev.nivel.nombre, 'Notable');
  assert.equal(ev.valoradas, 4);
  assert.equal(nivelDeNota(6.6, niveles).nombre, 'Básico');
  assert.equal(nivelDeNota(9, niveles).nombre, 'Excelente');
});

test('cobertura de bloques con la misión que se pacta y criterios sin misión', () => {
  const semana3 = semanaDelCurso(curso, '2026-09-30');
  const cob = coberturaBloques({ curso, alumno, trimestre: t1, semanaObjetivo: semana3, borrador: { criterios: ['A1'] } });
  const [b1, b2] = cob.bloques;
  assert.deepEqual([b1.plan, b1.hecho, b2.plan, b2.hecho], [3, 3, 3, 2]);
  assert.equal(b2.retrasado, true);
  assert.deepEqual(b1.despues, [4]);
  assert.deepEqual(criteriosSinMision(curso, t1).map((c) => c.id), ['C9']);
});

test('alertas con detalle: tope, registro de golpe la víspera y dos «a repetir»', () => {
  const semana = semanaDelCurso(curso, '2026-10-12'); // semana 5
  const tope = alertasDeSemana({
    curso, alumno: { codigo: 'P01', sesiones: [sesion('2026-10-12', 125), sesion('2026-10-13', 130), sesion('2026-10-14', 121)] }, p, semana, hoy: '2026-10-16',
  }).find((a) => a.id === 'tope');
  assert.equal(tope.detalle, '125, 130 y 121 minutos con un tope de 120.');

  const domingo = new Date('2026-10-18T21:30:00').toISOString();
  const golpe = ['2026-10-12', '2026-10-14', '2026-10-16'].map((d) => sesion(d, 35, '18:00', { manual: true, registradoEn: domingo }));
  const g = alertasDeSemana({ curso, alumno: { codigo: 'P01', sesiones: golpe }, p, semana, hoy: '2026-10-19' }).find((a) => a.id === 'registro-golpe');
  assert.ok(g.detalle.includes('la víspera de la clase'));

  const semana4 = semanaDelCurso(curso, '2026-10-05');
  const sesiones = [];
  for (const s of [semana4, semana]) for (let i = 0; i < 5; i++) sesiones.push(sesion(sumarDias(s.inicio, i), 40));
  const repetir = {
    codigo: 'P01', sesiones,
    semanas: { 'T1-S4': { validada: true, estado: 'repetir' }, 'T1-S5': { validada: true, estado: 'repetir' } },
  };
  const r = alertasDeSemana({ curso, alumno: repetir, p, semana, hoy: '2026-10-19' }).find((a) => a.id === 'repetir-seguidas');
  assert.equal(r.detalle, 'Semanas 4 y 5, con mucho tiempo declarado.');
});

test('CSV: BOM, punto y coma, coma decimal y comillas', () => {
  const texto = csvValoraciones({ curso, alumnos: [alumno], trimestre: t1, equivalencia: true });
  assert.ok(texto.startsWith('﻿Código;Curso;Trimestre;A.1;A.2;X.1;C.9;Media B1;Media B2;Media global;Equivalencia'));
  assert.ok(texto.includes('P01;Curso de prueba;1.er trimestre;4;1;3;;2,5;3;2,8;7'));
  assert.equal(csv([['a;b', 'dijo "hola"']]), '﻿"a;b";"dijo ""hola"""\r\n');
  assert.equal(listaY([1, 2, 3]), '1, 2 y 3');
});
