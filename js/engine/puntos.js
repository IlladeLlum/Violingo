// Puntos de experiencia (XP), rangos trimestrales y colofonia.
import { semanasDeTrimestre, semanaEnPausa, trimestreDe } from './calendario.js';
import { resumenSemana } from './estudio.js';
import { xpMaxSemana } from './parametros.js';

// 50 × (media de los criterios valorados ÷ 4), redondeado. Como máximo, tres criterios.
export function xpEvaluacion(valoracion, p) {
  const valores = Object.values(valoracion || {}).filter((v) => typeof v === 'number').slice(0, p.xp.criteriosMax);
  if (!valores.length) return 0;
  const media = valores.reduce((a, b) => a + b, 0) / valores.length;
  return Math.round((p.xp.evaluacionMax * media) / 4);
}

// registroSemana: lo que el alumno y el docente han guardado de esa semana.
export function xpSemana({ registroSemana = {}, resumen, p, enPausa = false }) {
  if (enPausa) return { evaluacion: 0, mision: 0, constancia: 0, retos: 0, total: 0, enPausa: true };
  const validada = !!registroSemana.validada;
  const evaluacion = validada ? xpEvaluacion(registroSemana.valoracion, p) : 0;
  const mision = validada && registroSemana.estado ? (p.xp.mision[registroSemana.estado] ?? 0) : 0;
  const constancia = Math.min(resumen?.diasEstudio || 0, p.xp.constanciaDiasMax) * p.xp.constanciaDia;
  const retos = registroSemana.retos ? p.xp.retos : 0;
  return { evaluacion, mision, constancia, retos, total: evaluacion + mision + constancia + retos, enPausa: false };
}

export function umbralesRango(semanasActivas, p) {
  const max = semanasActivas * xpMaxSemana(p);
  return p.rangos.map((r) => ({ ...r, xp: Math.round((max * r.pct) / 100) }));
}

export function rangoDe(xp, umbrales) {
  let actual = umbrales[0];
  for (const u of umbrales) if (xp >= u.xp) actual = u;
  const i = umbrales.indexOf(actual);
  return { actual, siguiente: umbrales[i + 1] || null, indice: i };
}

// Resumen del trimestre que contiene "hoy" (o del indicado).
export function resumenTrimestre({ curso, alumno, p, hoy, trimestreId }) {
  const t = trimestreId
    ? curso.calendario.trimestres.find((x) => x.id === trimestreId)
    : trimestreDe(curso, hoy);
  const pausas = alumno.pausas || [];
  const semanas = semanasDeTrimestre(t).map((s) => {
    const enPausa = semanaEnPausa(s, pausas);
    const empezada = s.inicio <= hoy;
    const antesAlta = !!alumno.alta && s.fin < alumno.alta; // prueba real: semanas anteriores al alta
    const resumen = resumenSemana(alumno.sesiones || [], s, p, pausas);
    const xp = empezada ? xpSemana({ registroSemana: alumno.semanas?.[s.clave], resumen, p, enPausa }) : null;
    return { ...s, enPausa, antesAlta, empezada, terminada: s.fin < hoy, actual: s.inicio <= hoy && hoy <= s.fin, resumen, xp };
  });
  const semanasActivas = semanas.filter((s) => !s.enPausa && !s.antesAlta).length;
  const umbrales = umbralesRango(Math.max(semanasActivas, 1), p);
  const xpTotal = semanas.reduce((t2, s) => t2 + (s.xp?.total || 0), 0);
  return { trimestre: t, semanas, semanasActivas, umbrales, xpTotal, ...rangoDe(xpTotal, umbrales) };
}

export function xpDeTodo({ curso, alumno, p, hoy }) {
  return curso.calendario.trimestres.reduce(
    (t, tri) => (tri.inicio <= hoy ? t + resumenTrimestre({ curso, alumno, p, hoy, trimestreId: tri.id }).xpTotal : t),
    0,
  );
}

export function colofonia({ curso, alumno, p, hoy }) {
  const ganada = Math.floor(xpDeTodo({ curso, alumno, p, hoy }) / p.colofonia.porXP);
  const gastada = (alumno.compras || []).reduce((t, c) => t + c.precio, 0);
  return { ganada, gastada, saldo: ganada - gastada };
}
