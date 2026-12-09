import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simularTrimestre, normalizarEscenario } from '../js/engine/simulador.js';
import { resolverParametros, xpMaxSemana } from '../js/engine/parametros.js';

const curso = JSON.parse(readFileSync(new URL('../data/curso-ejemplo.json', import.meta.url), 'utf8'));
const p = resolverParametros(curso, null);

test('escenario de ejemplo: comodín, semana floja y semana en pausa', () => {
  const sim = simularTrimestre({ curso, p, escenario: {} });
  const s = Object.fromEntries(sim.semanas.map((x) => [x.numero, x]));
  assert.equal(sim.semanas.length, 12);
  assert.equal(sim.semanasActivas, 11); // la semana 9 está en pausa
  assert.equal(s[9].enPausa, true);
  assert.equal(s[9].xp.total, 0);
  assert.equal(s[3].conComodin, true); // el comodín salva el día de menos de la semana 3
  assert.ok(s[3].racha > s[2].racha);
  assert.equal(s[6].racha, 0); // la semana floja rompe la racha
  assert.equal(s[6].mision, 'repetir');
  assert.equal(s[9].racha, s[8].racha); // la pausa la congela
  assert.equal(sim.comodines.usados, 1);
  assert.equal(sim.xpTotal, sim.semanas[11].acumulado);
  assert.ok(sim.xpTotal <= sim.semanasActivas * xpMaxSemana(p));
  assert.equal(sim.alertas, 0);
});

test('los parámetros y el escenario cambian el resultado', () => {
  const base = simularTrimestre({ curso, p, escenario: {} });
  const generoso = simularTrimestre({ curso, p: { ...p, xp: { ...p.xp, mision: { ...p.xp.mision, lograda: 40 } } }, escenario: {} });
  assert.ok(generoso.xpTotal > base.xpTotal);
  const poco = simularTrimestre({ curso, p, escenario: { minutos: p.tiempo.umbral - 5 } });
  assert.ok(poco.semanas.filter((x) => !x.enPausa).every((x) => x.xp.constancia === 0 && x.alertas.includes('sin-estudio')));
  const mucho = simularTrimestre({ curso, p, escenario: { minutos: p.tiempo.tope + 20, semanaFloja: 0 } });
  assert.ok(mucho.semanas.filter((x) => !x.enPausa).every((x) => x.alertas.includes('tope')));
});

test('el escenario se limita a valores posibles', () => {
  const e = normalizarEscenario({ dias: 12, minutos: -3, sesiones: 9, valoracion: 7, misiones: 'otra', comodines: 'x' });
  assert.deepEqual([e.dias, e.minutos, e.sesiones, e.valoracion, e.misiones, e.comodines], [7, 0, 3, 4, 'buena', 1]);
});
