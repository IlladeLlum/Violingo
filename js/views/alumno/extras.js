// Taller, temporada, itinerario y ajustes del alumno.
import { esc, cabecera, barra } from '../../ui/componentes.js';
import { estucheSVG, iconoInsignia } from '../../ui/iconos.js';
import { OBJETOS_TALLER } from '../../data/taller.js';
import { ordenHexad } from '../../data/hexad.js';
import { fechaCorta, sumarDias } from '../../engine/fechas.js';
import { semanasDeTrimestre } from '../../engine/calendario.js';
import { diasDeEstudio } from '../../engine/estudio.js';

const PRECIO = (p, clase) => p.taller[clase] ?? 10;

function miniObjeto(obj) {
  const tipo = { comodin: 'constancia', comun: 'dominio', especial: 'hito', temporada: 'reto' }[obj.clase] || 'dominio';
  const glifo = obj.ranura === 'pegatina' || obj.clase === 'temporada' ? obj.valor : obj.ranura === 'arco' ? 'arco' : obj.clase === 'comodin' ? 'constancia' : 'violin';
  return iconoInsignia({ tipo, icono: glifo, obtenida: true }, { tam: 48 });
}

export function objetosDisponibles(ctx) {
  const deTemporada = (ctx.curso.temporadas || []).filter((t) => t.objeto).map((t) => ({
    ...t.objeto, clase: 'temporada', ranura: 'pegatina', temporada: t.id,
    disponible: ctx.temporada?.id === t.id,
    descripcion: ctx.temporada?.id === t.id ? 'Solo en esta temporada; volverá más adelante.' : 'De otra temporada.',
  }));
  return [...OBJETOS_TALLER.map((o) => ({ ...o, disponible: true })), ...deTemporada];
}

export function vistaTaller(ctx) {
  const comprados = new Set((ctx.alumno.compras || []).map((c) => c.id));
  const eq = ctx.alumno.equipado || {};
  const stock = ctx.alumno.comodines?.stock || 0;
  const objetos = objetosDisponibles(ctx).filter((o) => o.disponible || comprados.has(o.id));
  const tarjetas = objetos.map((o) => {
    const precio = PRECIO(ctx.p, o.clase);
    let boton;
    if (o.clase === 'comodin') {
      const lleno = stock >= ctx.p.taller.comodinesMax;
      boton = `<button type="button" class="boton" data-accion="comprar" data-id="${o.id}" ${lleno || ctx.colofonia.saldo < precio ? 'disabled' : ''}>Canjear · ${precio}</button><span class="pequeno tenue">Tienes ${stock} de ${ctx.p.taller.comodinesMax}</span>`;
    } else if (comprados.has(o.id)) {
      const puesto = o.ranura === 'pegatina' ? (eq.pegatinas || []).includes(o.valor) : eq[o.ranura] === o.valor;
      boton = `<button type="button" class="boton boton--secundario" data-accion="equipar" data-id="${o.id}" aria-pressed="${puesto}">${puesto ? 'Quitar' : 'Poner'}</button>`;
    } else {
      boton = `<button type="button" class="boton" data-accion="comprar" data-id="${o.id}" ${!o.disponible || ctx.colofonia.saldo < precio ? 'disabled' : ''}>Canjear · ${precio}</button>`;
    }
    return `<div class="tarjeta" style="padding:12px;gap:8px">${miniObjeto(o)}<b class="pequeno">${esc(o.nombre)}</b><span class="pequeno tenue">${esc(o.descripcion || '')}</span>${boton}</div>`;
  }).join('');
  return `${cabecera({ titulo: 'Taller', derecha: `<span class="chip chip--ambar" style="font-size:14px">${ctx.colofonia.saldo} colofonias</span>` })}
    <p class="pequeno tenue">Ganas 1 colofonia por cada 10 XP. No se compra con dinero y no da puntos ni ventajas.</p>
    <section class="tarjeta" style="align-items:center">${estucheSVG({ funda: eq.funda, pegatinas: eq.pegatinas || [], arco: eq.arco, tam: 260 })}<span class="pequeno tenue">Tu estuche</span></section>
    <div class="rejilla-2">${tarjetas}</div>
    <p class="pie">Sin sobres sorpresa: siempre sabes qué consigues.</p>`;
}

// Demostración: la barra del grupo ficticio.
function retoGrupo(t, participa) {
  if (!t.reto) return '';
  const meta = t.reto.meta || 6;
  const actual = Math.min(meta, Math.round(meta * 0.55) + (participa ? Math.max(1, Math.round(meta / 6)) : 0));
  return `<section class="tarjeta"><div class="etiqueta">Reto cooperativo</div><b>${esc(t.reto.nombre)}</b>
    <p class="pequeno">${esc(t.reto.descripcion)}</p>${barra((actual / meta) * 100, { clase: 'barra--teal', etiqueta: 'Barra del grupo' })}
    <p class="pequeno tenue">${actual} de ${meta} ${esc(t.reto.unidad || '')} · participar da 5 XP esta semana y la insignia del reto</p>
    <button type="button" class="boton ${participa ? 'boton--secundario' : ''}" data-accion="participar-reto" ${participa ? 'disabled' : ''}>${participa ? 'Ya participas' : 'Participar'}</button></section>`;
}

// Prueba real con un solo alumno: el reto del grupo se convierte en un reto personal. Si se mide en días de
// estudio, la barra cuenta los días reales de la temporada; si no, lo comprueba el docente en clase.
function retoPersonal(ctx, t, participa) {
  if (!t.reto) return '';
  const tri = ctx.curso.calendario.trimestres.find((x) => x.id === t.trimestre);
  const semanas = tri ? semanasDeTrimestre(tri).filter((s) => s.numero >= t.semanas[0] && s.numero <= t.semanas[1]) : [];
  const porDias = /d[ií]as/i.test(t.reto.unidad || '') && semanas.length;
  let barraHtml = '<p class="pequeno tenue">Tu docente comprueba en clase si lo has conseguido.</p>';
  if (porDias) {
    const desde = semanas[0].inicio;
    const hasta = sumarDias(semanas[semanas.length - 1].inicio, 6);
    const dias = [...diasDeEstudio(ctx.vistaAlumno.sesiones, ctx.p, ctx.alumno.pausas)].filter((d) => d >= desde && d <= hasta).length;
    const meta = semanas.length * ctx.p.constancia.diasMinimos;
    barraHtml = `${barra((Math.min(dias, meta) / meta) * 100, { clase: 'barra--teal', etiqueta: 'Tu barra' })}
      <p class="pequeno tenue">${Math.min(dias, meta)} de ${meta} días de estudio: ${ctx.p.constancia.diasMinimos} por semana durante la temporada.</p>`;
  }
  return `<section class="tarjeta"><div class="etiqueta">Reto personal</div><b>${esc(t.reto.nombre)}</b>
    <p class="pequeno">${esc(t.reto.descripcion)}</p>
    <p class="pequeno tenue">En la prueba real no hay grupo: el reto es solo tuyo.</p>${barraHtml}
    <p class="pequeno tenue">Participar da 5 XP esta semana y la insignia del reto.</p>
    <button type="button" class="boton ${participa ? 'boton--secundario' : ''}" data-accion="participar-reto" ${participa ? 'disabled' : ''}>${participa ? 'Ya participas' : 'Participar'}</button></section>`;
}

export function vistaTemporada(ctx) {
  const t = ctx.temporada;
  const volver = { href: '#/alumno/inicio', texto: 'Inicio' };
  if (!t) return `${cabecera({ titulo: 'Temporada', volver })}<section class="tarjeta"><p>Ahora no hay ninguna temporada en marcha.</p></section>`;
  const participa = !!ctx.alumno.retos?.[t.id];
  const elegidas = ctx.alumno.secundarias?.[ctx.semana.clave] || [];
  const retoSemana = !!ctx.registro.retos;
  const reto = ctx.estado.modo === 'real' ? retoPersonal(ctx, t, participa) : retoGrupo(t, participa);
  return `${cabecera({ titulo: `Temporada · ${t.nombre}`, sub: `«${ctx.trimestre.titulo}» · semanas ${t.semanas[0]} a ${t.semanas[1]}`, volver })}
    <section class="tarjeta tarjeta--destacada"><div class="etiqueta">Ambientación</div><div class="titulo-tarjeta">${esc(t.ambientacion)}</div></section>
    ${reto}
    ${t.desafio ? `<section class="tarjeta"><div class="etiqueta">Desafío voluntario</div><p>${esc(t.desafio)}</p><p class="pequeno tenue">Voluntario y sin clasificación pública.</p>
      <button type="button" class="boton boton--secundario" data-accion="participar-desafio" ${retoSemana ? 'disabled' : ''}>${retoSemana ? 'Esta semana ya has participado' : 'Participar esta semana'}</button></section>` : ''}
    ${(t.desafiosAlumnado || []).length ? `<section class="tarjeta"><div class="etiqueta">Retos que ha propuesto el grupo</div><ul class="lista-limpia pequeno">${t.desafiosAlumnado.map((d) => `<li>«${esc(d.texto)}»</li>`).join('')}</ul><p class="pequeno tenue">Los ha aprobado tu docente para esta temporada.</p></section>` : ''}
    ${t.secundarias?.length ? `<section class="tarjeta"><div class="etiqueta">Misiones secundarias</div>
      ${t.secundarias.map((s, i) => `<button type="button" class="chip" style="text-align:left;border-radius:12px;padding:10px 12px" data-accion="secundaria" data-id="${i}" aria-pressed="${elegidas.includes(i)}">${esc(s)}</button>`).join('')}</section>` : ''}
    <section class="tarjeta tarjeta--punteada"><div class="etiqueta">Propón un reto</div>
      <div class="campo"><label for="prop-reto">Tu propuesta puede ser el reto de la próxima temporada</label><textarea id="prop-reto" data-cambio="borrador" data-campo="reto">${esc(ctx.app.ui.borradores?.reto || '')}</textarea></div>
      <button type="button" class="boton boton--secundario" data-accion="proponer-reto">Enviar la propuesta</button>
      ${(ctx.alumno.propuestas || []).filter((p) => p.tipo === 'reto').map((p) => `<p class="pequeno tenue">Enviada: «${esc(p.texto)}»</p>`).join('')}</section>`;
}

export function vistaItinerario(ctx) {
  const rep = ctx.curso.repertorio || {};
  const tarjetas = ctx.curso.calendario.trimestres.map((t) => {
    const r = rep[t.id];
    if (!r) return '';
    const opciones = [r.obra, ...(r.alternativas || [])];
    const elegida = ctx.alumno.itinerario?.[t.id] ?? 0;
    const editable = ctx.trimestre.id === t.id && ctx.semana?.numero === 1 || ctx.estado.modo === 'demo';
    return `<section class="tarjeta ${ctx.trimestre.id === t.id ? '' : 'tarjeta--punteada'}"><div class="etiqueta">${esc(t.nombre)} · «${esc(t.titulo)}»</div>
      <fieldset style="border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:6px"><legend class="pequeno" style="padding:0;margin-bottom:4px"><b>Obra</b></legend>
      ${opciones.map((o, i) => `<label class="fila pequeno" style="justify-content:flex-start"><input type="radio" name="obra-${t.id}" data-cambio="itinerario" data-trimestre="${t.id}" value="${i}" ${elegida === i ? 'checked' : ''} ${editable ? '' : 'disabled'}><span>${esc(o)}${i === 0 ? ' <span class="tenue">(propuesta)</span>' : ''}</span></label>`).join('')}
      </fieldset>
      <p class="pequeno"><b>Estudios:</b> ${esc((r.estudios || []).join('; '))}</p>
      <p class="pequeno"><b>Escalas:</b> ${esc(r.escalas || '')}</p>
      ${r.arco ? `<p class="pequeno"><b>Arco:</b> ${esc(r.arco)}</p>` : ''}</section>`;
  }).join('');
  return `${cabecera({ titulo: 'Itinerario del curso', sub: 'Obras, estudios y escalas de cada trimestre', volver: { href: '#/alumno/ajustes', texto: 'Ajustes' } })}
    <p class="pequeno tenue">Antes de empezar cada trimestre eliges la obra con tu docente. Si cambias de obra, tu docente puede ajustar los estudios.</p>
    ${tarjetas}`;
}

function origenHexad(ctx) {
  const a = ctx.alumno;
  if (a.hexadOrigen === 'cuestionario') return `<p class="pequeno tenue">Según tu cuestionario${a.hexadFecha ? ` del ${fechaCorta(a.hexadFecha)}` : ''}. <a href="#/alumno/hexad">Ver el resultado</a></p>`;
  if (a.hexadOrigen === 'docente') return '<p class="pequeno tenue">Lo ha anotado tu docente a partir del cuestionario Hexad.</p>';
  if (ctx.estado.modo === 'real') return '<p class="pequeno tenue">Provisional: falta el cuestionario.</p><a class="boton boton--secundario" href="#/alumno/hexad">Responder el cuestionario</a>';
  return '<p class="pequeno tenue">En la prueba real, el tipo sale del cuestionario Hexad. Todos los elementos están disponibles para todo el alumnado. <a href="#/alumno/hexad">Ver el cuestionario</a></p>';
}

function tarjetaPruebaReal(ctx) {
  const a = ctx.alumno;
  return `<section class="tarjeta pila"><div class="etiqueta">Prueba real</div>
    <p class="pequeno">Tus datos están solo en este dispositivo. Cada semana envías un resumen a tu docente y cargas su respuesta.</p>
    <a class="boton" href="#/alumno/enviar">Resumen para tu docente</a>
    <div class="fila pequeno"><span>Última respuesta de tu docente</span><b>${a.ultimaRespuesta ? fechaCorta(a.ultimaRespuesta) : 'ninguna todavía'}</b></div>
    <div class="fila pequeno"><span>Curso</span><b>${esc(ctx.curso.nombre)}</b></div>
    <div class="campo"><label for="archivo-curso">Cargar una versión nueva del curso</label><input id="archivo-curso" type="file" accept="application/json,.json" data-cambio="archivo-curso"></div>
    <p class="pequeno tenue">Si tu docente cambia el curso, te pasará el archivo nuevo. Las grabaciones van por el Classroom o el Drive del centro, no por Violingo.</p>
    <div class="botones botones--apilar"><button type="button" class="boton boton--secundario" data-accion="exportar-copia">Descargar una copia de seguridad</button>
      <button type="button" class="boton boton--secundario" data-accion="prueba-salir">Salir de la prueba real</button></div>
  </section>`;
}

export function vistaAjustes(ctx) {
  const a = ctx.alumno;
  const orden = ordenHexad(a.hexad);
  const max = Math.max(...orden.map((t) => t.puntos), 1);
  const cursos = Object.values(ctx.app.cursos);
  const alumnos = Object.values(ctx.estado.alumnos);
  return `${cabecera({ titulo: 'Ajustes', sub: `${a.codigo} · ${esc(ctx.curso.nombre)}` })}
    <section class="tarjeta"><div class="etiqueta">Perfil</div>
      <div class="fila pequeno"><span>Código</span><b>${esc(a.codigo)}</b></div>
      <div class="fila pequeno"><span>Edad</span><b>${a.edad} años · franja ${esc(ctx.p.franja.nombre)}</b></div>
      <div class="fila pequeno"><span>Tiempo diario</span><b>cuenta desde ${ctx.p.tiempo.umbral} min · tope ${ctx.p.tiempo.tope}</b></div>
      <a class="pequeno" href="#/alumno/itinerario">Ver el itinerario del curso</a>
    </section>
    ${ctx.p.franja.modoEstudio ? `<section class="tarjeta"><div class="etiqueta">Interfaz</div>
      <label class="interruptor"><span>Modo estudio<br><span class="pequeno tenue">Sin estética de juego; los puntos y el rango funcionan igual</span></span><input type="checkbox" data-cambio="modo-estudio" ${a.ajustes?.modoEstudio ? 'checked' : ''}></label>
      ${a.ajustes?.modoEstudio ? `<label class="interruptor"><span>Ocultar el taller y el estuche</span><input type="checkbox" data-cambio="ocultar-taller" ${a.ajustes?.ocultarTaller ? 'checked' : ''}></label>` : ''}
    </section>` : ''}
    <section class="tarjeta"><div class="etiqueta">Tu tipo de jugador (Hexad)</div>
      ${orden.map((t, i) => `<div class="pila" style="gap:4px"><div class="fila pequeno"><span>${i === 0 ? '<b>' : ''}${esc(t.nombre)}${i === 0 ? '</b> · ordena tu inicio' : i === 1 ? ' · añade una tarjeta' : ''}</span><span class="tenue">${t.puntos.toFixed(1)}</span></div>${barra((t.puntos / max) * 100, { etiqueta: t.nombre })}</div>`).join('')}
      ${origenHexad(ctx)}
    </section>
    <section class="tarjeta tarjeta--familia"><div class="etiqueta etiqueta--ambar">Para la familia</div>
      <p class="pequeno">La familia usa esta misma aplicación: puede leer el resumen de cada semana, escuchar la grabación y activar el modo pausa.</p>
      <div class="botones"><a class="boton boton--ambar" href="#/familia/resumen">Resumen semanal</a><a class="boton boton--secundario boton--ambar-borde" href="#/familia/pausa">Modo pausa</a></div>
    </section>
    ${ctx.estado.modo === 'real' ? tarjetaPruebaReal(ctx) : `<section class="tarjeta tarjeta--punteada"><div class="etiqueta">Prueba real</div>
      <p class="pequeno">Para probar Violingo con un alumno de verdad, sin cuentas: cada dispositivo guarda sus datos y cada semana se pasan un código por Classroom o por el correo del centro.</p>
      <div class="botones"><a class="boton" href="#/prueba/inicio">Preparar la prueba real</a><a class="boton boton--secundario" href="#/alumno/enviar">Ver un resumen de ejemplo</a></div></section>`}
    ${ctx.estado.modo === 'real' ? '' : `<section class="tarjeta"><div class="etiqueta">Cursos y alumnado de demostración</div>
      ${alumnos.length > 1 ? `<div class="campo"><label for="alumno-activo">Alumno activo</label><select id="alumno-activo" data-cambio="alumno-activo">${alumnos.map((x) => `<option value="${esc(x.codigo)}" ${x.codigo === a.codigo ? 'selected' : ''}>${esc(x.codigo)} · ${esc(ctx.app.cursos[x.curso]?.nombre || x.curso)}</option>`).join('')}</select></div>` : ''}
      <ul class="lista-limpia pequeno">${cursos.map((c) => `<li>${esc(c.nombre)}${c.publico ? ' <span class="tenue">(público, ficticio)</span>' : ' <span class="tenue">(privado, solo en este navegador)</span>'}</li>`).join('')}</ul>
      <div class="campo"><label for="archivo-curso">Cargar un archivo de curso (.json)</label><input id="archivo-curso" type="file" accept="application/json,.json" data-cambio="archivo-curso"></div>
      <p class="pequeno tenue">El archivo se guarda solo en este navegador. No se sube a ningún servidor.</p>
    </section>
    <button type="button" class="boton boton--secundario boton--bloque" data-accion="borrar-datos">Borrar los datos de este navegador</button>`}
    <p class="pie">Violingo · prototipo · © 2026 Albert Grimalt Oliver. Todos los derechos reservados.</p>`;
}
