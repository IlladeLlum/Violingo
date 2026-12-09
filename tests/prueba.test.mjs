import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trocearCodigos } from '../js/acciones/prueba.js';
import { resultadoHexad, LETRAS_HEXAD, erroresPrueba } from '../js/views/prueba.js';
import { resumenTrimestre } from '../js/engine/puntos.js';
import { alertasRecientes } from '../js/engine/alertas.js';
import { resolverParametros } from '../js/engine/parametros.js';

const curso = JSON.parse(readFileSync(new URL('../data/curso-ejemplo.json', import.meta.url), 'utf8'));

function alumnoBase(extra = {}) {
  return { codigo: 'P01', curso: curso.id, edad: 14, sesiones: [], semanas: {}, pausas: [], insignias: [], comodines: { stock: 0, usados: [] }, ...extra };
}

test('separa varios códigos pegados con texto alrededor', () => {
  const texto = 'Hola:\nVLG1-P01-S04-AB12-CD34 -\n EF56-XY9Z. Gracias\nY otro: vlg1-P02-S04-0000-1111\n';
  assert.deepEqual(trocearCodigos(texto), ['VLG1-P01-S04-AB12-CD34-EF56-XY9Z', 'vlg1-P02-S04-0000-1111']);
  assert.deepEqual(trocearCodigos('sin códigos'), []);
});

test('el cuestionario Hexad da la media de cada tipo (frases de relleno)', () => {
  const items = Object.entries(LETRAS_HEXAD).flatMap(([l, tipo]) => [1, 2, 3, 4].map((n) => ({ id: `${l}${n}`, tipo, texto: `Relleno ${l}${n}` })));
  const c = { cuestionarioHexad: { items } };
  const respuestas = Object.fromEntries(items.map((it) => [it.id, it.id.startsWith('A') ? Number(it.id[1]) + 3 : 4]));
  const r = resultadoHexad(c, respuestas);
  assert.equal(r.triunfador, 5.5); // (4 + 5 + 6 + 7) / 4
  assert.equal(r.filantropo, 4);
  assert.equal(Object.keys(r).length, 6);
  assert.deepEqual(resultadoHexad({ cuestionarioHexad: { items: items.slice(0, 10) } }, respuestas).jugador, 0);
});

test('la preparación pide código sin guiones y las cuatro comprobaciones', () => {
  const checks = { centro: true, consentimiento: true, grabaciones: true, codigo: true };
  assert.equal(erroresPrueba({ dispositivo: 'alumno', codigo: '3EP01', edad: 14, checks }).length, 0);
  assert.equal(erroresPrueba({ dispositivo: 'alumno', codigo: '3EP-01', edad: 14, checks }).length, 1);
  assert.equal(erroresPrueba({ dispositivo: 'docente', codigos: '3EP01, 3EP02', checks: { ...checks, centro: false } }).length, 1);
});

test('las semanas anteriores al alta no cuentan para los rangos', () => {
  const p = resolverParametros(curso, alumnoBase());
  const hoy = '2026-10-14';
  const sin = resumenTrimestre({ curso, alumno: alumnoBase(), p, hoy, trimestreId: 'T1' });
  const con = resumenTrimestre({ curso, alumno: alumnoBase({ alta: '2026-10-12' }), p, hoy, trimestreId: 'T1' });
  assert.equal(sin.semanasActivas, 12);
  assert.equal(con.semanasActivas, 8); // las semanas 1 a 4 son anteriores al alta (lunes 12 de octubre, semana 5)
  assert.equal(con.semanas.filter((s) => s.antesAlta).length, 4);
  assert.ok(con.umbrales[2].xp < sin.umbrales[2].xp);
});

test('en el dispositivo del docente, sin resumen se avisa de eso y no de falta de estudio', () => {
  const p = resolverParametros(curso, alumnoBase());
  const alumno = alumnoBase({ alta: '2026-10-05' });
  const hoy = '2026-10-21';
  const remotas = alertasRecientes({ curso, alumno, p, hoy, remoto: true });
  assert.deepEqual(remotas.map((a) => a.id), ['sin-resumen']);
  assert.match(remotas[0].detalle, /Todavía no ha enviado/);
  // En el propio dispositivo del alumno, las semanas sin estudio desde el alta sí cuentan.
  const locales = alertasRecientes({ curso, alumno, p, hoy });
  assert.deepEqual(locales.map((a) => a.id), ['sin-estudio', 'sin-estudio']);
  // Con un resumen que cubre la semana 4 entera (sin estudio): alerta de esa semana; la 5 aún no ha llegado.
  const conResumen = alertasRecientes({ curso, alumno: { ...alumno, ultimoResumen: '2026-10-12' }, p, hoy, remoto: true });
  assert.deepEqual(conResumen.map((a) => `${a.id}:${a.semana.numero}`), ['sin-estudio:4', 'sin-resumen:6']);
});
