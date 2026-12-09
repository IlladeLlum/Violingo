import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolverParametros, xpMaxSemana } from '../js/engine/parametros.js';
import { semanaDelCurso, semanasDeTrimestre } from '../js/engine/calendario.js';
import {
  iniciarSesion, pausarSesion, reanudarSesion, terminarSesion, cerrarSiCambioDeDia, resumenDia, diasDeEstudio,
} from '../js/engine/estudio.js';
import { xpEvaluacion, xpSemana, umbralesRango, rangoDe, resumenTrimestre, colofonia } from '../js/engine/puntos.js';
import { calcularRacha } from '../js/engine/racha.js';
import { insigniasAutomaticas, estadoLiga, estadoMinimos } from '../js/engine/logros.js';
import { alertasDeSemana } from '../js/engine/alertas.js';
import { sumarDias } from '../js/engine/fechas.js';

const curso = {
  identificacion: { ensenanza: 'EP', curso: 3 },
  calendario: { trimestres: [{ id: 'T1', inicio: '2026-09-14', semanas: 12 }, { id: 'T2', inicio: '2027-01-11', semanas: 11 }] },
  insignias: [{ id: 'spiccato', nombre: 'Spiccato', tipo: 'dominio' }, { id: 'trinos', nombre: 'Trinos', tipo: 'dominio' }],
  liga: { nivelInicial: 7, niveles: { 7: ['spiccato', 'trinos'] } },
  minimos: [{ id: 'M1', texto: 'Dos de dos', insignias: ['spiccato', 'trinos'], requeridas: 2 }],
};
const alumno0 = { edad: 14 };
const p = resolverParametros(curso, alumno0);

function sesion(dia, minutos, hora = '18:00', extra = {}) {
  const inicio = new Date(`${dia}T${hora}:00`);
  return { id: `${dia}-${hora}`, dia, inicio: inicio.toISOString(), fin: inicio.toISOString(), minutos, manual: false, registradoEn: inicio.toISOString(), ...extra };
}

test('parámetros: 3.º de EP usa 30 y 120 minutos; un alumno de 9 años, 10 y 40', () => {
  assert.equal(p.tiempo.umbral, 30);
  assert.equal(p.tiempo.tope, 120);
  assert.equal(xpMaxSemana(p), 100);
  const nino = resolverParametros({ calendario: curso.calendario }, { edad: 9 });
  assert.deepEqual([nino.tiempo.umbral, nino.tiempo.tope], [10, 40]);
});

test('calendario: semanas de lunes a domingo', () => {
  assert.equal(semanaDelCurso(curso, '2026-10-14').clave, 'T1-S5');
  assert.equal(semanaDelCurso(curso, '2026-12-25'), null);
  assert.equal(semanasDeTrimestre(curso.calendario.trimestres[0])[11].fin, '2026-12-06');
});

test('evaluación: 50 × media ÷ 4, redondeado y con tres criterios como máximo', () => {
  assert.equal(xpEvaluacion({ a: 4, b: 3, c: 3 }, p), 42);
  assert.equal(xpEvaluacion({ a: 3, b: 3, c: 3 }, p), 38);
  assert.equal(xpEvaluacion({ a: 4, b: 4, c: 4, d: 1 }, p), 50);
  assert.equal(xpEvaluacion({}, p), 0);
});

test('puntos de la semana: solo cuentan misión y evaluación validadas', () => {
  const resumen = { diasEstudio: 6 };
  const reg = { validada: true, estado: 'lograda', valoracion: { a: 4, b: 3, c: 3 }, retos: true };
  assert.equal(xpSemana({ registroSemana: reg, resumen, p }).total, 92);
  assert.equal(xpSemana({ registroSemana: { ...reg, validada: false }, resumen, p }).total, 20);
  assert.equal(xpSemana({ registroSemana: reg, resumen, p, enPausa: true }).total, 0);
});

test('rangos: 330, 660, 900 y 1050 con 12 semanas; Oro baja a 605 con una en pausa', () => {
  const u12 = umbralesRango(12, p);
  assert.deepEqual(u12.map((u) => u.xp), [0, 330, 660, 900, 1050]);
  assert.equal(umbralesRango(11, p)[2].xp, 605);
  const r = rangoDe(352, u12);
  assert.equal(r.actual.id, 'plata');
  assert.equal(r.siguiente.id, 'oro');
});

test('temporizador: pausar y retomar no cuenta el tiempo de pausa', () => {
  const t0 = new Date('2026-10-14T17:00:00');
  let a = iniciarSesion(t0);
  a = pausarSesion(a, new Date(t0.getTime() + 10 * 60000));
  a = reanudarSesion(a, new Date(t0.getTime() + 30 * 60000));
  const s = terminarSesion(a, new Date(t0.getTime() + 45 * 60000), 's1');
  assert.equal(s.minutos, 25);
});

test('temporizador: una sesión en pausa de ayer se cierra en el momento de la pausa', () => {
  const t0 = new Date('2026-10-13T20:00:00');
  const a = pausarSesion(iniciarSesion(t0), new Date(t0.getTime() + 20 * 60000));
  const { activa, cerrada } = cerrarSiCambioDeDia(a, new Date('2026-10-14T09:00:00'), 's2');
  assert.equal(activa, null);
  assert.equal(cerrada.minutos, 20);
  assert.equal(cerrada.dia, '2026-10-13');
});

test('día: varias sesiones suman, el estudio repartido se reconoce y el tope limita', () => {
  const ses = [sesion('2026-10-14', 15, '08:00'), sesion('2026-10-14', 20, '18:00')];
  const r = resumenDia(ses, '2026-10-14', p);
  assert.equal(r.minutos, 35);
  assert.equal(r.cuenta, true);
  assert.equal(r.repartido, true);
  const largo = resumenDia([sesion('2026-10-15', 130)], '2026-10-15', p);
  assert.equal(largo.superaTope, true);
  assert.equal(largo.computables, 120);
  assert.equal(largo.repartido, false);
});

test('racha: un día de descanso por semana no la rompe; el segundo sí', () => {
  const dias = new Set();
  // Semana del 5 al 11 de octubre: estudia todos menos el jueves 8.
  for (const d of ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-09', '2026-10-10', '2026-10-11']) dias.add(d);
  // Semana del 12: estudia lunes y martes.
  dias.add('2026-10-12');
  dias.add('2026-10-13');
  const r = calcularRacha({ diasEstudio: dias, hoy: '2026-10-13', p });
  assert.equal(r.dias, 8);
  dias.delete('2026-10-10'); // segundo hueco en la semana del 5: se rompe
  const r2 = calcularRacha({ diasEstudio: dias, hoy: '2026-10-13', p });
  assert.equal(r2.dias, 4);
});

test('racha: el comodín se gasta solo si salva la racha', () => {
  const dias = new Set(['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09']);
  // 10 y 11 sin estudio: el domingo es el descanso y el sábado lo cubre el comodín.
  const sin = calcularRacha({ diasEstudio: dias, hoy: '2026-10-12', p });
  assert.equal(sin.dias, 0);
  const con = calcularRacha({ diasEstudio: dias, hoy: '2026-10-12', p, comodinesDisponibles: 1 });
  assert.equal(con.dias, 5);
  assert.deepEqual(con.nuevosProtegidos, ['2026-10-10']);
  const nada = calcularRacha({ diasEstudio: new Set(), hoy: '2026-10-12', p, comodinesDisponibles: 2 });
  assert.deepEqual(nada.nuevosProtegidos, []);
});

test('racha: el comodín cubre el hueco reciente y el descanso, el anterior de la misma semana', () => {
  // Semana del 5 al 11: no estudia el jueves 8 ni el sábado 10. El domingo, el descanso se iba al sábado.
  const dias = new Set(['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-09', '2026-10-11']);
  assert.equal(calcularRacha({ diasEstudio: dias, hoy: '2026-10-11', p }).dias, 2);
  const con = calcularRacha({ diasEstudio: dias, hoy: '2026-10-11', p, comodinesDisponibles: 1 });
  assert.equal(con.dias, 5);
  assert.deepEqual(con.nuevosProtegidos, ['2026-10-10']);
});

test('trimestre, colofonia e insignias automáticas', () => {
  const sesiones = [];
  for (let i = 0; i < 28; i++) {
    const dia = sumarDias('2026-09-14', i);
    if (i % 7 < 5) sesiones.push(sesion(dia, 20, '08:00'), sesion(dia, 15, '19:00'));
  }
  const alumno = {
    ...alumno0, sesiones,
    semanas: { 'T1-S1': { validada: true, estado: 'lograda', valoracion: { a: 3, b: 3, c: 2 }, retos: true } },
    compras: [{ id: 'x', precio: 10 }],
  };
  const hoy = '2026-10-14';
  const t = resumenTrimestre({ curso, alumno, p, hoy });
  assert.equal(t.semanas[0].xp.total, 33 + 30 + 15 + 5);
  assert.equal(t.semanas[1].xp.total, 15);
  assert.equal(t.xpTotal, 83 + 15 * 3);
  assert.equal(colofonia({ curso, alumno, p, hoy }).saldo, Math.floor(128 / 10) - 10);
  const auto = insigniasAutomaticas({ curso, alumno, p, hoy });
  assert.equal(auto.find((i) => i.id === 'constancia-4').obtenida, true);
  assert.equal(auto.find((i) => i.id === 'repartido-15').obtenida, true);
  assert.equal(auto.find((i) => i.id === 'repartido-30').obtenida, false);
});

test('Liga y mínimos', () => {
  const alumno = { ...alumno0, insignias: [{ id: 'spiccato', fecha: '2026-10-18' }] };
  const liga = estadoLiga({ curso, alumno });
  assert.equal(liga.actual, 7);
  assert.equal(liga.niveles[5].estado, 'reconocido');
  const completo = estadoLiga({ curso, alumno: { ...alumno, insignias: [{ id: 'spiccato' }, { id: 'trinos' }] } });
  assert.equal(completo.niveles[6].estado, 'completado');
  assert.equal(estadoMinimos({ curso, alumno })[0].cumplido, false);
});

test('alertas: tope superado tres días y horas inusuales', () => {
  const semana = semanaDelCurso(curso, '2026-10-12');
  const sesiones = [
    sesion('2026-10-12', 125), sesion('2026-10-13', 130), sesion('2026-10-14', 121),
    sesion('2026-10-15', 30, '23:30'),
  ];
  const ids = alertasDeSemana({ curso, alumno: { ...alumno0, sesiones }, p, semana, hoy: '2026-10-16' }).map((a) => a.id);
  assert.ok(ids.includes('tope'));
  assert.ok(ids.includes('horas-inusuales'));
  assert.ok(!ids.includes('sin-estudio'));
  const dias = diasDeEstudio(sesiones, p);
  assert.equal(dias.size, 4);
});
