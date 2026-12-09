// Violingo · aplicación. © 2026 Albert Grimalt Oliver. Todos los derechos reservados.
import {
  cargarEstado, guardarEstado, crearEstadoDemo, prepararEstado, cursosGuardados, guardarCurso, validarCurso, borrarEstado, borrarCursosGuardados, ahoraDe,
} from './estado.js';
import { construirContexto, contextoDocente } from './contexto.js';
import { codigoPrincipal } from './demo.js';
import {
  iniciarSesion, pausarSesion, reanudarSesion, terminarSesion, cerrarSiCambioDeDia, sesionManual, msActivos,
} from './engine/estudio.js';
import { calcularRacha } from './engine/racha.js';
import { diasDeEstudio } from './engine/estudio.js';
import { diaISO } from './engine/fechas.js';
import { defsIconos, iconoInsignia, emblemaRango } from './ui/iconos.js';
import { esc, navAlumno, relojTexto } from './ui/componentes.js';
import { TIPOS_HEXAD, ordenHexad, puntuacionesPara } from './data/hexad.js';
import { vistaInicio } from './views/alumno/inicio.js';
import { vistaMision, vistaGrabar } from './views/alumno/mision.js';
import { vistaEstudiar } from './views/alumno/estudiar.js';
import { vistaProgreso, vistaLiga } from './views/alumno/progreso.js';
import { vistaTaller, vistaTemporada, vistaItinerario, vistaAjustes, objetosDisponibles } from './views/alumno/extras.js';
import { cabeceraFamilia, vistaResumenFamilia, montarResumenFamilia, vistaPausa, vistaConfirmar } from './views/familia/familia.js';
import { navDocente } from './views/docente/comun.js';
import { vistaProgramacion, montarProgramacion } from './views/docente/programacion.js';
import { vistaGrupo, vistaAlertas, vistaDatos } from './views/docente/grupo.js';
import { vistaValorar, montarValorar } from './views/docente/valorar.js';
import { vistaMisiones } from './views/docente/misiones.js';
import { vistaFichaAlumno } from './views/docente/ficha.js';
import { vistaTemporadasDocente } from './views/docente/temporadas.js';
import { vistaCursos } from './views/docente/cursos.js';
import { vistaParametros } from './views/docente/parametros.js';
import { montarSimulador } from './views/docente/simulador.js';
import { accionesDocente } from './acciones/docente.js';
import { accionesFamilia } from './acciones/familia.js';
import { accionesCursos } from './acciones/cursos.js';
import { accionesPrueba } from './acciones/prueba.js';
import { vistaPrueba, vistaEnviar, vistaRespuesta, vistaHexad, montarCodigo } from './views/prueba.js';
import { empezarGrabacion, pararGrabacion, guardarGrabacion, leerGrabacion } from './grabadora.js';

const VISTAS = {
  alumno: {
    inicio: { render: vistaInicio, nav: 'inicio', titulo: 'Inicio' },
    mision: { render: vistaMision, nav: 'mision', titulo: 'Misión' },
    grabar: { render: vistaGrabar, nav: 'mision', montar: montarGrabar, titulo: 'Grabar' },
    estudiar: { render: vistaEstudiar, nav: 'estudiar', titulo: 'Estudiar' },
    progreso: { render: vistaProgreso, nav: 'progreso', titulo: 'Progreso' },
    liga: { render: vistaLiga, nav: 'progreso', titulo: 'Liga Histórica' },
    taller: { render: vistaTaller, nav: 'taller', titulo: 'Taller' },
    temporada: { render: vistaTemporada, nav: 'inicio', titulo: 'Temporada' },
    itinerario: { render: vistaItinerario, nav: 'inicio', titulo: 'Itinerario' },
    ajustes: { render: vistaAjustes, nav: 'inicio', titulo: 'Ajustes' },
    enviar: { render: vistaEnviar, montar: montarCodigo, nav: 'mision', titulo: 'Resumen para tu docente' },
    hexad: { render: vistaHexad, nav: 'inicio', titulo: 'Tu tipo de jugador' },
  },
  familia: {
    resumen: { render: vistaResumenFamilia, montar: montarResumenFamilia, titulo: 'Resumen para la familia' },
    pausa: { render: vistaPausa, titulo: 'Modo pausa' },
    confirmar: { render: vistaConfirmar, titulo: 'Confirmar el registro' },
  },
  docente: {
    grupo: { render: vistaGrupo, titulo: 'Grupo' },
    alertas: { render: vistaAlertas, titulo: 'Alertas' },
    misiones: { render: vistaMisiones, titulo: 'Pactar la misión' },
    valorar: { render: vistaValorar, montar: montarValorar, titulo: 'Validar y valorar' },
    temporadas: { render: vistaTemporadasDocente, titulo: 'Temporadas y retos' },
    programacion: { render: vistaProgramacion, montar: montarProgramacion, titulo: 'Programación' },
    cursos: { render: vistaCursos, titulo: 'Cursos' },
    parametros: { render: vistaParametros, montar: montarSimulador, titulo: 'Parámetros' },
    datos: { render: vistaDatos, titulo: 'Datos' },
    alumno: { render: vistaFichaAlumno, titulo: 'Ficha del alumno', nav: 'grupo' },
    respuesta: { render: vistaRespuesta, montar: montarCodigo, titulo: 'Respuesta para el alumno', nav: 'datos' },
  },
  prueba: {
    inicio: { render: vistaPrueba, titulo: 'Prueba real' },
  },
};

const app = {
  estado: null,
  cursos: {},
  ui: { trabajo: ['mision'], manual: { trabajo: ['mision'] }, borradores: {}, valorar: {}, pausa: {}, param: {} },
  avisados: new Set(),
  cola: [],
};
window.violingo = app; // útil para depurar en la consola

// ---------- Utilidades ----------

function alumno() {
  return app.estado.alumnos[app.estado.alumnoActivo];
}

function guardar() {
  guardarEstado(app.estado);
}

// Prueba real: cada dispositivo es del alumno (con su familia) o del docente.
function esDispositivoDocente() {
  return app.estado?.modo === 'real' && app.estado.dispositivo === 'docente';
}

function redireccion(r) {
  if (app.estado.modo !== 'real') return null;
  if (app.estado.dispositivo === 'docente' && (r.perfil === 'alumno' || r.perfil === 'familia')) return '#/docente/grupo';
  if (app.estado.dispositivo !== 'docente' && r.perfil === 'docente') return '#/alumno/inicio';
  return null;
}

function ruta() {
  const partes = (location.hash || '#/alumno/inicio').replace(/^#\/?/, '').split('/').map((x) => {
    try { return decodeURIComponent(x); } catch { return x; }
  });
  const perfil = VISTAS[partes[0]] ? partes[0] : 'alumno';
  const vistas = VISTAS[perfil];
  const pantalla = vistas[partes[1]] ? partes[1] : Object.keys(vistas)[0];
  return { perfil, pantalla, parametro: partes[2] || '', extra: partes.slice(3) };
}

function idNuevo(prefijo) {
  return `${prefijo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function aviso(html, { icono = '', ms = 5200 } = {}) {
  const cont = document.getElementById('avisos');
  const el = document.createElement('div');
  el.className = 'aviso';
  el.innerHTML = `${icono}<span>${html}</span>`;
  cont.appendChild(el);
  while (cont.children.length > 2) cont.firstElementChild.remove(); // como mucho, dos avisos a la vez
  setTimeout(() => el.remove(), ms);
}

function dialogo(html, { ancho = false } = {}) {
  cerrarDialogo();
  const fondo = document.createElement('div');
  fondo.className = 'dialogo-fondo';
  fondo.dataset.dialogo = '';
  fondo.innerHTML = `<div class="dialogo ${ancho ? 'dialogo--ancho' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrarDialogo(); });
  document.body.appendChild(fondo);
  fondo.querySelector('textarea, input, select, button, a')?.focus();
}

function cerrarDialogo() {
  document.querySelectorAll('[data-dialogo]').forEach((d) => d.remove());
}

function descargar(nombre, contenido, tipo = 'text/csv;charset=utf-8') {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function celebrar({ icono, titulo, texto }) {
  app.cola.push({ icono, titulo, texto });
  if (!document.querySelector('.celebracion')) siguienteCelebracion();
}

function siguienteCelebracion() {
  const c = app.cola.shift();
  if (!c) return;
  const el = document.createElement('div');
  el.className = 'celebracion';
  el.innerHTML = `<div class="celebracion__caja" role="dialog" aria-modal="true" aria-label="${esc(c.titulo)}">
    <div class="celebracion__icono">${c.icono}</div><h2>${esc(c.titulo)}</h2><p class="tenue">${esc(c.texto)}</p>
    <button type="button" class="boton boton--bloque">¡Genial!</button></div>`;
  const cerrar = () => { el.remove(); siguienteCelebracion(); };
  el.querySelector('button').addEventListener('click', cerrar);
  el.addEventListener('click', (e) => { if (e.target === el) cerrar(); });
  document.body.appendChild(el);
  el.querySelector('button').focus();
}

// ---------- Mantenimiento: cambio de día, comodines y logros ----------

function mantenimiento({ silencioso = false, logros = true } = {}) {
  const a = alumno();
  const ahora = ahoraDe(app.estado);
  const { activa, cerrada } = cerrarSiCambioDeDia(a.activa, ahora, idNuevo('s'));
  if (cerrada || activa !== a.activa) {
    a.activa = activa;
    if (cerrada) a.sesiones.push(cerrada);
  }
  // Comodines: se gastan solos si salvan la racha (en el dispositivo del alumno; el docente los recibe con el resumen).
  const stock = a.comodines?.stock || 0;
  if (stock > 0 && !esDispositivoDocente()) {
    const ctx = construirContexto(app, ruta());
    const r = calcularRacha({
      diasEstudio: diasDeEstudio(a.sesiones, ctx.p, a.pausas), hoy: ctx.hoy, p: ctx.p, pausas: a.pausas,
      protegidos: a.comodines.usados, comodinesDisponibles: stock,
    });
    if (r.nuevosProtegidos.length) {
      a.comodines.usados.push(...r.nuevosProtegidos);
      a.comodines.stock -= r.nuevosProtegidos.length;
      if (!silencioso && ruta().perfil === 'alumno') aviso('Has usado un <b>comodín</b>: tu racha sigue viva.');
    }
  }
  if (logros) revisarLogros({ silencioso });
  guardar();
}

// Las celebraciones son para el alumno: lo que consiga mientras se usan las vistas de la familia o del docente
// se celebra cuando vuelva a su vista. La primera revisión de cada alumno marca lo que ya tenía, sin celebrarlo.
function revisarLogros({ silencioso = false } = {}) {
  if (esDispositivoDocente()) return;
  const a = alumno();
  a.vistas = a.vistas || { insignias: [] };
  a.vistas.rangos = a.vistas.rangos || {};
  const inicial = !a.vistas.iniciadas;
  if (!inicial && ruta().perfil !== 'alumno') return;
  const callado = silencioso || inicial;
  const ctx = construirContexto(app, ruta());
  const vistas = new Set(a.vistas.insignias);
  for (const ins of ctx.insignias) {
    if (ins.obtenida && !vistas.has(ins.id)) {
      a.vistas.insignias.push(ins.id);
      if (!callado) celebrar({ icono: iconoInsignia(ins, { tam: 120 }), titulo: '¡Nueva insignia!', texto: `${ins.nombre}. ${ins.descripcion || ''}` });
    }
  }
  const tri = ctx.trimestre.id;
  const visto = a.vistas.rangos[tri] ?? -1;
  if (ctx.resumenT.indice > visto) {
    if (visto >= 0 && !callado) {
      celebrar({ icono: emblemaRango(ctx.resumenT.actual.id, { tam: 120 }), titulo: `¡Rango ${ctx.resumenT.actual.nombre}!`, texto: `Has llegado a ${ctx.resumenT.actual.xp} XP este trimestre.` });
    }
    a.vistas.rangos[tri] = ctx.resumenT.indice;
  }
  a.vistas.iniciadas = true;
}

// ---------- Pintado ----------

const PERFILES = [['alumno', 'Alumno', '#/alumno/inicio'], ['familia', 'Familia', '#/familia/resumen'], ['docente', 'Docente', '#/docente/grupo']];

function barraDemo(ctx, r) {
  if (app.estado.modo !== 'demo') return '';
  const orden = ordenHexad(ctx.alumno.hexad);
  const opciones = (sel) => TIPOS_HEXAD.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.nombre}</option>`).join('');
  const f = ctx.ahora;
  const fecha = `${f.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${f.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  const abierta = app.ui.demoAbierta ?? window.innerWidth >= 700;
  const alumnos = Object.values(app.estado.alumnos).filter((a) => app.cursos[a.curso]);
  const selectorAlumno = r.perfil !== 'docente' && alumnos.length > 1
    ? `<div class="demo__grupo"><label for="demo-alumno">Alumno</label><select id="demo-alumno" data-cambio="alumno-activo">${alumnos.map((a) => `<option value="${esc(a.codigo)}" ${a.codigo === ctx.alumno.codigo ? 'selected' : ''}>${esc(a.codigo)}</option>`).join('')}</select></div>`
    : '';
  const tipos = r.perfil === 'alumno'
    ? `<div class="demo__grupo"><label for="demo-tipo1">Tipo</label><select id="demo-tipo1" data-cambio="demo-tipo" data-orden="1">${opciones(orden[0].id)}</select>
      <label for="demo-tipo2">2.º</label><select id="demo-tipo2" data-cambio="demo-tipo" data-orden="2">${opciones(orden[1].id)}</select></div>
      ${ctx.p.franja.modoEstudio ? `<button type="button" data-accion="demo-estudio" aria-pressed="${!!ctx.alumno.ajustes?.modoEstudio}">Modo estudio</button>` : ''}`
    : '';
  return `<details data-demo ${abierta ? 'open' : ''}><summary><span class="demo__marca">Modo demostración</span><span class="demo__fecha">${esc(fecha)}</span></summary>
    <div class="demo__controles">
    <div class="demo__grupo" role="group" aria-label="Perfil">
      ${PERFILES.map(([id, texto, href]) => `<button type="button" data-accion="demo-perfil" data-href="${href}" aria-pressed="${r.perfil === id}">${texto}</button>`).join('')}
    </div>
    ${selectorAlumno}${tipos}
    <div class="demo__grupo" role="group" aria-label="Fecha simulada">
      <button type="button" data-accion="demo-dia">+1 día</button><button type="button" data-accion="demo-semana">+1 semana</button></div>
    <button type="button" data-accion="demo-reiniciar">Reiniciar</button></div></details>`;
}

function pintar() {
  const r = ruta();
  const destino = redireccion(r);
  if (destino) {
    location.replace(destino);
    return;
  }
  const ctxAlumno = construirContexto(app, r);
  const vista = VISTAS[r.perfil][r.pantalla];
  const demo = document.getElementById('demo');
  demo.innerHTML = barraDemo(ctxAlumno, r);
  demo.hidden = app.estado.modo !== 'demo';
  const raiz = document.getElementById('app');
  document.body.dataset.perfil = r.perfil;
  let ctx = ctxAlumno;
  if (r.perfil === 'docente') {
    ctx = contextoDocente(app, r);
    raiz.className = 'app app--docente';
    raiz.innerHTML = `<div class="docente">${navDocente(ctx, vista.nav || r.pantalla)}<main class="docente__contenido" id="contenido" tabindex="-1">${vista.render(ctx)}</main></div>`;
  } else {
    raiz.className = r.perfil === 'familia' ? 'app app--familia' : 'app';
    raiz.classList.toggle('modo-estudio', r.perfil === 'alumno' && ctx.modoEstudio);
    const contenido = r.perfil === 'familia' ? `${cabeceraFamilia(ctx, r)}${vista.render(ctx)}` : vista.render(ctx);
    const nav = r.perfil === 'prueba' ? '' : navAlumno(r.perfil === 'alumno' ? vista.nav : null, { taller: ctx.tallerVisible });
    raiz.innerHTML = `<main class="app__contenido" id="contenido" tabindex="-1">${contenido}</main>${nav}`;
  }
  document.title = `Violingo · ${vista.titulo}`;
  vista.montar?.(ctx, raiz);
  marcarDesplazables(raiz);
}

// Las tablas anchas se desplazan en horizontal: si no tienen nada enfocable, se pueden enfocar para moverlas con el teclado.
function marcarDesplazables(raiz) {
  for (const el of raiz.querySelectorAll('.tabla-scroll')) {
    if (el.scrollWidth <= el.clientWidth + 1 || el.querySelector('a, button, input, select, textarea, [tabindex]')) continue;
    el.tabIndex = 0;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', el.querySelector('caption')?.textContent.trim() || 'Tabla: desplázate para ver todas las columnas');
  }
}

// Repinta sin perder la posición, el foco ni los desplegables abiertos (los que tienen data-clave).
function repintarConservandoScroll() {
  const y = window.scrollY;
  const activo = document.activeElement?.id;
  const abiertos = new Set([...document.querySelectorAll('#app details[data-clave][open]')].map((d) => d.dataset.clave));
  pintar();
  for (const d of document.querySelectorAll('#app details[data-clave]')) if (abiertos.has(d.dataset.clave)) d.open = true;
  window.scrollTo(0, y);
  if (app.ui.abrir) {
    const d = document.querySelector(`#app details[data-clave="${CSS.escape(app.ui.abrir)}"]`);
    for (let x = d; x; x = x.parentElement?.closest('details')) x.open = true;
    d?.scrollIntoView({ block: 'center' });
    app.ui.abrir = null;
  }
  if (activo) document.getElementById(activo)?.focus?.({ preventScroll: true });
}

// ---------- Acciones del alumno ----------

function registroSemana(ctx) {
  const a = alumno();
  if (!ctx.semana) return {};
  a.semanas[ctx.semana.clave] = a.semanas[ctx.semana.clave] || { mision: ctx.mision?.id };
  return a.semanas[ctx.semana.clave];
}

function alternar(lista, id) {
  return lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
}

const ACCIONES = {
  'sesion-empezar'() {
    const a = alumno();
    if (!a.activa) a.activa = iniciarSesion(ahoraDe(app.estado), app.ui.trabajo);
  },
  'sesion-pausar'() {
    const a = alumno();
    a.activa = pausarSesion(a.activa, ahoraDe(app.estado));
    aviso('Sesión en pausa. Puedes retomarla cuando quieras hoy: <b>más veces y menos tiempo</b> rinde más.');
  },
  'sesion-retomar'() {
    const a = alumno();
    a.activa = reanudarSesion(a.activa, ahoraDe(app.estado));
  },
  'sesion-terminar'() {
    const a = alumno();
    const ahora = ahoraDe(app.estado);
    const s = terminarSesion(a.activa, ahora, idNuevo('s'));
    a.activa = null;
    const ctxAntes = construirContexto(app, ruta());
    if (!s) {
      aviso('La sesión no llega a un minuto, así que no se guarda.');
      return;
    }
    a.sesiones.push(s);
    const ctx = construirContexto(app, ruta());
    const nSes = ctx.dia.sesiones.length;
    let texto = `Sesión de <b>${s.minutos} min</b> guardada. Hoy llevas ${ctx.dia.minutos} min en ${nSes} ${nSes === 1 ? 'sesión' : 'sesiones'}.`;
    if (!ctxAntes.dia.repartido && ctx.dia.repartido) texto += ' ¡Hoy tienes el estudio repartido!';
    else if (s.minutos >= ctx.p.tiempo.bloque) texto += ' Descansa y vuelve más tarde.';
    aviso(texto);
  },
  trabajo(el) {
    const a = alumno();
    if (a.activa) a.activa.trabajo = alternar(a.activa.trabajo || [], el.dataset.id);
    else app.ui.trabajo = alternar(app.ui.trabajo, el.dataset.id);
  },
  'trabajo-manual'(el) {
    app.ui.manual.trabajo = alternar(app.ui.manual.trabajo || [], el.dataset.id);
  },
  'sesion-manual'() {
    const a = alumno();
    const ctx = construirContexto(app, ruta());
    const m = app.ui.manual;
    const minutos = Number(m.minutos);
    if (!minutos || minutos < 1 || minutos > 300) {
      aviso('Escribe los minutos que has estudiado.');
      return false;
    }
    a.sesiones.push(sesionManual({
      id: idNuevo('m'), dia: m.dia || ctx.hoy, hora: m.hora || '17:30', minutos, trabajo: m.trabajo || [], ahora: ahoraDe(app.estado),
    }));
    app.ui.manual = { trabajo: ['mision'] };
    aviso(`Sesión de <b>${minutos} min</b> añadida.`);
    location.hash = '#/alumno/estudiar';
  },
  'sesion-borrar'(el) {
    const a = alumno();
    a.sesiones = a.sesiones.filter((s) => s.id !== el.dataset.id);
    aviso('Sesión borrada.');
  },
  autoevaluar(el) {
    const ctx = construirContexto(app, ruta());
    const r = registroSemana(ctx);
    r.autoevaluacion = { ...(r.autoevaluacion || {}), [el.dataset.criterio]: Number(el.dataset.valor) };
  },
  async 'grabar-iniciar'() {
    try {
      await empezarGrabacion();
      aviso('Grabando. Cuando acabes, pulsa «Parar».');
    } catch {
      aviso('No se ha podido usar el micrófono. Revisa los permisos del navegador.');
    }
  },
  async 'grabar-parar'() {
    const ctx = construirContexto(app, ruta());
    const res = await pararGrabacion();
    if (!res) return;
    const clave = `${alumno().codigo}-${ctx.semana.clave}`;
    try { await guardarGrabacion(clave, res.blob); } catch { aviso('No se ha podido guardar la grabación en este dispositivo.'); }
    const r = registroSemana(ctx);
    r.grabacion = { ...(r.grabacion || {}), local: true, segundos: res.segundos, fecha: ctx.hoy };
  },
  'enviar-mision'() {
    const ctx = construirContexto(app, ruta());
    const r = registroSemana(ctx);
    r.enviada = true;
    r.enviadaEn = ahoraDe(app.estado).toISOString();
    r.mision = ctx.mision?.id;
    if (app.estado.modo === 'real') {
      aviso('Misión lista. Ahora envía el resumen a tu docente: copia el código o descarga el archivo.', { ms: 8000 });
      location.hash = `#/alumno/enviar/${ctx.semana?.clave || ''}`;
      return;
    }
    aviso('Misión enviada a tu docente. Los puntos llegan cuando la valide.');
  },
  'demo-validar'() {
    const ctx = construirContexto(app, ruta());
    const r = registroSemana(ctx);
    const auto = r.autoevaluacion || {};
    const crit = (ctx.mision?.criterios || []).slice(0, 3);
    r.valoracion = Object.fromEntries(crit.map((c, i) => [c, Math.max(1, Math.min(4, (auto[c] || 3) - (i === 1 ? 1 : 0)))]));
    r.validada = true;
    r.estado = 'lograda';
    r.comentario = 'Buen trabajo. Se nota el estudio repartido durante la semana.';
    aviso('Tu docente ha validado la misión: ya cuentan la misión y la evaluación.');
  },
  'abrir-propuesta'() {
    dialogo(`<h2>Proponer un cambio</h2><p class="pequeno tenue">Propón otro objetivo o un ajuste. Tu docente decide.</p>
      <div class="campo"><label for="propuesta-texto">Tu propuesta</label><textarea id="propuesta-texto"></textarea></div>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button><button type="button" class="boton" data-accion="enviar-propuesta">Enviar</button></div>`);
    return false;
  },
  'enviar-propuesta'() {
    const texto = document.getElementById('propuesta-texto')?.value.trim();
    if (!texto) return false;
    const ctx = construirContexto(app, ruta());
    alumno().propuestas.push({ id: idNuevo('prop'), tipo: 'mision', semana: ctx.semana?.clave, texto, fecha: ctx.hoy, estado: 'pendiente' });
    cerrarDialogo();
    aviso('Propuesta enviada a tu docente.');
  },
  'cerrar-dialogo'() {
    cerrarDialogo();
    return false;
  },
  comprar(el) {
    const a = alumno();
    const ctx = construirContexto(app, ruta());
    const obj = objetosDisponibles(ctx).find((o) => o.id === el.dataset.id);
    if (!obj) return false;
    const precio = ctx.p.taller[obj.clase] ?? 10;
    if (ctx.colofonia.saldo < precio) {
      aviso('Todavía no tienes colofonia suficiente.');
      return false;
    }
    if (obj.clase === 'comodin' && (a.comodines?.stock || 0) >= ctx.p.taller.comodinesMax) {
      aviso(`Ya tienes ${ctx.p.taller.comodinesMax} comodines, el máximo que se puede guardar.`);
      return false;
    }
    a.compras.push({ id: obj.id, precio, fecha: ctx.hoy });
    if (obj.clase === 'comodin') {
      a.comodines.stock = (a.comodines.stock || 0) + 1;
      aviso('Has canjeado un <b>comodín</b>. Protegerá tu racha un día si lo necesitas.');
    } else {
      equiparObjeto(a, obj, true);
      aviso(`Ya tienes «${esc(obj.nombre)}». Lo hemos puesto en tu estuche.`);
    }
  },
  equipar(el) {
    const a = alumno();
    const ctx = construirContexto(app, ruta());
    const obj = objetosDisponibles(ctx).find((o) => o.id === el.dataset.id);
    if (obj) equiparObjeto(a, obj);
  },
  'participar-reto'() {
    const a = alumno();
    const ctx = construirContexto(app, ruta());
    a.retos[ctx.temporada.id] = true;
    registroSemana(ctx).retos = true;
    aviso('¡Participas en el reto! <b>+5 XP</b> esta semana.');
  },
  'participar-desafio'() {
    const ctx = construirContexto(app, ruta());
    registroSemana(ctx).retos = true;
    aviso('¡Desafío aceptado! <b>+5 XP</b> esta semana.');
  },
  secundaria(el) {
    const a = alumno();
    const ctx = construirContexto(app, ruta());
    const k = ctx.semana.clave;
    a.secundarias[k] = alternar(a.secundarias[k] || [], Number(el.dataset.id));
  },
  'proponer-reto'() {
    const texto = (app.ui.borradores.reto || '').trim();
    if (!texto) return false;
    const ctx = construirContexto(app, ruta());
    alumno().propuestas.push({ id: idNuevo('prop'), tipo: 'reto', texto, fecha: ctx.hoy, estado: 'pendiente' });
    app.ui.borradores.reto = '';
    aviso('Propuesta enviada. ¡Gracias!');
  },
  'ver-insignia'(el) {
    const ctx = construirContexto(app, ruta());
    const ins = ctx.insignias.find((i) => i.id === el.dataset.id);
    if (!ins) return false;
    const estado = ins.obtenida ? 'Conseguida' : ins.meta ? `${ins.actual} de ${ins.meta}` : 'Pendiente: la concede tu docente';
    dialogo(`<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">${iconoInsignia(ins, { tam: 110 })}
      <h2>${esc(ins.nombre)}</h2><p class="tenue">${esc(ins.descripcion || '')}</p><span class="chip ${ins.obtenida ? 'chip--teal' : ''}">${esc(estado)}</span></div>
      <button type="button" class="boton boton--bloque" data-accion="cerrar-dialogo">Cerrar</button>`);
    return false;
  },
  'borrar-datos'() {
    const texto = app.estado.modo === 'real'
      ? 'Se borran todo lo registrado en la prueba real y los cursos cargados en este navegador. Descarga antes una copia de seguridad si la vas a necesitar.'
      : 'Se borran el progreso y los cursos cargados en este navegador. La demostración vuelve a empezar.';
    dialogo(`<h2>¿Borrar los datos?</h2><p class="tenue">${texto}</p>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button><button type="button" class="boton boton--ambar" data-accion="confirmar-borrado">Borrar</button></div>`);
    return false;
  },
  'confirmar-borrado'() {
    borrarEstado();
    borrarCursosGuardados();
    location.hash = '#/alumno/inicio';
    location.reload();
    return false;
  },
  // ---------- Barra de demostración ----------
  'demo-perfil'(el) {
    location.hash = el.dataset.href;
    return false;
  },
  'demo-estudio'() {
    const a = alumno();
    a.ajustes.modoEstudio = !a.ajustes.modoEstudio;
  },
  'demo-dia'() { moverFecha(1); },
  'demo-semana'() { moverFecha(7); },
  'demo-reiniciar'() {
    dialogo(`<h2>¿Reiniciar la demostración?</h2><p class="tenue">Vuelve a la semana 5 del primer trimestre con el grupo de ejemplo. Los cursos que hayas cargado se mantienen.</p>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button><button type="button" class="boton" data-accion="confirmar-reinicio">Reiniciar</button></div>`);
    return false;
  },
  'confirmar-reinicio'() {
    const activo = app.estado.alumnoActivo;
    app.estado = crearEstadoDemo(Object.values(app.cursos), { activo });
    app.ui = { ...app.ui, valorar: {}, pausa: {}, param: {}, borradores: {} };
    app.avisados.clear();
    cerrarDialogo();
    mantenimiento({ silencioso: true });
    aviso('Demostración reiniciada.');
  },
};

function equiparObjeto(a, obj, poner = null) {
  a.equipado = a.equipado || { funda: 'base', pegatinas: [], arco: null };
  if (obj.ranura === 'pegatina' || obj.clase === 'temporada') {
    const lista = a.equipado.pegatinas || [];
    const esta = lista.includes(obj.valor);
    if (poner === true && esta) return;
    a.equipado.pegatinas = esta ? lista.filter((x) => x !== obj.valor) : [...lista, obj.valor].slice(-3);
  } else if (obj.ranura) {
    const esta = a.equipado[obj.ranura] === obj.valor;
    if (poner === true && esta) return;
    a.equipado[obj.ranura] = esta ? (obj.ranura === 'funda' ? 'base' : null) : obj.valor;
  }
}

function moverFecha(dias) {
  const a = alumno();
  const antes = ahoraDe(app.estado);
  if (a.activa && !a.activa.enPausa) a.activa = pausarSesion(a.activa, antes);
  app.estado.desfaseMs += dias * 24 * 60 * 60 * 1000;
  mantenimiento();
  const d = ahoraDe(app.estado);
  aviso(`Fecha simulada: <b>${d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</b>.`);
}

// Carga un archivo de curso: lo guarda en este navegador y, en la demostración, le crea un grupo ficticio.
async function cargarArchivoCurso(archivo) {
  let curso;
  try {
    curso = JSON.parse(await archivo.text());
  } catch {
    aviso('El archivo no es un JSON válido.');
    return false;
  }
  const errores = validarCurso(curso);
  if (errores.length) {
    aviso(errores.join(' '));
    return false;
  }
  if (!guardarCurso(curso)) aviso('No se ha podido guardar el curso en este navegador.');
  app.cursos[curso.id] = curso;
  app.ui.prueba = { ...(app.ui.prueba || {}), curso: curso.id };
  if (app.estado.modo === 'real') {
    const usado = Object.values(app.estado.alumnos).some((a) => a.curso === curso.id);
    const actual = app.cursos[app.estado.alumnos[app.estado.alumnoActivo]?.curso];
    aviso(usado
      ? `Curso «${esc(curso.nombre || curso.id)}» actualizado.`
      : `Se ha guardado «${esc(curso.nombre || curso.id)}», pero la prueba sigue con «${esc(actual?.nombre || '')}»: no es el mismo archivo de curso.`, { ms: 8000 });
    return true;
  }
  prepararEstado(app.estado, { [curso.id]: curso });
  const codigo = codigoPrincipal(curso);
  if (app.estado.alumnos[codigo]) app.estado.alumnoActivo = codigo;
  revisarLogros({ silencioso: true });
  aviso(`Curso «${esc(curso.nombre || curso.id)}» cargado. Alumno de demostración: <b>${esc(codigo)}</b>.`);
  return true;
}

const CAMBIOS = {
  classroom(el) {
    const ctx = construirContexto(app, ruta());
    const r = registroSemana(ctx);
    r.grabacion = { ...(r.grabacion || {}), classroom: el.checked };
  },
  reflexion(el, tipo) {
    const ctx = construirContexto(app, ruta());
    const r = registroSemana(ctx);
    r.reflexion = { ...(r.reflexion || {}), [el.dataset.campo]: el.value };
    guardar();
    if (tipo === 'input') return false;
  },
  manual(el) {
    app.ui.manual = { ...app.ui.manual, [el.dataset.campo]: el.value };
    return false;
  },
  borrador(el) {
    app.ui.borradores[el.dataset.campo] = el.value;
    return false;
  },
  itinerario(el) {
    alumno().itinerario[el.dataset.trimestre] = Number(el.value);
  },
  'modo-estudio'(el) {
    alumno().ajustes.modoEstudio = el.checked;
  },
  'ocultar-taller'(el) {
    alumno().ajustes.ocultarTaller = el.checked;
  },
  'alumno-activo'(el) {
    if (!app.estado.alumnos[el.value]) return false;
    app.estado.alumnoActivo = el.value;
    app.avisados.clear();
  },
  'demo-tipo'(el) {
    const a = alumno();
    const orden = ordenHexad(a.hexad);
    let principal = orden[0].id;
    let segundo = orden[1].id;
    if (el.dataset.orden === '1') {
      if (el.value === segundo) segundo = principal;
      principal = el.value;
    } else {
      if (el.value === principal) principal = segundo;
      segundo = el.value;
    }
    a.hexad = puntuacionesPara(principal, segundo);
  },
  async 'archivo-curso'(el) {
    const archivo = el.files?.[0];
    if (!archivo) return false;
    return (await cargarArchivoCurso(archivo)) ? undefined : false;
  },
};

// ---------- Acciones de la familia, del docente y de los cursos ----------

const api = {
  app, alumno, guardar, aviso, dialogo, cerrarDialogo, ruta, idNuevo, descargar, alternar, cargarArchivoCurso,
  contexto: () => construirContexto(app, ruta()),
  contextoDocente: () => contextoDocente(app, ruta()),
  ahora: () => ahoraDe(app.estado),
  repintar: () => repintarConservandoScroll(),
};
for (const modulo of [accionesFamilia(api), accionesDocente(api), accionesCursos(api), accionesPrueba(api)]) {
  Object.assign(ACCIONES, modulo.acciones);
  Object.assign(CAMBIOS, modulo.cambios);
}

async function ejecutar(fn, el, tipo) {
  const res = await fn(el, tipo);
  if (res === false) return;
  revisarLogros();
  guardar();
  repintarConservandoScroll();
}

function enlazarEventos() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-accion]');
    if (!el || el.disabled) return;
    const fn = ACCIONES[el.dataset.accion];
    if (!fn) return;
    e.preventDefault();
    ejecutar(fn, el, 'click');
  });
  const alCambiar = (tipo) => (e) => {
    const el = e.target.closest('[data-cambio]');
    if (!el) return;
    const fn = CAMBIOS[el.dataset.cambio];
    if (!fn) return;
    const esTexto = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'file'].includes(el.type));
    if (esTexto) {
      // Los campos de texto se guardan sin repintar, para no perder el foco.
      // Con data-repintar, al terminar de escribir (change) se repinta para actualizar los cálculos.
      if (tipo === 'change' && 'repintar' in el.dataset) {
        ejecutar(fn, el, tipo);
        return;
      }
      fn(el, tipo);
      actualizarEnvio();
      return;
    }
    if (tipo === 'input') return;
    ejecutar(fn, el, tipo);
  };
  document.addEventListener('toggle', (e) => {
    if (e.target.matches?.('[data-demo]')) app.ui.demoAbierta = e.target.open;
  }, true);
  document.addEventListener('input', alCambiar('input'));
  document.addEventListener('change', alCambiar('change'));
  window.addEventListener('hashchange', () => {
    cerrarDialogo();
    if (ruta().perfil === 'alumno') revisarLogros();
    guardar();
    pintar();
    window.scrollTo(0, 0);
    document.getElementById('contenido')?.focus?.({ preventScroll: true });
  });
}

// El botón de enviar se activa en cuanto se cumplen las condiciones, sin repintar la pantalla.
function actualizarEnvio() {
  const boton = document.querySelector('[data-accion="enviar-mision"]');
  if (!boton) return;
  const ctx = construirContexto(app, ruta());
  const r = ctx.registro;
  const g = r.grabacion || {};
  const auto = r.autoevaluacion || {};
  const crit = (ctx.mision?.criterios || []).slice(0, 3);
  const listo = (g.local || g.classroom) && (r.reflexion?.mejora || '').trim() && (ctx.p.franja.reflexion !== 'rubrica' || crit.every((c) => auto[c]));
  boton.disabled = !listo;
}

async function montarGrabar(ctx, raiz) {
  const audio = raiz.querySelector('[data-audio-grabacion]');
  if (!audio || !ctx.semana) return;
  const blob = await leerGrabacion(`${ctx.alumno.codigo}-${ctx.semana.clave}`);
  if (blob) audio.src = URL.createObjectURL(blob);
}

// ---------- Temporizador: avisos para repartir el estudio ----------

function tic() {
  const a = alumno();
  if (!a?.activa) return;
  const ahora = ahoraDe(app.estado);
  if (a.activa.dia !== diaISO(ahora)) {
    mantenimiento();
    repintarConservandoScroll();
    return;
  }
  if (a.activa.enPausa) return;
  const ms = msActivos(a.activa, ahora);
  document.querySelectorAll('[data-reloj]').forEach((el) => { el.textContent = relojTexto(ms); });
  if (ruta().perfil !== 'alumno') return;
  const ctx = construirContexto(app, ruta());
  const p = ctx.p;
  const clave = a.activa.inicio;
  const una = (id, fn) => {
    if (app.avisados.has(id)) return;
    app.avisados.add(id);
    fn();
  };
  if (ms >= p.tiempo.bloque * 60000) {
    una(`${clave}:bloque`, () => aviso(`<b>${p.tiempo.bloque} minutos:</b> bloque completado. Puedes pausar y volver más tarde; repartir el estudio funciona mejor que una sesión muy larga.`, { ms: 9000 }));
  }
  if (ms >= p.tiempo.sesionLarga * 60000) {
    una(`${clave}:larga`, () => aviso(`Llevas <b>${p.tiempo.sesionLarga} minutos seguidos</b>. Haz una pausa: tus manos y tu concentración lo agradecerán.`, { ms: 9000 }));
  }
  if (ctx.dia.minutos >= p.tiempo.umbral) {
    una(`${ctx.hoy}:umbral`, () => {
      aviso(`¡Día de estudio conseguido! <b>+${p.xp.constanciaDia} XP</b> de constancia.`);
      repintarConservandoScroll();
    });
  }
  if (ctx.dia.minutos >= p.tiempo.tope) {
    una(`${ctx.hoy}:tope`, () => {
      aviso(`Has llegado a los <b>${p.tiempo.tope} minutos</b> de hoy. ¡Buen trabajo! Mejor descansar: el tiempo de más no suma.`, { ms: 9000 });
      repintarConservandoScroll();
    });
  }
  if (ruta().pantalla === 'estudiar' && Math.floor(ms / 1000) % 30 === 0) repintarConservandoScroll();
}

// ---------- Arranque ----------

// Prueba real sin su archivo de curso (por ejemplo, tras borrar los datos del sitio): no se toca nada hasta recuperarlo.
function pintarFaltaCurso() {
  const id = app.estado.prueba?.curso || app.estado.alumnos?.[app.estado.alumnoActivo]?.curso || '';
  document.getElementById('app').innerHTML = `<main class="app__contenido" id="contenido">
    <header class="cabecera"><div><div class="cabecera__sub">Prueba real</div><h1>Falta el archivo del curso</h1></div></header>
    <section class="tarjeta pila"><p>La prueba real de este dispositivo usa el curso <b>${esc(id)}</b>, que no está cargado en este navegador. Los datos de la prueba siguen aquí: no se ha borrado nada.</p>
      <div class="campo"><label for="recuperar-curso">Carga el archivo del curso</label><input id="recuperar-curso" type="file" accept="application/json,.json"></div></section></main>`;
  document.getElementById('recuperar-curso').addEventListener('change', async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      const curso = JSON.parse(await archivo.text());
      const errores = validarCurso(curso);
      if (errores.length) throw new Error(errores.join(' '));
      if (curso.id !== id) throw new Error(`Este archivo es de otro curso («${curso.id}»).`);
      if (!guardarCurso(curso)) throw new Error('No se ha podido guardar el curso en este navegador.');
      location.reload();
    } catch (err) {
      aviso(esc(err.message || 'El archivo no es un JSON válido.'));
    }
  });
}

async function arrancar() {
  document.body.insertAdjacentHTML('afterbegin', defsIconos());
  let ejemplo;
  try {
    ejemplo = await (await fetch('data/curso-ejemplo.json', { cache: 'no-cache' })).json();
  } catch {
    document.getElementById('app').innerHTML = '<main class="app__contenido"><p>No se ha podido cargar el curso de ejemplo.</p></main>';
    return;
  }
  app.cursos = { [ejemplo.id]: ejemplo, ...cursosGuardados() };
  app.estado = cargarEstado();
  if (app.estado?.modo === 'real' && !app.cursos[app.estado.alumnos?.[app.estado.alumnoActivo]?.curso]) {
    pintarFaltaCurso();
    return;
  }
  if (!app.estado || !app.cursos[app.estado.alumnos?.[app.estado.alumnoActivo]?.curso]) {
    app.estado = crearEstadoDemo(Object.values(app.cursos));
    mantenimiento({ silencioso: true });
  } else {
    prepararEstado(app.estado, app.cursos);
    mantenimiento();
  }
  enlazarEventos();
  pintar();
  setInterval(tic, 1000);
  setInterval(() => { mantenimiento({ silencioso: true, logros: false }); }, 60000);
}

arrancar();
