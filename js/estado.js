// Estado de la aplicación, guardado en el navegador (localStorage).
// Los cursos privados que cargue el docente se guardan solo en este dispositivo.
import { crearAlumnoDemo, fechaDemo } from './demo.js';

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

export function crearEstadoDemo(curso, { codigo = 'DEMO01' } = {}) {
  const alumno = crearAlumnoDemo(curso, { codigo });
  return {
    version: 1,
    modo: 'demo',
    perfil: 'alumno',
    desfaseMs: fechaDemo(curso).getTime() - Date.now(),
    alumnos: { [alumno.codigo]: alumno },
    alumnoActivo: alumno.codigo,
  };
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
