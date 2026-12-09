// Reúne en un objeto todo lo que necesitan las pantallas: curso, alumno, parámetros y cálculos del motor.
import { resolverParametros } from './engine/parametros.js';
import { diaISO, sumarDias } from './engine/fechas.js';
import { semanaDelCurso, trimestreDe, temporadaDe, semanasDeTrimestre, semanaPorClave } from './engine/calendario.js';
import { resumenTrimestre, colofonia } from './engine/puntos.js';
import { calcularRacha } from './engine/racha.js';
import { diasDeEstudio, resumenDia, resumenSemana, msActivos } from './engine/estudio.js';
import { todasLasInsignias, estadoLiga, estadoMinimos, proximaInsignia } from './engine/logros.js';
import { alertasRecientes } from './engine/alertas.js';
import { tiposInicio } from './data/hexad.js';
import { ahoraDe } from './estado.js';

export function criteriosDelCurso(curso) {
  const lista = [];
  for (const b of curso.rubrica?.bloques || []) for (const c of b.criterios) lista.push({ ...c, bloque: b });
  return lista;
}

export function criterio(curso, id) {
  return criteriosDelCurso(curso).find((c) => c.id === id) || { id, nombre: id, codigo: id, corto: id, descriptores: {} };
}

// La misión pactada de la semana o, si no la hay, la del banco del curso.
export function misionDe(curso, semana, registro = {}) {
  if (!semana) return null;
  if (registro.misionPropia) return registro.misionPropia;
  const id = registro.mision || semana.clave;
  return (curso.misiones || []).find((m) => m.id === id) || null;
}

function ordenClaves(a, b) {
  const [ta, sa] = a.split('-S');
  const [tb, sb] = b.split('-S');
  return ta === tb ? Number(sa) - Number(sb) : ta.localeCompare(tb);
}

// Última valoración del docente de cada criterio, de la semana más reciente.
export function ultimasValoraciones(alumno) {
  const out = {};
  const claves = Object.keys(alumno.semanas || {}).sort(ordenClaves);
  for (const k of claves) {
    const reg = alumno.semanas[k];
    if (!reg.validada || !reg.valoracion) continue;
    for (const [c, v] of Object.entries(reg.valoracion)) out[c] = { valor: v, semana: k };
  }
  return out;
}

export function contextoAlumno(app, alumno, ruta) {
  const { estado, cursos } = app;
  const curso = cursos[alumno.curso];
  const p = resolverParametros(curso, alumno);
  const ahora = ahoraDe(estado);
  const hoy = diaISO(ahora);
  const activaMin = alumno.activa ? Math.floor(msActivos(alumno.activa, ahora) / 60000) : 0;
  const sesiones = alumno.activa && activaMin > 0
    ? [...alumno.sesiones, { id: 'activa', dia: alumno.activa.dia, inicio: alumno.activa.inicio, minutos: activaMin, activa: true }]
    : alumno.sesiones;
  const vista = { ...alumno, sesiones };

  const semana = semanaDelCurso(curso, hoy);
  const trimestre = trimestreDe(curso, hoy);
  const registro = semana ? alumno.semanas?.[semana.clave] || {} : {};
  const resumenT = resumenTrimestre({ curso, alumno: vista, p, hoy, trimestreId: trimestre.id });
  const racha = calcularRacha({
    diasEstudio: diasDeEstudio(sesiones, p, alumno.pausas), hoy, p, pausas: alumno.pausas, protegidos: alumno.comodines?.usados || [],
  });
  const insignias = todasLasInsignias({ curso, alumno: vista, p, hoy });
  const tipos = tiposInicio(alumno.hexad);
  const semanasT = semanasDeTrimestre(trimestre);

  return {
    app, estado, ruta, curso, alumno, vistaAlumno: vista, p, ahora, hoy, ayer: sumarDias(hoy, -1),
    semana, trimestre, semanasT, registro,
    mision: misionDe(curso, semana, registro),
    temporada: temporadaDe(curso, semana),
    dia: resumenDia(sesiones, hoy, p, { pausas: alumno.pausas }),
    resumenSemana: semana ? resumenSemana(sesiones, semana, p, alumno.pausas) : null,
    resumenT, racha, insignias, tipos,
    colofonia: colofonia({ curso, alumno: vista, p, hoy }),
    liga: estadoLiga({ curso, alumno }),
    minimos: estadoMinimos({ curso, alumno }),
    proxima: proximaInsignia({ curso, alumno, mision: misionDe(curso, semana, registro) }),
    valoraciones: ultimasValoraciones(alumno),
    modoEstudio: !!alumno.ajustes?.modoEstudio && p.franja.modoEstudio,
    tallerVisible: !(alumno.ajustes?.modoEstudio && alumno.ajustes?.ocultarTaller),
  };
}

export function construirContexto(app, ruta) {
  return contextoAlumno(app, app.estado.alumnos[app.estado.alumnoActivo], ruta);
}

// ---------- Vista del docente ----------

export const ESTADOS_MISION = { lograda: 'Lograda', progreso: 'En progreso', repetir: 'A repetir' };

// Entregas pendientes de validar de un alumno, de la más antigua a la más reciente.
export function pendientesDe(curso, alumno) {
  return Object.entries(alumno.semanas || {})
    .filter(([, r]) => r.enviada && !r.validada)
    .map(([clave, r]) => ({ alumno, curso, clave, semana: semanaPorClave(curso, clave), registro: r, enviadaEn: r.enviadaEn || '' }))
    .filter((x) => x.semana)
    .sort((a, b) => a.enviadaEn.localeCompare(b.enviadaEn));
}

function fichaDelGrupo(app, alumno, hoy) {
  const curso = app.cursos[alumno.curso];
  const p = resolverParametros(curso, alumno);
  const semana = semanaDelCurso(curso, hoy);
  const trimestre = trimestreDe(curso, hoy);
  const registro = semana ? alumno.semanas?.[semana.clave] || {} : {};
  const resumen = semana ? resumenSemana(alumno.sesiones || [], semana, p, alumno.pausas) : null;
  const resumenT = resumenTrimestre({ curso, alumno, p, hoy, trimestreId: trimestre.id });
  const pendientes = pendientesDe(curso, alumno);
  let mision;
  if (pendientes.length) mision = { id: 'valorar', texto: 'Por valorar' };
  else if (registro.validada) mision = { id: registro.estado, texto: ESTADOS_MISION[registro.estado] || 'Validada' };
  else mision = { id: 'curso', texto: 'En curso' };
  const alertas = alertasRecientes({ curso, alumno, p, hoy, remoto: app.estado.modo === 'real' && app.estado.dispositivo === 'docente' });
  return { alumno, curso, p, semana, trimestre, registro, resumen, resumenT, pendientes, mision, alertas, tipos: tiposInicio(alumno.hexad) };
}

export function contextoDocente(app, ruta) {
  const { estado, cursos } = app;
  const ahora = ahoraDe(estado);
  const hoy = diaISO(ahora);
  const alumnos = Object.values(estado.alumnos)
    .filter((a) => cursos[a.curso])
    .sort((x, y) => x.curso.localeCompare(y.curso) || x.codigo.localeCompare(y.codigo));
  const fichas = alumnos.map((a) => fichaDelGrupo(app, a, hoy));
  const conversaciones = estado.docente?.alertas || {};
  const calculadas = fichas.flatMap((f) => f.alertas.map((a) => ({ ...a, curso: f.curso })));
  const avisos = (estado.docente?.avisos || []).map((a) => ({ ...a, curso: cursos[estado.alumnos[a.codigo]?.curso] }));
  const alertas = [...calculadas, ...avisos].map((a) => ({ ...a, conversacion: conversaciones[a.clave] || null, abierta: (conversaciones[a.clave]?.estado || 'abierta') === 'abierta' }));
  const porValorar = fichas.flatMap((f) => f.pendientes).sort((a, b) => a.enviadaEn.localeCompare(b.enviadaEn));
  const primero = fichas[0];
  return {
    app, estado, ruta, cursos, ahora, hoy, fichas, alertas, porValorar,
    alertasAbiertas: alertas.filter((a) => a.abierta).length,
    semana: primero?.semana || null,
    trimestre: primero?.trimestre || null,
  };
}
