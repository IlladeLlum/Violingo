import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codificar, decodificar, datosResumen, datosRespuesta, aplicarResumen, aplicarRespuesta } from '../js/engine/intercambio.js';
import { semanaDelCurso } from '../js/engine/calendario.js';

const curso = { id: 'prueba', calendario: { trimestres: [{ id: 'T1', nombre: '1.er trimestre', inicio: '2026-09-14', semanas: 12 }] }, parametros: { xp: { retos: 6 } } };
const t1 = curso.calendario.trimestres[0];
const s4 = semanaDelCurso(curso, '2026-10-05');

function sesion(id, dia, hora, minutos, manual = null) {
  const inicio = new Date(`${dia}T${hora}:00`).toISOString();
  const fin = new Date(new Date(inicio).getTime() + minutos * 60000).toISOString();
  return { id, dia, inicio, fin, minutos, trabajo: ['mision'], manual: !!manual, registradoEn: manual || fin };
}

function alumnoDelAlumno() {
  return {
    codigo: 'P01', edad: 14,
    sesiones: [sesion('a', '2026-10-05', '17:00', 35), sesion('b', '2026-10-06', '18:30', 20, new Date('2026-10-07T21:00:00').toISOString())],
    semanas: { 'T1-S4': { mision: 'T1-S4', enviada: true, enviadaEn: '2026-10-11T19:00:00.000Z', reflexion: { mejora: 'El pulso', falta: 'Afinar' }, autoevaluacion: { Q1: 3 }, grabacion: { classroom: true, local: true } } },
    propuestas: [{ id: 'p1', tipo: 'reto', texto: 'Un dúo', estado: 'pendiente' }],
    pausas: [{ id: 'pa1', desde: '2026-10-20', hasta: '2026-10-26', motivo: 'examenes', por: 'familia' }],
    retos: { 'T1-2': true }, comodines: { stock: 1, usados: [] }, insignias: [],
  };
}

test('el código va y vuelve igual, y detecta un carácter cambiado', async () => {
  const datos = datosResumen({ alumno: alumnoDelAlumno(), curso, trimestre: t1, hoy: '2026-10-11' });
  const codigo = await codificar({ tipo: 'resumen', codigo: 'P01', semana: s4, datos });
  assert.match(codigo, /^VLG1-P01-S04-[0-9A-Z-]+$/);
  const leido = await decodificar(`Hola, te paso mi código:\n${codigo.toLowerCase()}\n`);
  assert.equal(leido.tipo, 'resumen');
  assert.equal(leido.codigo, 'P01');
  assert.deepEqual(leido.datos, JSON.parse(JSON.stringify(datos)));
  const i = codigo.length - 8;
  const roto = codigo.slice(0, i) + (codigo[i] === 'A' ? 'B' : 'A') + codigo.slice(i + 1);
  await assert.rejects(decodificar(roto), /carácter cambiado|no es válido/);
  await assert.rejects(decodificar('hola'), /No es un código de Violingo/);
});

test('el docente carga el resumen sin perder sus valoraciones', async () => {
  const docente = {
    codigo: 'P01', edad: 14,
    sesiones: [sesion('vieja', '2026-09-20', '17:00', 30), sesion('borrada', '2026-10-05', '09:00', 15)],
    semanas: { 'T1-S4': { validada: true, estado: 'lograda', valoracion: { Q1: 4 }, comentario: 'Bien' } },
    propuestas: [], pausas: [], insignias: [],
  };
  const d = datosResumen({ alumno: alumnoDelAlumno(), curso, trimestre: t1, hoy: '2026-10-11' });
  const r = aplicarResumen(docente, JSON.parse(JSON.stringify(d)));
  assert.equal(r.aplicado, true);
  assert.deepEqual(docente.sesiones.map((s) => s.id).sort(), ['a', 'b']);
  assert.equal(docente.sesiones.find((s) => s.id === 'b').manual, true);
  assert.equal(docente.semanas['T1-S4'].comentario, 'Bien');
  assert.equal(docente.semanas['T1-S4'].reflexion.mejora, 'El pulso');
  assert.equal(docente.semanas['T1-S4'].grabacion.local, undefined);
  assert.equal(r.nuevasPausas.length, 1);
  assert.equal(aplicarResumen(docente, { ...d, hasta: '2026-10-01' }).aplicado, false);
});

test('el alumno carga la respuesta: valoración, misión pactada, insignias y parámetros', async () => {
  const docente = {
    codigo: 'P01', edad: 14, insignias: [{ id: 'spiccato', fecha: '2026-10-12', por: 'docente' }],
    semanas: {
      'T1-S4': { enviada: true, validada: true, estado: 'lograda', valoracion: { Q1: 4 }, comentario: '¡Muy bien!' },
      'T1-S5': { misionPropia: { id: 'T1-S5-pactada', titulo: 'Pactada', criterios: ['Q1'] }, pactadaEn: '2026-10-12' },
    },
    propuestas: [{ id: 'p1', texto: 'Un dúo', estado: 'aprobada' }], pausas: [], exenciones: [], nivelLiga: 7,
  };
  const alumno = alumnoDelAlumno();
  const cursoAlumno = { id: 'prueba', calendario: curso.calendario };
  const codigo = await codificar({ tipo: 'respuesta', codigo: 'P01', semana: s4, datos: datosRespuesta({ alumno: docente, curso, trimestre: t1 }) });
  const leido = await decodificar(codigo);
  assert.equal(leido.tipo, 'respuesta');
  const r = aplicarRespuesta(alumno, cursoAlumno, leido.datos);
  assert.deepEqual(r.semanasValidadas, ['T1-S4']);
  assert.equal(alumno.semanas['T1-S4'].comentario, '¡Muy bien!');
  assert.equal(alumno.semanas['T1-S4'].reflexion.mejora, 'El pulso');
  assert.equal(alumno.semanas['T1-S5'].misionPropia.titulo, 'Pactada');
  assert.deepEqual(alumno.insignias.map((i) => i.id), ['spiccato']);
  assert.equal(alumno.propuestas[0].estado, 'aprobada');
  assert.equal(r.cursoCambiado, true);
  assert.equal(cursoAlumno.parametros.xp.retos, 6);
});
