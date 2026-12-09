// Reúne en un objeto todo lo que necesitan las pantallas: curso, alumno, parámetros y cálculos del motor.
import { resolverParametros } from './engine/parametros.js';
import { diaISO, sumarDias } from './engine/fechas.js';
import { semanaDelCurso, trimestreDe, temporadaDe, semanasDeTrimestre } from './engine/calendario.js';
import { resumenTrimestre, colofonia } from './engine/puntos.js';
import { calcularRacha } from './engine/racha.js';
import { diasDeEstudio, resumenDia, resumenSemana, msActivos } from './engine/estudio.js';
import { todasLasInsignias, estadoLiga, estadoMinimos, proximaInsignia } from './engine/logros.js';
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

// Última valoración del docente de cada criterio, de la semana más reciente.
export function ultimasValoraciones(alumno) {
  const out = {};
  const claves = Object.keys(alumno.semanas || {}).sort((a, b) => {
    const [ta, sa] = a.split('-S');
    const [tb, sb] = b.split('-S');
    return ta === tb ? Number(sa) - Number(sb) : ta.localeCompare(tb);
  });
  for (const k of claves) {
    const reg = alumno.semanas[k];
    if (!reg.validada || !reg.valoracion) continue;
    for (const [c, v] of Object.entries(reg.valoracion)) out[c] = { valor: v, semana: k };
  }
  return out;
}

export function construirContexto(app, ruta) {
  const { estado, cursos } = app;
  const alumno = estado.alumnos[estado.alumnoActivo];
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
    app, estado, ruta, curso, alumno, p, ahora, hoy, ayer: sumarDias(hoy, -1),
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
