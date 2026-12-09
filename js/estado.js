// Estado de la aplicación, guardado en el navegador (localStorage).
// Los cursos privados que cargue el docente se guardan solo en este dispositivo.
import { crearGrupoDemo, fechaDemo } from './demo.js';
import { COMENTARIOS_BASE } from './data/comentarios.js';
import { puntuacionesPara } from './data/hexad.js';

const CLAVE_ESTADO = 'violingo:estado:v1';
const CLAVE_CURSOS = 'violingo:cursos:v1';

function leer(clave) {
  try {
    const t = localStorage.getItem(clave);
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
}

function escribir(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function cursosGuardados() {
  return leer(CLAVE_CURSOS) || {};
}

export function guardarCurso(curso) {
  const cursos = cursosGuardados();
  cursos[curso.id] = curso;
  return escribir(CLAVE_CURSOS, cursos);
}

export function quitarCursoGuardado(id) {
  const cursos = cursosGuardados();
  delete cursos[id];
  return escribir(CLAVE_CURSOS, cursos);
}

export function borrarCursosGuardados() {
  try { localStorage.removeItem(CLAVE_CURSOS); } catch { /* sin almacenamiento */ }
}

export function validarCurso(curso) {
  const errores = [];
  if (!curso || curso.formato !== 'violingo-curso') errores.push('No es un archivo de curso de Violingo.');
  if (!curso?.id) errores.push('Falta el identificador del curso.');
  if (!curso?.calendario?.trimestres?.length) errores.push('Falta el calendario.');
  if (!curso?.rubrica?.bloques?.length) errores.push('Falta la rúbrica.');
  return errores;
}

// Avisos de coherencia que no impiden usar el curso.
export function revisarCurso(curso) {
  const avisos = [];
  const criterios = new Set((curso.rubrica?.bloques || []).flatMap((b) => b.criterios.map((c) => c.id)));
  const insignias = new Set((curso.insignias || []).map((i) => i.id));
  for (const m of curso.misiones || []) {
    if ((m.criterios || []).length > 3) avisos.push(`La misión «${m.titulo || m.id}» valora más de tres criterios.`);
    for (const c of m.criterios || []) if (!criterios.has(c)) avisos.push(`La misión «${m.titulo || m.id}» usa un criterio que no está en la rúbrica (${c}).`);
    for (const i of m.insignias || []) if (!insignias.has(i)) avisos.push(`La misión «${m.titulo || m.id}» enlaza una insignia que no existe (${i}).`);
  }
  for (const [nivel, ids] of Object.entries(curso.liga?.niveles || {})) {
    for (const i of ids) if (!insignias.has(i)) avisos.push(`El nivel ${nivel} de la Liga usa una insignia que no existe (${i}).`);
  }
  for (const m of curso.minimos || []) {
    for (const i of m.insignias || []) if (!insignias.has(i)) avisos.push(`El mínimo ${m.id} usa una insignia que no existe (${i}).`);
  }
  for (const b of curso.rubrica?.bloques || []) {
    for (const c of b.criterios) {
      const faltan = [4, 3, 2, 1].filter((n) => !(c.descriptores?.[n] || '').trim());
      if (faltan.length) avisos.push(`Al criterio ${c.codigo || c.id} le faltan descriptores (${faltan.join(', ')}).`);
    }
  }
  return avisos;
}

// Alumno dado de alta por el docente: empieza sin historial. El tipo de jugador se corrige en su ficha.
export function crearAlumno(curso, { codigo, edad = 14 }) {
  return {
    codigo, curso: curso.id, edad, demo: false,
    nivelLiga: curso.liga?.nivelInicial ?? 1,
    hexad: puntuacionesPara('triunfador', 'jugador'),
    ajustes: { modoEstudio: false, ocultos: [] },
    sesiones: [], activa: null, semanas: {}, pausas: [], insignias: [], compras: [],
    equipado: { funda: 'base', pegatinas: [], arco: null },
    comodines: { stock: 0, usados: [] }, retos: {}, secundarias: {}, propuestas: [], itinerario: {},
    vistas: { insignias: [] },
  };
}

export function estadoDocenteInicial() {
  return { alertas: {}, avisos: [], comentarios: [...COMENTARIOS_BASE] };
}

// Estado nuevo de demostración: un grupo ficticio por cada curso cargado.
export function crearEstadoDemo(cursos, { activo = null } = {}) {
  const lista = Array.isArray(cursos) ? cursos : [cursos];
  const alumnos = {};
  for (const curso of lista) for (const a of crearGrupoDemo(curso)) alumnos[a.codigo] = a;
  const privado = lista.find((c) => !c.publico);
  const preferido = activo && alumnos[activo] ? activo : Object.values(alumnos).find((a) => a.curso === (privado || lista[0]).id)?.codigo;
  const curso = lista.find((c) => c.id === alumnos[preferido].curso);
  return {
    version: 1,
    modo: 'demo',
    desfaseMs: fechaDemo(curso).getTime() - Date.now(),
    alumnos,
    alumnoActivo: preferido,
    docente: estadoDocenteInicial(),
  };
}

// Completa un estado guardado en versiones anteriores del prototipo (paso 3): datos del docente y grupo ficticio.
export function prepararEstado(estado, cursos) {
  estado.docente = { ...estadoDocenteInicial(), ...(estado.docente || {}) };
  if (estado.modo !== 'demo') return estado;
  for (const curso of Object.values(cursos)) {
    if (curso.sinDemo) continue; // cursos creados aquí: el alumnado se da de alta a mano
    const delCurso = Object.values(estado.alumnos).filter((a) => a.curso === curso.id);
    if (delCurso.length >= 2) continue;
    const existentes = new Set(Object.keys(estado.alumnos));
    for (const a of crearGrupoDemo(curso, { soloCompaneros: delCurso.length === 1, existentes })) {
      if (!estado.alumnos[a.codigo]) estado.alumnos[a.codigo] = a;
    }
  }
  return estado;
}

export function cargarEstado() {
  const e = leer(CLAVE_ESTADO);
  return e && e.version === 1 ? e : null;
}

export function guardarEstado(estado) {
  return escribir(CLAVE_ESTADO, estado);
}

export function borrarEstado() {
  try { localStorage.removeItem(CLAVE_ESTADO); } catch { /* sin almacenamiento */ }
}

export function ahoraDe(estado) {
  return new Date(Date.now() + (estado?.desfaseMs || 0));
}
