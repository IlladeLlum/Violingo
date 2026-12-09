// Prueba real con un alumno: preparación del dispositivo, resumen semanal del alumno, respuesta del docente
// y cuestionario de tipo de jugador. Sin cuentas ni servidor: los datos viajan como códigos o archivos.
import { esc, chip, cabecera } from '../ui/componentes.js';
import { semanaPorClave, semanasDeTrimestre, trimestreDe, semanaDelCurso } from '../engine/calendario.js';
import { sumarDias, fechaCorta } from '../engine/fechas.js';
import { codificar, datosResumen, datosRespuesta } from '../engine/intercambio.js';
import { contextoAlumno, misionDe, ESTADOS_MISION } from '../contexto.js';
import { TIPOS_HEXAD, ordenHexad } from '../data/hexad.js';
import { cabeceraDocente } from './docente/comun.js';

export const FUENTES_HEXAD = [
  'Tondello, G. F., Wehbe, R. R., Diamond, L., Busch, M., Marczewski, A. y Nacke, L. E. (2016). The gamification user types Hexad scale. En Proceedings of the 2016 Annual Symposium on Computer-Human Interaction in Play (pp. 229–243). ACM. https://doi.org/10.1145/2967934.2968082',
  'Tondello, G. F., Mora, A., Marczewski, A. y Nacke, L. E. (2019). Empirical validation of the gamification user types Hexad scale in English and Spanish. International Journal of Human-Computer Studies, 127, 95–111. https://doi.org/10.1016/j.ijhcs.2018.10.002',
];

// Letra de cada tipo en la escala Hexad (P, S, F, A, D, R) y su clave en Violingo.
export const LETRAS_HEXAD = { P: 'filantropo', S: 'socializador', F: 'espiritu', A: 'triunfador', D: 'disruptor', R: 'jugador' };

const CHECKS = [
  ['centro', 'El centro ha dado permiso para la prueba.'],
  ['consentimiento', 'La familia está informada y hay consentimiento: lo da el propio alumno si tiene 14 años o más, y la familia si es menor (artículo 7 de la LOPDGDD).'],
  ['grabaciones', 'Las grabaciones se entregan por el Classroom o el Drive del centro, no por Violingo.'],
  ['codigo', 'El alumno se identifica con un código, nunca con su nombre.'],
];

export function borradorPrueba(app) {
  const cursos = Object.values(app.cursos);
  const b = app.ui.prueba || {};
  const curso = app.cursos[b.curso] || cursos.find((c) => !c.publico) || cursos[0];
  const id = curso.identificacion || {};
  return {
    dispositivo: b.dispositivo || 'alumno', curso,
    codigo: b.codigo ?? (curso.alumnoDemo?.codigo || `${id.curso || ''}${id.ensenanza || ''}01`),
    edad: b.edad ?? 14, codigos: b.codigos ?? (curso.alumnoDemo?.codigo || ''), checks: b.checks || {},
  };
}

export function erroresPrueba(b) {
  const e = [];
  const valido = (c) => /^[A-Z0-9]{2,12}$/.test(c);
  if (b.dispositivo === 'alumno') {
    if (!valido(String(b.codigo).toUpperCase())) e.push('El código tiene de 2 a 12 letras o números, sin espacios.');
    if (!(Number(b.edad) >= 6 && Number(b.edad) <= 25)) e.push('La edad va de 6 a 25 años.');
  } else {
    const cs = String(b.codigos).toUpperCase().split(/[\s,;]+/).filter(Boolean);
    if (!cs.length || !cs.every(valido)) e.push('Escribe los códigos del alumnado separados por comas: de 2 a 12 letras o números cada uno.');
  }
  if (!CHECKS.every(([k]) => b.checks[k])) e.push('Marca las cuatro comprobaciones.');
  return e;
}

export function vistaPrueba(ctx) {
  const { app } = ctx;
  if (app.estado.modo === 'real') {
    return `${cabecera({ titulo: 'Prueba real' })}
      <section class="tarjeta"><b>La prueba real ya está en marcha en este dispositivo.</b>
      <p class="pequeno">Dispositivo ${app.estado.dispositivo === 'docente' ? 'del docente' : 'del alumno'} · desde el ${fechaCorta(app.estado.prueba?.inicio || ctx.hoy)}.</p>
      <a class="boton boton--bloque" href="${app.estado.dispositivo === 'docente' ? '#/docente/grupo' : '#/alumno/inicio'}">Volver</a></section>
      <section class="tarjeta pila"><span class="etiqueta">Terminar la prueba</span>
        <p class="pequeno">Al salir se borra lo registrado en este dispositivo y vuelve la demostración. Antes, descarga una copia de seguridad.</p>
        <div class="botones botones--apilar"><button type="button" class="boton boton--secundario" data-accion="exportar-copia">Descargar una copia de seguridad</button>
          <button type="button" class="boton boton--secundario" data-accion="prueba-salir">Salir de la prueba real</button></div></section>`;
  }
  const b = borradorPrueba(app);
  const cursos = Object.values(app.cursos);
  const errores = erroresPrueba(b);
  const radio = (valor, texto, ayuda) => `<label class="opcion opcion--bloque"><input type="radio" name="prueba-dispositivo" value="${valor}" data-cambio="prueba-campo" data-campo="dispositivo" ${b.dispositivo === valor ? 'checked' : ''}><span><b>${texto}</b><br><span class="pequeno tenue">${ayuda}</span></span></label>`;
  return `${cabecera({ titulo: 'Preparar la prueba real', sub: 'Sin cuentas ni servidor' })}
    <section class="tarjeta"><p class="pequeno">Cada dispositivo guarda sus propios datos. Cada semana, el alumno envía a su docente un resumen con su código, por Classroom o por el correo del centro. El docente lo carga en su vista y le devuelve la valoración y la misión siguiente del mismo modo.</p></section>
    <section class="tarjeta pila"><span class="etiqueta">1. ¿Qué dispositivo es este?</span>
      ${radio('alumno', 'El del alumno', 'Lo comparte con su familia: estudiar, misión, grabación, resumen semanal y modo pausa.')}
      ${radio('docente', 'El del docente', 'Grupo, valoraciones, misiones, programación y datos.')}</section>
    <section class="tarjeta pila"><span class="etiqueta">2. Curso</span>
      <div class="campo"><label for="prueba-curso">Curso de la prueba</label><select id="prueba-curso" data-cambio="prueba-campo" data-campo="curso">${cursos.map((c) => `<option value="${esc(c.id)}" ${c.id === b.curso.id ? 'selected' : ''}>${esc(c.nombre)}${c.publico ? ' (ficticio, para practicar)' : ''}</option>`).join('')}</select></div>
      <div class="campo"><label for="archivo-curso-prueba">O carga el archivo de tu curso</label><input id="archivo-curso-prueba" type="file" accept="application/json,.json" data-cambio="archivo-curso"></div>
      <p class="pequeno tenue">Los dos dispositivos tienen que usar el mismo archivo de curso.</p></section>
    <section class="tarjeta pila"><span class="etiqueta">3. ${b.dispositivo === 'alumno' ? 'Alumno' : 'Alumnado'}</span>
      ${b.dispositivo === 'alumno'
        ? `<div class="rejilla-2"><div class="campo"><label for="prueba-codigo">Código del alumno</label><input id="prueba-codigo" type="text" maxlength="12" autocomplete="off" value="${esc(b.codigo)}" data-cambio="prueba-campo" data-campo="codigo" data-repintar></div>
           <div class="campo"><label for="prueba-edad">Edad</label><input id="prueba-edad" type="number" min="6" max="25" value="${esc(b.edad)}" data-cambio="prueba-campo" data-campo="edad" data-repintar></div></div>`
        : `<div class="campo"><label for="prueba-codigos">Códigos del alumnado, separados por comas</label><input id="prueba-codigos" type="text" autocomplete="off" value="${esc(b.codigos)}" data-cambio="prueba-campo" data-campo="codigos" data-repintar></div>
           <p class="pequeno tenue">Si un resumen trae un código nuevo, se da de alta al cargarlo.</p>`}</section>
    <section class="tarjeta pila"><span class="etiqueta">4. Antes de empezar</span>
      ${CHECKS.map(([k, t]) => `<label class="check"><input type="checkbox" data-cambio="prueba-campo" data-campo="checks" data-valor="${k}" ${b.checks[k] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}
      <p class="pequeno tenue">Es una lista para no olvidar nada, no un asesoramiento legal: sigue las indicaciones de tu centro.</p></section>
    <section class="tarjeta tarjeta--aviso pequeno">Al empezar se borran los datos de demostración de este navegador. Los cursos cargados se mantienen.</section>
    ${errores.length ? `<ul class="pequeno aviso-texto">${errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <button type="button" class="boton boton--bloque" data-accion="prueba-empezar" ${errores.length ? 'disabled' : ''}>Empezar la prueba real</button>
    <a class="boton boton--secundario boton--bloque" href="#/alumno/ajustes">Volver a la demostración</a>`;
}

// ---------- Resumen del alumno y respuesta del docente ----------

function salidaCodigo({ tipo, codigo, semana, titulo }) {
  return `<section class="tarjeta pila">
    <span class="etiqueta">${esc(titulo)}</span>
    <textarea class="codigo codigo--salida" readonly rows="5" aria-label="${esc(titulo)}" data-codigo-salida data-tipo="${tipo}" data-alumno="${esc(codigo)}" data-semana="${esc(semana || '')}">Preparando el código…</textarea>
    <div class="botones botones--apilar"><button type="button" class="boton" data-accion="codigo-copiar" disabled>Copiar el código</button>
      <button type="button" class="boton boton--secundario" data-accion="codigo-descargar" data-nombre="violingo-${esc(codigo)}-${tipo}-${esc(semana || 'sin-semana')}.txt" disabled>Descargar el archivo</button></div>
  </section>`;
}

function cargarCodigo({ id, accion, archivo, texto }) {
  return `<section class="tarjeta pila">
    <span class="etiqueta">${esc(texto)}</span>
    <div class="campo"><label for="${id}">Pega aquí el código</label><textarea id="${id}" class="codigo" rows="4" placeholder="VLR1-…"></textarea></div>
    <button type="button" class="boton" data-accion="${accion}" data-campo="${id}">Cargar</button>
    <div class="campo"><label for="${id}-archivo">O elige el archivo</label><input id="${id}-archivo" type="file" accept=".txt,text/plain" ${archivo}></div>
  </section>`;
}

export function vistaEnviar(ctx) {
  const a = ctx.alumno;
  const semana = semanaPorClave(ctx.curso, ctx.ruta.parametro) || ctx.semana;
  const r = semana ? a.semanas?.[semana.clave] || {} : {};
  const g = r.grabacion || {};
  const anterior = semana && semanaDelCurso(ctx.curso, sumarDias(semana.inicio, -1));
  const item = (ok, texto) => `<li class="${ok ? '' : 'tenue'}">${ok ? '✓' : '·'} ${esc(texto)}</li>`;
  const real = ctx.estado.modo === 'real';
  return `${cabecera({ titulo: 'Resumen para tu docente', sub: real ? 'Prueba real · tus datos están solo en este dispositivo' : 'Demostración: así se envía en la prueba real' })}
    <section class="tarjeta"><div class="fila"><span><span class="etiqueta">Tu código</span><b class="codigo-alumno">${esc(a.codigo)}</b></span><span class="pequeno tenue">Sin cuenta<br>ni contraseña</span></div></section>
    <section class="tarjeta pila">
      <div class="fila"><b>${semana ? `Semana ${semana.numero}` : 'Sin semana'}</b>${chip(r.enviada ? 'Listo para enviar' : 'La misión aún no está enviada', r.enviada ? 'teal' : 'ambar')}</div>
      <ul class="lista-limpia pequeno">
        ${item(true, 'Días, minutos y lo que has trabajado en el trimestre')}
        ${item(!!r.enviada, 'Misión, reflexión y autoevaluación')}
        ${item(!!(g.classroom || g.entregada), 'Grabación: entregada en Classroom')}
        ${item(true, 'Retos, propuestas y misiones secundarias')}
      </ul>
      ${anterior ? `<a class="pequeno" href="#/alumno/enviar/${anterior.clave}">Enviar la semana ${anterior.numero}</a>` : ''}
    </section>
    ${salidaCodigo({ tipo: 'resumen', codigo: a.codigo, semana: semana?.clave, titulo: 'Código del resumen' })}
    <p class="pequeno tenue">Envíalo por Classroom o por el correo del centro. Tu docente lo carga en su vista y te devuelve la valoración y la misión siguiente del mismo modo. Las grabaciones no pasan por Violingo: van por el Classroom o el Drive del centro.</p>
    ${cargarCodigo({ id: 'codigo-respuesta', accion: 'respuesta-cargar', archivo: 'data-cambio="respuesta-archivo"', texto: 'Respuesta de tu docente' })}`;
}

export function vistaRespuesta(ctx) {
  const codigo = ctx.ruta.parametro;
  const a = ctx.estado.alumnos[codigo];
  const curso = a && ctx.cursos[a.curso];
  if (!curso) return `${cabeceraDocente({ titulo: 'Respuesta para el alumno', volver: { href: '#/docente/datos', texto: 'Datos' } })}<p>No se encuentra a ${esc(codigo)}.</p>`;
  const c = contextoAlumno(ctx.app, a, ctx.ruta);
  const semanas = semanasDeTrimestre(c.trimestre);
  const validadas = semanas.filter((s) => a.semanas?.[s.clave]?.validada);
  const pactadas = semanas.filter((s) => a.semanas?.[s.clave]?.misionPropia && !a.semanas[s.clave].validada);
  const ultima = validadas[validadas.length - 1];
  return `${cabeceraDocente({ titulo: `Respuesta para ${a.codigo}`, sub: `${esc(curso.nombre)} · ${esc(c.trimestre.nombre)}`, volver: { href: `#/docente/alumno/${esc(a.codigo)}`, texto: 'Ficha del alumno' } })}
    <section class="tarjeta pila"><span class="etiqueta etiqueta--teal">Qué lleva</span>
      <ul class="lista-limpia pequeno">
        <li>✓ Valoraciones de ${validadas.length} ${validadas.length === 1 ? 'semana' : 'semanas'}${ultima ? `: la última, la ${ultima.numero} (${esc(ESTADOS_MISION[a.semanas[ultima.clave].estado] || '')})` : ''}</li>
        <li>${pactadas.length ? '✓' : '·'} Misiones pactadas: ${pactadas.length ? pactadas.map((s) => `semana ${s.numero} · «${esc(misionDe(curso, s, a.semanas[s.clave])?.titulo || '')}»`).join('; ') : 'ninguna'}</li>
        <li>✓ Insignias concedidas, mínimos exentos, nivel de la Liga y ajustes de tiempo</li>
        <li>✓ Parámetros del curso, para que el alumno use las mismas reglas</li>
      </ul></section>
    ${salidaCodigo({ tipo: 'respuesta', codigo: a.codigo, semana: (ultima || c.semana)?.clave, titulo: 'Código de la respuesta' })}
    <p class="pequeno tenue">Pégalo en un comentario privado de Classroom o en un correo del centro. El alumno lo carga en «Resumen para tu docente».</p>`;
}

// Prepara el código en la página: la compresión es asíncrona.
export async function montarCodigo(ctx, raiz) {
  const area = raiz.querySelector('[data-codigo-salida]');
  if (!area) return;
  const app = ctx.app;
  const a = app.estado.alumnos[area.dataset.alumno];
  const curso = a && app.cursos[a.curso];
  if (!curso) return;
  const hoy = ctx.hoy;
  const trimestre = trimestreDe(curso, hoy);
  const semana = semanaPorClave(curso, area.dataset.semana) || semanaDelCurso(curso, hoy);
  try {
    const tipo = area.dataset.tipo;
    const datos = tipo === 'resumen' ? datosResumen({ alumno: a, curso, trimestre, hoy }) : datosRespuesta({ alumno: a, curso, trimestre });
    area.value = await codificar({ tipo, codigo: a.codigo, semana, datos });
    raiz.querySelectorAll('[data-accion="codigo-copiar"], [data-accion="codigo-descargar"]').forEach((b) => { b.disabled = false; });
  } catch (e) {
    area.value = `No se ha podido preparar el código: ${e.message}`;
  }
}

// ---------- Cuestionario de tipo de jugador ----------

function itemsHexad(curso) {
  const items = (curso.cuestionarioHexad?.items || []).filter((i) => (i.texto || '').trim());
  return items.length === 24 ? items : null;
}

// Orden aleatorio pero estable para cada alumno (la escala pide presentar los ítems sin agrupar por tipo).
function barajar(items, semilla) {
  let s = [...semilla].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) % 2147483647, 7);
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function vistaHexad(ctx) {
  const items = itemsHexad(ctx.curso);
  const a = ctx.alumno;
  const fuentes = `<details class="desplegable"><summary>Fuentes</summary><ul class="pequeno">${FUENTES_HEXAD.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></details>`;
  const volver = { href: '#/alumno/ajustes', texto: 'Ajustes' };
  if (!items) {
    return `${cabecera({ titulo: 'Tu tipo de jugador', volver })}
      <section class="tarjeta pila"><p>El tipo de jugador sale de la escala Hexad: 24 frases que se puntúan del 1 al 7.</p>
        <p class="pequeno">Es un cuestionario publicado, así que Violingo no lo incluye. Tu docente te lo pasará y anotará el resultado en tu ficha. También puede copiar las frases en el archivo del curso y entonces lo responderás aquí.</p>
        ${fuentes}</section>`;
  }
  if (a.hexadOrigen === 'cuestionario' && ctx.ruta.parametro !== 'repetir') {
    const orden = ordenHexad(a.hexad);
    return `${cabecera({ titulo: 'Tu tipo de jugador', volver })}
      <section class="tarjeta pila"><p>Según tu cuestionario${a.hexadFecha ? ` del ${fechaCorta(a.hexadFecha)}` : ''}, eres sobre todo <b>${esc(orden[0].nombre.toLowerCase())}</b> y después <b>${esc(orden[1].nombre.toLowerCase())}</b>.</p>
        <p class="pequeno tenue">Tu inicio se ordena según estos dos tipos. Todos los elementos del juego siguen disponibles.</p>
        <a class="boton boton--secundario" href="#/alumno/hexad/repetir">Volver a responderlo</a></section>`;
  }
  const respuestas = a.hexadRespuestas || {};
  const escala = ctx.curso.cuestionarioHexad?.escala || {};
  const min = escala.min || 1;
  const max = escala.max || 7;
  const etiquetas = escala.etiquetas || { [min]: 'Totalmente en desacuerdo', [max]: 'Totalmente de acuerdo' };
  const hechas = items.filter((i) => respuestas[i.id]).length;
  return `${cabecera({ titulo: 'Tu tipo de jugador', sub: 'Cuestionario Hexad', volver })}
    <section class="tarjeta"><p class="pequeno">Puntúa cada frase del ${min} al ${max}: ${min} es «${esc(etiquetas[min] || '')}» y ${max}, «${esc(etiquetas[max] || '')}». No hay respuestas buenas ni malas. Lo que marcas se guarda solo, aunque lo dejes a medias.</p>
      <p class="pequeno"><b data-hexad-cuenta>${hechas} de ${items.length}</b></p></section>
    ${barajar(items, a.codigo).map((it, n) => `<fieldset class="tarjeta hexad-item"><legend class="pequeno"><b>${n + 1}.</b> ${esc(it.texto)}</legend>
      <div class="escala-hexad">${Array.from({ length: max - min + 1 }, (_, k) => min + k).map((v) => `<label><input type="radio" name="hx-${esc(it.id)}" value="${v}" data-cambio="hexad-respuesta" data-item="${esc(it.id)}" ${respuestas[it.id] === v ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
      <div class="escala-hexad__extremos pequeno tenue" aria-hidden="true"><span>${esc(etiquetas[min] || '')}</span><span>${esc(etiquetas[max] || '')}</span></div></fieldset>`).join('')}
    <button type="button" class="boton boton--bloque" data-accion="hexad-guardar" data-hexad-total="${items.length}" ${hechas === items.length ? '' : 'disabled'}>Ver mi tipo de jugador</button>
    <section class="tarjeta">${ctx.curso.cuestionarioHexad?.fuente ? `<p class="pequeno tenue">${esc(ctx.curso.cuestionarioHexad.fuente)}</p>` : ''}${fuentes}</section>`;
}

export function resultadoHexad(curso, respuestas) {
  const suma = {};
  const n = {};
  for (const it of itemsHexad(curso) || []) {
    const tipo = LETRAS_HEXAD[it.id[0]] || it.tipo;
    if (!tipo || !respuestas[it.id]) continue;
    suma[tipo] = (suma[tipo] || 0) + respuestas[it.id];
    n[tipo] = (n[tipo] || 0) + 1;
  }
  return Object.fromEntries(TIPOS_HEXAD.map((t) => [t.id, n[t.id] ? Math.round((suma[t.id] / n[t.id]) * 100) / 100 : 0]));
}
