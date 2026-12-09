// Violingo · aplicación. © 2026 Albert Grimalt Oliver. Todos los derechos reservados.
import {
  cargarEstado, guardarEstado, crearEstadoDemo, cursosGuardados, guardarCurso, validarCurso, borrarEstado, borrarCursosGuardados, ahoraDe,
} from './estado.js';
import { construirContexto } from './contexto.js';
import { crearAlumnoDemo, fechaDemo } from './demo.js';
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
import { empezarGrabacion, pararGrabacion, guardarGrabacion, leerGrabacion } from './grabadora.js';

const VISTAS = {
  inicio: { render: vistaInicio, nav: 'inicio' },
  mision: { render: vistaMision, nav: 'mision' },
  grabar: { render: vistaGrabar, nav: 'mision', montar: montarGrabar },
  estudiar: { render: vistaEstudiar, nav: 'estudiar' },
  progreso: { render: vistaProgreso, nav: 'progreso' },
  liga: { render: vistaLiga, nav: 'progreso' },
  taller: { render: vistaTaller, nav: 'taller' },
  temporada: { render: vistaTemporada, nav: 'inicio' },
  itinerario: { render: vistaItinerario, nav: 'inicio' },
  ajustes: { render: vistaAjustes, nav: 'inicio' },
};

const app = {
  estado: null,
  cursos: {},
  ui: { trabajo: ['mision'], manual: { trabajo: ['mision'] }, borradores: {} },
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

function ruta() {
  const partes = (location.hash || '#/alumno/inicio').replace(/^#\/?/, '').split('/');
  const pantalla = VISTAS[partes[1]] ? partes[1] : 'inicio';
  return { perfil: partes[0] || 'alumno', pantalla, parametro: partes[2] || '' };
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

function dialogo(html) {
  cerrarDialogo();
  const fondo = document.createElement('div');
  fondo.className = 'dialogo-fondo';
  fondo.dataset.dialogo = '';
  fondo.innerHTML = `<div class="dialogo" role="dialog" aria-modal="true">${html}</div>`;
  fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrarDialogo(); });
  document.body.appendChild(fondo);
  fondo.querySelector('button, textarea, input, a')?.focus();
}

function cerrarDialogo() {
  document.querySelectorAll('[data-dialogo]').forEach((d) => d.remove());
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

function mantenimiento({ silencioso = false } = {}) {
  const a = alumno();
  const ahora = ahoraDe(app.estado);
  const { activa, cerrada } = cerrarSiCambioDeDia(a.activa, ahora, idNuevo('s'));
  if (cerrada || activa !== a.activa) {
    a.activa = activa;
    if (cerrada) a.sesiones.push(cerrada);
  }
  // Comodines: se gastan solos si salvan la racha.
  const stock = a.comodines?.stock || 0;
  if (stock > 0) {
    const ctx = construirContexto(app, ruta());
    const r = calcularRacha({
      diasEstudio: diasDeEstudio(a.sesiones, ctx.p, a.pausas), hoy: ctx.hoy, p: ctx.p, pausas: a.pausas,
      protegidos: a.comodines.usados, comodinesDisponibles: stock,
    });
    if (r.nuevosProtegidos.length) {
      a.comodines.usados.push(...r.nuevosProtegidos);
      a.comodines.stock -= r.nuevosProtegidos.length;
      if (!silencioso) aviso('Has usado un <b>comodín</b>: tu racha sigue viva.');
    }
  }
  revisarLogros({ silencioso });
  guardar();
}

function revisarLogros({ silencioso = false } = {}) {
  const a = alumno();
  const ctx = construirContexto(app, ruta());
  a.vistas = a.vistas || { insignias: [] };
  a.vistas.rangos = a.vistas.rangos || {};
  const vistas = new Set(a.vistas.insignias);
  for (const ins of ctx.insignias) {
    if (ins.obtenida && !vistas.has(ins.id)) {
      a.vistas.insignias.push(ins.id);
      if (!silencioso) celebrar({ icono: iconoInsignia(ins, { tam: 120 }), titulo: '¡Nueva insignia!', texto: `${ins.nombre}. ${ins.descripcion || ''}` });
    }
  }
  const tri = ctx.trimestre.id;
  const visto = a.vistas.rangos[tri] ?? -1;
  if (ctx.resumenT.indice > visto) {
    if (visto >= 0 && !silencioso) {
      celebrar({ icono: emblemaRango(ctx.resumenT.actual.id, { tam: 120 }), titulo: `¡Rango ${ctx.resumenT.actual.nombre}!`, texto: `Has llegado a ${ctx.resumenT.actual.xp} XP este trimestre.` });
    }
    a.vistas.rangos[tri] = ctx.resumenT.indice;
  }
}

// ---------- Pintado ----------

function barraDemo(ctx) {
  if (app.estado.modo !== 'demo') return '';
  const orden = ordenHexad(ctx.alumno.hexad);
  const opciones = (sel) => TIPOS_HEXAD.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${t.nombre}</option>`).join('');
  const f = ctx.ahora;
  const fecha = `${f.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${f.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  const abierta = app.ui.demoAbierta ?? window.innerWidth >= 700;
  return `<details data-demo ${abierta ? 'open' : ''}><summary><span class="demo__marca">Modo demostración</span><span class="demo__fecha">${esc(fecha)}</span></summary>
    <div class="demo__controles">
    <div class="demo__grupo" role="group" aria-label="Perfil">
      <button type="button" aria-pressed="true">Alumno</button>
      <button type="button" disabled title="Llega en el paso 4">Familia</button>
      <button type="button" disabled title="Llega en el paso 4">Docente</button>
    </div>
    <div class="demo__grupo"><label for="demo-tipo1">Tipo</label><select id="demo-tipo1" data-cambio="demo-tipo" data-orden="1">${opciones(orden[0].id)}</select>
      <label for="demo-tipo2">2.º</label><select id="demo-tipo2" data-cambio="demo-tipo" data-orden="2">${opciones(orden[1].id)}</select></div>
    ${ctx.p.franja.modoEstudio ? `<button type="button" data-accion="demo-estudio" aria-pressed="${!!ctx.alumno.ajustes?.modoEstudio}">Modo estudio</button>` : ''}
    <div class="demo__grupo" role="group" aria-label="Fecha simulada">
      <button type="button" data-accion="demo-dia">+1 día</button><button type="button" data-accion="demo-semana">+1 semana</button></div>
    <button type="button" data-accion="demo-reiniciar">Reiniciar</button></div></details>`;
}

function pintar() {
  const r = ruta();
  const ctx = construirContexto(app, r);
  const vista = VISTAS[r.pantalla];
  document.getElementById('demo').innerHTML = barraDemo(ctx);
  document.getElementById('demo').hidden = app.estado.modo !== 'demo';
  const raiz = document.getElementById('app');
  raiz.classList.toggle('modo-estudio', ctx.modoEstudio);
  raiz.innerHTML = `<main class="app__contenido" id="contenido" tabindex="-1">${vista.render(ctx)}</main>${navAlumno(vista.nav, { taller: ctx.tallerVisible })}`;
  document.title = `Violingo · ${r.pantalla === 'inicio' ? 'Inicio' : r.pantalla[0].toUpperCase() + r.pantalla.slice(1)}`;
  vista.montar?.(ctx, raiz);
}

function repintarConservandoScroll() {
  const y = window.scrollY;
  pintar();
  window.scrollTo(0, y);
}

// ---------- Acciones ----------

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
    alumno().propuestas.push({ tipo: 'mision', semana: ctx.semana?.clave, texto, fecha: ctx.hoy });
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
    alumno().propuestas.push({ tipo: 'reto', texto, fecha: ctx.hoy });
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
    dialogo(`<h2>¿Borrar los datos?</h2><p class="tenue">Se borran el progreso y los cursos cargados en este navegador. La demostración vuelve a empezar.</p>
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
  'demo-estudio'() {
    const a = alumno();
    a.ajustes.modoEstudio = !a.ajustes.modoEstudio;
  },
  'demo-dia'() { moverFecha(1); },
  'demo-semana'() { moverFecha(7); },
  'demo-reiniciar'() {
    dialogo(`<h2>¿Reiniciar la demostración?</h2><p class="tenue">Vuelve a la semana 5 del primer trimestre con los datos de ejemplo.</p>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button><button type="button" class="boton" data-accion="confirmar-reinicio">Reiniciar</button></div>`);
    return false;
  },
  'confirmar-reinicio'() {
    const a = alumno();
    const curso = app.cursos[a.curso];
    const nuevo = crearEstadoDemo(curso, { codigo: a.codigo });
    app.estado.alumnos[a.codigo] = nuevo.alumnos[a.codigo];
    app.estado.desfaseMs = nuevo.desfaseMs;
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
    app.estado.alumnoActivo = el.value;
    const curso = app.cursos[alumno().curso];
    app.estado.desfaseMs = fechaDemo(curso).getTime() - Date.now();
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
    const datos = curso.alumnoDemo || {};
    const codigo = datos.codigo || `${curso.identificacion?.curso || ''}${curso.identificacion?.ensenanza || ''}01`;
    if (!app.estado.alumnos[codigo]) {
      const nuevo = crearAlumnoDemo(curso, { ...datos, codigo });
      app.estado.alumnos[codigo] = nuevo;
    }
    app.estado.alumnoActivo = codigo;
    app.estado.desfaseMs = fechaDemo(curso).getTime() - Date.now();
    revisarLogros({ silencioso: true });
    aviso(`Curso «${esc(curso.nombre || curso.id)}» cargado. Alumno de demostración: <b>${esc(codigo)}</b>.`);
  },
};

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
  if (!app.estado || !app.cursos[app.estado.alumnos?.[app.estado.alumnoActivo]?.curso]) {
    app.estado = crearEstadoDemo(ejemplo);
    mantenimiento({ silencioso: true });
  } else {
    mantenimiento();
  }
  enlazarEventos();
  pintar();
  setInterval(tic, 1000);
  setInterval(() => { mantenimiento({ silencioso: true }); }, 60000);
}

arrancar();
