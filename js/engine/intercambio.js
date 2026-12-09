// Prueba real sin servidor: el alumno envía cada semana un resumen (código VLG1) y el docente le devuelve
// una respuesta (código VLR1) con la valoración y la misión siguiente. Los códigos se copian por Classroom
// o por el correo del centro, o se descargan como archivo. Llevan solo el código del alumno, nunca su nombre.
import { semanasDeTrimestre } from './calendario.js';

const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // base32 de Crockford: sin I, L, O ni U
const PREFIJOS = { resumen: 'VLG1', respuesta: 'VLR1' };

// ---------- Compresión, base32 y suma de control ----------

async function transformar(bytes, stream) {
  const salida = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(salida).arrayBuffer());
}

async function comprimir(texto) {
  const bytes = new TextEncoder().encode(texto);
  if (typeof CompressionStream === 'undefined') return Uint8Array.of(0, ...bytes);
  return Uint8Array.of(1, ...(await transformar(bytes, new CompressionStream('deflate-raw'))));
}

async function descomprimir(bytes) {
  if (bytes[0] === 0) return new TextDecoder().decode(bytes.slice(1));
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no puede leer códigos comprimidos.');
  return new TextDecoder().decode(await transformar(bytes.slice(1), new DecompressionStream('deflate-raw')));
}

function base32(bytes) {
  let bits = 0;
  let valor = 0;
  let out = '';
  for (const b of bytes) {
    valor = (valor << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALFABETO[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALFABETO[(valor << (5 - bits)) & 31];
  return out;
}

function deBase32(texto) {
  const limpio = texto.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
  let bits = 0;
  let valor = 0;
  const out = [];
  for (const ch of limpio) {
    const v = ALFABETO.indexOf(ch);
    if (v < 0) throw new Error(`El código tiene un carácter que no es válido («${ch}»).`);
    valor = ((valor << 5) | v) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLA_CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function suma(bytes) {
  const c = crc32(bytes) & 0xfffff; // 20 bits → 4 caracteres
  return [15, 10, 5, 0].map((d) => ALFABETO[(c >>> d) & 31]).join('');
}

// ---------- Códigos ----------

export async function codificar({ tipo, codigo, semana, datos }) {
  const prefijo = PREFIJOS[tipo];
  if (!prefijo) throw new Error('Tipo de código desconocido.');
  const bytes = await comprimir(JSON.stringify({ v: 1, t: tipo, c: codigo, s: semana?.clave || null, d: datos }));
  const cuerpo = base32(bytes).match(/.{1,4}/g).join('-');
  const etiqueta = semana ? `S${String(semana.numero).padStart(2, '0')}` : 'S00';
  return `${prefijo}-${codigo}-${etiqueta}-${cuerpo}-${suma(bytes)}`;
}

export async function decodificar(texto) {
  const limpio = String(texto || '').replace(/\s+/g, '').toUpperCase();
  const inicio = limpio.search(/VL[GR]1-/);
  if (inicio < 0) throw new Error('No es un código de Violingo: tiene que empezar por VLG1 o VLR1.');
  const partes = limpio.slice(inicio).split('-').filter(Boolean);
  const tipo = partes[0] === 'VLG1' ? 'resumen' : 'respuesta';
  const s = partes.findIndex((p, i) => i > 1 && /^S\d{2}$/.test(p));
  if (s < 0 || partes.length < s + 3) throw new Error('El código está incompleto: cópialo entero, desde VLG1 o VLR1 hasta el final.');
  const control = partes[partes.length - 1];
  const bytes = deBase32(partes.slice(s + 1, -1).join(''));
  if (suma(bytes) !== control) throw new Error('El código no está completo o tiene algún carácter cambiado. Vuelve a copiarlo entero.');
  const datos = JSON.parse(await descomprimir(bytes));
  if (datos.v !== 1 || datos.t !== tipo) throw new Error('El código es de una versión que esta aplicación no conoce.');
  return { tipo, codigo: datos.c, semana: datos.s, datos: datos.d };
}

// ---------- Qué lleva cada código ----------

const DEL_ALUMNO = ['enviada', 'enviadaEn', 'reflexion', 'autoevaluacion', 'grabacion', 'retos', 'mision', 'confirmadoFamilia'];
const DEL_DOCENTE = ['validada', 'validadaEn', 'valoracion', 'estado', 'comentario', 'insigniasConcedidas', 'misionPropia', 'pactadaEn'];

function elegir(obj, claves) {
  const out = {};
  for (const k of claves) if (obj?.[k] !== undefined) out[k] = k === 'grabacion' ? { classroom: obj[k].classroom, entregada: obj[k].entregada, fecha: obj[k].fecha } : obj[k];
  return out;
}

function sesionCompacta(s) {
  return [s.id, s.dia, s.inicio, s.minutos, s.trabajo || [], s.manual ? s.registradoEn : 0];
}

function sesionCompleta([id, dia, inicio, minutos, trabajo, registrada]) {
  const fin = new Date(new Date(inicio).getTime() + minutos * 60000).toISOString();
  return { id, dia, inicio, fin, minutos, trabajo, manual: !!registrada, registradoEn: registrada || fin };
}

// Resumen del alumno: todo su trabajo del trimestre en curso hasta hoy.
export function datosResumen({ alumno, curso, trimestre, hoy }) {
  const desde = trimestre.inicio;
  const semanas = {};
  for (const s of semanasDeTrimestre(trimestre).filter((x) => x.inicio <= hoy)) {
    const r = elegir(alumno.semanas?.[s.clave], DEL_ALUMNO);
    if (Object.keys(r).length) semanas[s.clave] = r;
  }
  return {
    curso: curso.id, desde, hasta: hoy, edad: alumno.edad, alta: alumno.alta,
    sesiones: (alumno.sesiones || []).filter((s) => s.dia >= desde && s.dia <= hoy).map(sesionCompacta),
    semanas,
    propuestas: alumno.propuestas || [],
    pausas: (alumno.pausas || []).filter((p) => p.por !== 'docente'),
    retos: alumno.retos || {},
    secundarias: alumno.secundarias || {},
    comodines: alumno.comodines || { stock: 0, usados: [] },
    hexad: alumno.hexadOrigen === 'cuestionario' ? alumno.hexad : undefined,
  };
}

// Respuesta del docente: valoraciones, misiones pactadas, insignias y ajustes del trimestre en curso.
export function datosRespuesta({ alumno, curso, trimestre }) {
  const semanas = {};
  for (const s of semanasDeTrimestre(trimestre)) {
    const r = elegir(alumno.semanas?.[s.clave], DEL_DOCENTE);
    if (Object.keys(r).length) semanas[s.clave] = r;
  }
  return {
    curso: curso.id, semanas,
    insignias: alumno.insignias || [],
    exenciones: alumno.exenciones || [], notasExencion: alumno.notasExencion || {},
    nivelLiga: alumno.nivelLiga, tiempo: alumno.tiempo || null, edad: alumno.edad,
    pausas: (alumno.pausas || []).filter((p) => p.por === 'docente'),
    propuestas: (alumno.propuestas || []).filter((p) => p.estado && p.estado !== 'pendiente').map((p) => ({ id: p.id, texto: p.texto, estado: p.estado })),
    hexad: alumno.hexadOrigen === 'docente' ? alumno.hexad : undefined,
    parametros: curso.parametros || null, tiempoCurso: curso.tiempo || null,
  };
}

// En el dispositivo del docente: el alumno es la fuente de su propio trabajo.
export function aplicarResumen(alumno, d) {
  if (alumno.ultimoResumen && d.hasta < alumno.ultimoResumen) {
    return { aplicado: false, motivo: 'Este resumen es anterior al último que cargaste.' };
  }
  alumno.sesiones = [...(alumno.sesiones || []).filter((s) => s.dia < d.desde || s.dia > d.hasta), ...d.sesiones.map(sesionCompleta)];
  alumno.semanas = alumno.semanas || {};
  for (const [clave, r] of Object.entries(d.semanas || {})) alumno.semanas[clave] = { ...(alumno.semanas[clave] || {}), ...r };
  const conocidas = new Map((alumno.propuestas || []).map((p) => [p.id, p]));
  alumno.propuestas = [...(alumno.propuestas || []), ...(d.propuestas || []).filter((p) => !conocidas.has(p.id)).map((p) => ({ ...p, estado: 'pendiente' }))];
  const pausasPrevias = new Set((alumno.pausas || []).map((p) => p.id));
  const nuevasPausas = (d.pausas || []).filter((p) => !pausasPrevias.has(p.id));
  alumno.pausas = [...(alumno.pausas || []).filter((p) => p.por === 'docente'), ...(d.pausas || [])];
  alumno.retos = { ...(alumno.retos || {}), ...(d.retos || {}) };
  alumno.secundarias = { ...(alumno.secundarias || {}), ...(d.secundarias || {}) };
  alumno.comodines = d.comodines || alumno.comodines;
  if (d.hexad && alumno.hexadOrigen !== 'docente') {
    alumno.hexad = d.hexad;
    alumno.hexadOrigen = 'cuestionario';
  }
  if (d.edad && !alumno.edad) alumno.edad = d.edad;
  if (d.alta) alumno.alta = d.alta; // el alta del alumno: su registro empieza ese día
  alumno.ultimoResumen = d.hasta;
  return { aplicado: true, nuevasPausas, semanas: Object.keys(d.semanas || {}) };
}

// En el dispositivo del alumno: el docente es la fuente de sus valoraciones y ajustes.
export function aplicarRespuesta(alumno, curso, d) {
  alumno.semanas = alumno.semanas || {};
  const nuevas = [];
  for (const [clave, r] of Object.entries(d.semanas || {})) {
    const antes = alumno.semanas[clave] || {};
    if (r.validada && !antes.validada) nuevas.push(clave);
    const limpio = Object.fromEntries(Object.entries(antes).filter(([k]) => !DEL_DOCENTE.includes(k)));
    alumno.semanas[clave] = { ...limpio, ...r };
  }
  alumno.insignias = d.insignias || [];
  alumno.exenciones = d.exenciones || [];
  alumno.notasExencion = d.notasExencion || {};
  if (d.nivelLiga) alumno.nivelLiga = d.nivelLiga;
  if (d.tiempo) alumno.tiempo = d.tiempo;
  else delete alumno.tiempo;
  if (d.edad) alumno.edad = d.edad;
  alumno.pausas = [...(alumno.pausas || []).filter((p) => p.por !== 'docente'), ...(d.pausas || [])];
  const estados = new Map((d.propuestas || []).map((p) => [p.id, p.estado]));
  alumno.propuestas = (alumno.propuestas || []).map((p) => (estados.has(p.id) ? { ...p, estado: estados.get(p.id) } : p));
  if (d.hexad) {
    alumno.hexad = d.hexad;
    alumno.hexadOrigen = 'docente';
  }
  let cursoCambiado = false;
  if (curso && (JSON.stringify(curso.parametros || null) !== JSON.stringify(d.parametros) || JSON.stringify(curso.tiempo || null) !== JSON.stringify(d.tiempoCurso))) {
    if (d.parametros) curso.parametros = d.parametros;
    else delete curso.parametros;
    if (d.tiempoCurso) curso.tiempo = d.tiempoCurso;
    else delete curso.tiempo;
    cursoCambiado = true;
  }
  return { semanasValidadas: nuevas, cursoCambiado };
}
