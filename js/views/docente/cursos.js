// Docente: cursos (archivos con los once elementos de la plantilla) y editor de cada elemento.
import { esc, chip } from '../../ui/componentes.js';
import { iconoInsignia, GLIFOS_DISPONIBLES } from '../../ui/iconos.js';
import { FRANJAS } from '../../engine/parametros.js';
import { semanasDeTrimestre } from '../../engine/calendario.js';
import { NIVELES_LIGA } from '../../data/liga.js';
import { nombreTipo, tiposInicio } from '../../data/hexad.js';
import { revisarCurso } from '../../estado.js';
import { cabeceraDocente } from './comun.js';
import { LETRAS_HEXAD } from '../prueba.js';

export const ELEMENTOS = [
  ['identificacion', 'Identificación'], ['franja', 'Franja de edad'], ['calendario', 'Calendario'], ['uds', 'Unidades didácticas'],
  ['rubrica', 'Rúbrica'], ['minimos', 'Mínimos exigibles'], ['repertorio', 'Repertorio e itinerario'], ['temporadas', 'Temporadas'],
  ['misiones', 'Banco de misiones'], ['liga', 'Liga Histórica e insignias'], ['alumnado', 'Alumnado'],
];

const CLAVES = {
  identificacion: ['nombre', 'identificacion'], franja: ['franjaEdad'], calendario: ['calendario'], uds: ['uds'], rubrica: ['rubrica'],
  minimos: ['minimos'], repertorio: ['repertorio'], temporadas: ['temporadas'], misiones: ['misiones'], liga: ['liga', 'insignias'], alumnado: ['alumnado'],
};

export function clavesElemento(id) {
  return CLAVES[id] || [];
}

function alumnosDelCurso(ctx, curso) {
  return Object.values(ctx.estado.alumnos).filter((a) => a.curso === curso.id).sort((x, y) => x.codigo.localeCompare(y.codigo));
}

export function resumenElemento(ctx, curso, id) {
  const ident = curso.identificacion || {};
  const criterios = (curso.rubrica?.bloques || []).reduce((t, b) => t + b.criterios.length, 0);
  switch (id) {
    case 'identificacion': return `${ident.ensenanza || '—'}, ${ident.curso || '—'}.º, ${(ident.instrumento || '').toLowerCase()}`;
    case 'franja': return FRANJAS[curso.franjaEdad]?.nombre || '—';
    case 'calendario': return `${curso.calendario.trimestres.length} trimestres de ${curso.calendario.trimestres.map((t) => t.semanas).join(', ')} semanas`;
    case 'uds': return `${(curso.uds || []).length}`;
    case 'rubrica': return `${(curso.rubrica?.bloques || []).length} bloques, ${criterios} criterios`;
    case 'minimos': return `${(curso.minimos || []).length}, como insignias`;
    case 'repertorio': return Object.values(curso.repertorio || {}).map((r) => String(r.obra || '').split(',')[0]).filter(Boolean).join(', ') || '—';
    case 'temporadas': return `${(curso.temporadas || []).length} en total`;
    case 'misiones': return `${(curso.misiones || []).length} en el banco`;
    case 'liga': {
      const n = Object.keys(curso.liga?.niveles || {}).map(Number).sort((a, b) => a - b);
      return `${n.length ? `niveles ${n[0]} a ${n[n.length - 1]}` : 'sin niveles'} · ${(curso.insignias || []).length} insignias`;
    }
    case 'alumnado': return alumnosDelCurso(ctx, curso).map((a) => a.codigo).join(', ') || '—';
    default: return '';
  }
}

// ---------- Lista de cursos ----------

function tarjetaCurso(ctx, curso) {
  const avisos = revisarCurso(curso);
  return `<section class="tarjeta curso-tarjeta">
    <div class="fila fila--arriba"><div><div class="titulo-tarjeta">${esc(curso.nombre)}</div>
      <span class="pequeno tenue">${curso.publico ? 'Ficticio, el del repositorio público' : 'Archivo privado: solo en este navegador'}</span></div>
      <div class="chips">${curso.publico ? chip('Público', 'gris') : chip('Privado', 'teal')}${curso.editado ? chip('Editado aquí', 'ambar') : ''}</div></div>
    <ol class="elementos">${ELEMENTOS.map(([id, nombre], i) => `<li><a href="#/docente/cursos/${esc(curso.id)}/${id}"><span class="elementos__n">${i + 1}</span><span><b>${nombre}</b><br><span class="tenue">${esc(resumenElemento(ctx, curso, id))}</span></span></a></li>`).join('')}</ol>
    ${avisos.length ? `<details class="desplegable"><summary>${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'} de coherencia</summary><ul class="pequeno">${avisos.slice(0, 40).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '<p class="pequeno tenue">Sin avisos de coherencia.</p>'}
    <div class="botones-linea">
      <a class="boton boton--teal" href="#/docente/cursos/${esc(curso.id)}/identificacion">Editar</a>
      <button type="button" class="boton boton--secundario boton--teal-borde" data-accion="curso-exportar" data-curso="${esc(curso.id)}">Exportar el archivo</button>
      <button type="button" class="boton boton--claro" data-accion="curso-duplicar" data-curso="${esc(curso.id)}">Duplicar para otro curso</button>
      ${curso.publico && curso.editado ? `<button type="button" class="boton boton--claro" data-accion="curso-restaurar" data-curso="${esc(curso.id)}">Restaurar el original</button>` : ''}
      ${!curso.publico ? `<button type="button" class="boton boton--claro" data-accion="curso-quitar-navegador" data-curso="${esc(curso.id)}">Quitar de este navegador</button>` : ''}
    </div>
  </section>`;
}

function listaCursos(ctx) {
  const cursos = Object.values(ctx.cursos).sort((a, b) => Number(!!a.publico) - Number(!!b.publico));
  return `${cabeceraDocente({
    titulo: 'Cursos',
    sub: 'Cada curso es un archivo con los once elementos de la plantilla. Los parámetros se ajustan por curso y, los de tiempo, por alumno.',
    derecha: '<a class="boton boton--secundario boton--teal-borde" href="#/docente/parametros">Panel de parámetros</a>',
  })}
    ${cursos.map((c) => tarjetaCurso(ctx, c)).join('')}
    <section class="tarjeta">
      <span class="etiqueta etiqueta--teal">Añadir un curso</span>
      <div class="campo"><label for="archivo-curso-docente">Cargar un archivo de curso (.json)</label><input id="archivo-curso-docente" type="file" accept="application/json,.json" data-cambio="archivo-curso"></div>
      <p class="pequeno tenue">El archivo se guarda solo en este navegador; no se sube a ningún servidor. Los cursos con tu programación no van al repositorio público.</p>
      <button type="button" class="boton boton--claro" data-accion="curso-nuevo">Crear un curso en blanco</button>
    </section>`;
}

// ---------- Campos del editor ----------

function attrs(curso, ruta, extra = '') {
  return `data-curso="${esc(curso.id)}" data-ruta="${esc(ruta)}" ${extra}`;
}

function idCampo(ruta) {
  return `ed-${ruta.replace(/[^a-zA-Z0-9]+/g, '-')}`;
}

function campoTexto(curso, ruta, etiqueta, valor, { largo = false, tipo = 'text', ayuda = '' } = {}) {
  const id = idCampo(ruta);
  const control = largo
    ? `<textarea id="${id}" data-cambio="curso-campo" ${attrs(curso, ruta)}>${esc(valor ?? '')}</textarea>`
    : `<input id="${id}" type="${tipo}" value="${esc(valor ?? '')}" data-cambio="curso-campo" ${attrs(curso, ruta, tipo === 'number' ? 'data-tipo="numero"' : '')}>`;
  return `<div class="campo"><label for="${id}">${esc(etiqueta)}</label>${control}${ayuda ? `<span class="pequeno tenue">${esc(ayuda)}</span>` : ''}</div>`;
}

function campoLineas(curso, ruta, etiqueta, lista, ayuda = 'Uno por línea.') {
  const id = idCampo(ruta);
  return `<div class="campo"><label for="${id}">${esc(etiqueta)}</label><textarea id="${id}" data-cambio="curso-campo" ${attrs(curso, ruta, 'data-tipo="lineas"')}>${esc((lista || []).join('\n'))}</textarea><span class="pequeno tenue">${esc(ayuda)}</span></div>`;
}

function campoSelect(curso, ruta, etiqueta, valor, opciones) {
  const id = idCampo(ruta);
  return `<div class="campo"><label for="${id}">${esc(etiqueta)}</label><select id="${id}" data-cambio="curso-campo" ${attrs(curso, ruta)}>${opciones.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valor ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
}

function checks(curso, ruta, etiqueta, opciones, seleccion = [], { max = 0 } = {}) {
  const lleno = max && seleccion.length >= max;
  return `<fieldset class="grupo-checks"><legend>${esc(etiqueta)}${max ? ` · ${seleccion.length} de ${max}` : ''}</legend>${opciones.map(([v, t]) => {
    const marcado = seleccion.includes(v);
    return `<label class="check ${lleno && !marcado ? 'check--off' : ''}"><input type="checkbox" data-cambio="curso-check" ${attrs(curso, ruta, `data-valor="${esc(v)}" ${max ? `data-max="${max}"` : ''}`)} ${marcado ? 'checked' : ''} ${lleno && !marcado ? 'disabled' : ''}> ${esc(t)}</label>`;
  }).join('')}</fieldset>`;
}

function botonQuitar(curso, ruta, i, texto, confirmar = false, etiqueta = 'Quitar') {
  return `<button type="button" class="boton boton--claro boton--mini" data-accion="curso-quitar" ${attrs(curso, ruta, `data-i="${i}" ${confirmar ? `data-confirmar="${esc(texto)}"` : ''}`)}>${esc(etiqueta)}</button>`;
}

function botonAnadir(curso, ruta, plantilla, texto, extra = '') {
  return `<button type="button" class="boton boton--secundario boton--teal-borde boton--mini" data-accion="curso-anadir" ${attrs(curso, ruta, `data-plantilla="${plantilla}" ${extra}`)}>${esc(texto)}</button>`;
}

const ETIQUETAS = {
  objetivos: 'Objetivos', criteriosEvaluacion: 'Criterios de evaluación', competencias: 'Competencias', procedimientos: 'Procedimientos de evaluación',
  instrumentos: 'Instrumentos de evaluación', intervenciones: 'Intervenciones', resumen: 'Resumen de los contenidos', contenidos: 'Contenidos',
  obra: 'Obra', alternativas: 'Alternativas', estudios: 'Estudios', escalas: 'Escalas', arco: 'Arco', dobles: 'Dobles cuerdas',
};

// Campos genéricos para claves que el formulario no conoce: textos, listas de textos y, si no, JSON.
function camposGenericos(curso, base, objeto, omitir) {
  return Object.entries(objeto || {}).filter(([k]) => !omitir.includes(k)).map(([k, v]) => {
    const ruta = `${base}.${k}`;
    const etiqueta = ETIQUETAS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
    if (typeof v === 'string') return campoTexto(curso, ruta, etiqueta, v, { largo: v.length > 60 || k === 'contenidos' });
    if (typeof v === 'number') return campoTexto(curso, ruta, etiqueta, v, { tipo: 'number' });
    if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return campoLineas(curso, ruta, etiqueta, v);
    const id = idCampo(ruta);
    return `<div class="campo"><label for="${id}">${esc(etiqueta)} (JSON)</label><textarea id="${id}" class="codigo" data-cambio="curso-campo" ${attrs(curso, ruta, 'data-tipo="json"')}>${esc(JSON.stringify(v, null, 2))}</textarea></div>`;
  }).join('');
}

// ---------- Formularios de cada elemento ----------

function formIdentificacion(curso) {
  const id = curso.identificacion || {};
  return `<div class="rejilla-2">
    ${campoTexto(curso, 'nombre', 'Nombre del curso', curso.nombre)}
    ${campoTexto(curso, 'identificacion.instrumento', 'Instrumento', id.instrumento)}
    ${campoSelect(curso, 'identificacion.ensenanza', 'Enseñanza', id.ensenanza, [['EE', 'Elementales (EE)'], ['EP', 'Profesionales (EP)']])}
    ${campoSelect(curso, 'identificacion.curso', 'Curso', id.curso, [1, 2, 3, 4, 5, 6].map((n) => [n, `${n}.º`]))}
    ${campoTexto(curso, 'identificacion.anyoAcademico', 'Año académico', id.anyoAcademico)}
    ${campoTexto(curso, 'identificacion.docente', 'Docente', id.docente)}
  </div>
  <p class="pequeno tenue">Identificador del archivo: <code>${esc(curso.id)}</code>. En profesionales, el curso fija el umbral y el tope de tiempo (25 y 100 minutos en 1.º y 2.º; 30 y 120 en 3.º y 4.º; 40 y 150 en 5.º y 6.º).</p>`;
}

function formFranja(curso) {
  return `${campoSelect(curso, 'franjaEdad', 'Franja de edad por defecto', curso.franjaEdad, Object.entries(FRANJAS).map(([k, f]) => [k, f.nombre]))}
    <div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col"></th>${Object.values(FRANJAS).map((f) => `<th scope="col">${esc(f.nombre)}</th>`).join('')}</tr></thead><tbody>
      <tr><th scope="row">Umbral y tope</th>${Object.values(FRANJAS).map((f) => `<td>${f.umbral} y ${f.tope} min</td>`).join('')}</tr>
      <tr><th scope="row">Bloque y sesión larga</th>${Object.values(FRANJAS).map((f) => `<td>${f.bloque} y ${f.sesionLarga} min</td>`).join('')}</tr>
      <tr><th scope="row">Objetivos por misión</th>${Object.values(FRANJAS).map((f) => `<td>${f.objetivosMision}</td>`).join('')}</tr>
      <tr><th scope="row">La familia confirma</th>${Object.values(FRANJAS).map((f) => `<td>${f.familiaConfirma ? 'sí' : 'no'}</td>`).join('')}</tr>
    </tbody></table></div>
    <p class="pequeno tenue">Cada alumno usa la franja de su edad; esta es la del curso cuando no se sabe la edad.</p>`;
}

function formCalendario(curso) {
  const ts = curso.calendario.trimestres;
  return `${campoSelect(curso, 'calendario.diaClase', 'Día de clase', curso.calendario.diaClase || 'lunes', ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'].map((d) => [d, d]))}
    ${ts.map((t, i) => `<details class="desplegable desplegable--item" data-clave="calendario.trimestres.${i}" ${i === 0 ? 'open' : ''}><summary><b>${esc(t.nombre || t.id)}</b> · ${t.semanas} semanas desde el ${esc(t.inicio)}</summary>
      <div class="rejilla-2">
        ${campoTexto(curso, `calendario.trimestres.${i}.nombre`, 'Nombre', t.nombre)}
        ${campoTexto(curso, `calendario.trimestres.${i}.titulo`, 'Título', t.titulo)}
        ${campoTexto(curso, `calendario.trimestres.${i}.inicio`, 'Primer día', t.inicio, { tipo: 'date' })}
        ${campoTexto(curso, `calendario.trimestres.${i}.semanas`, 'Semanas', t.semanas, { tipo: 'number' })}
        ${campoTexto(curso, `calendario.trimestres.${i}.semanaControl`, 'Semana del control', t.semanaControl, { tipo: 'number' })}
        ${campoTexto(curso, `calendario.trimestres.${i}.semanaAudicion`, 'Semana de la audición', t.semanaAudicion, { tipo: 'number' })}
      </div><p class="pequeno tenue">Identificador: ${esc(t.id)}. Las misiones y las temporadas se enlazan con él.</p></details>`).join('')}`;
}

function formUds(curso) {
  const ts = curso.calendario.trimestres;
  const criterios = (curso.rubrica?.bloques || []).flatMap((b) => b.criterios.map((c) => [c.id, `${c.codigo} · ${c.corto || c.nombre}`]));
  return `${(curso.uds || []).map((u, i) => `<details class="desplegable desplegable--item" data-clave="uds.${i}"><summary><b>${esc(u.id)}</b> · ${esc(u.titulo || 'Sin título')}</summary>
      <div class="rejilla-2">${campoTexto(curso, `uds.${i}.titulo`, 'Título', u.titulo)}${campoTexto(curso, `uds.${i}.tipo`, 'Tipo', u.tipo)}</div>
      <div class="rejilla-3">${ts.map((t) => campoSelect(curso, `uds.${i}.trimestres.${t.id}`, t.nombre, u.trimestres?.[t.id] || '', [['', '—'], ['principal', 'Principal'], ['seguimiento', 'Seguimiento']])).join('')}</div>
      ${Array.isArray(u.criterios) ? checks(curso, `uds.${i}.criterios`, 'Criterios de la rúbrica', criterios, u.criterios) : ''}
      ${camposGenericos(curso, `uds.${i}`, u, ['id', 'titulo', 'tipo', 'trimestres', 'criterios', 'original'])}
      ${u.original ? `<p class="pequeno tenue">El texto completo de la ficha se consulta en <a href="#/docente/programacion/mapa/${esc(u.id)}">Programación</a>.</p>` : ''}
      ${botonQuitar(curso, 'uds', i, `la ${u.id}`, true)}</details>`).join('')}
    ${botonAnadir(curso, 'uds', 'ud', 'Añadir una UD')}`;
}

function formRubrica(curso) {
  const r = curso.rubrica;
  const suma = r.bloques.reduce((t, b) => t + (Number(b.peso) || 0), 0);
  return `<div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col">Valor</th><th scope="col">Nivel</th><th scope="col">Nota</th></tr></thead><tbody>
      ${r.niveles.map((n, i) => `<tr><th scope="row">${n.valor}</th><td><input aria-label="Nombre del nivel ${n.valor}" type="text" value="${esc(n.nombre)}" data-cambio="curso-campo" ${attrs(curso, `rubrica.niveles.${i}.nombre`)}></td><td><input aria-label="Nota del nivel ${n.valor}" type="text" value="${esc(n.nota || '')}" data-cambio="curso-campo" ${attrs(curso, `rubrica.niveles.${i}.nota`)}></td></tr>`).join('')}
    </tbody></table></div>
    <p class="pequeno ${suma === 100 ? 'tenue' : 'aviso-texto'}">Los pesos de los bloques suman ${suma} %.</p>
    ${r.bloques.map((b, i) => `<details class="desplegable desplegable--item" data-clave="rubrica.bloques.${i}" ${i === 0 ? 'open' : ''}><summary><b>${esc(b.nombre)}</b> · peso ${b.peso ?? '—'} % · ${b.criterios.length} criterios</summary>
      <div class="rejilla-2">${campoTexto(curso, `rubrica.bloques.${i}.nombre`, 'Nombre del bloque', b.nombre)}${campoTexto(curso, `rubrica.bloques.${i}.peso`, 'Peso (%)', b.peso, { tipo: 'number' })}</div>
      ${b.criterios.map((c, j) => {
        const base = `rubrica.bloques.${i}.criterios.${j}`;
        const faltan = [4, 3, 2, 1].filter((n) => !(c.descriptores?.[n] || '').trim()).length;
        return `<details class="desplegable desplegable--criterio" data-clave="${base}"><summary>${esc(c.codigo)} · ${esc(c.nombre)}${faltan ? ` <span class="chip chip--ambar">faltan ${faltan} descriptores</span>` : ''}</summary>
          <div class="rejilla-2">${campoTexto(curso, `${base}.codigo`, 'Código', c.codigo)}${campoTexto(curso, `${base}.nombre`, 'Nombre', c.nombre)}${campoTexto(curso, `${base}.corto`, 'Nombre corto', c.corto)}${campoTexto(curso, `${base}.peso`, 'Peso (%)', c.peso, { tipo: 'number' })}</div>
          ${[4, 3, 2, 1].map((n) => campoTexto(curso, `${base}.descriptores.${n}`, `${n} · ${r.niveles.find((x) => x.valor === n)?.nombre || ''}`, c.descriptores?.[n], { largo: true })).join('')}
          <p class="pequeno tenue">Identificador: ${esc(c.id)} (las misiones y las UD lo usan).</p>
          ${botonQuitar(curso, `rubrica.bloques.${i}.criterios`, j, `el criterio ${c.codigo}`, true)}</details>`;
      }).join('')}
      <div class="botones-linea">${botonAnadir(curso, `rubrica.bloques.${i}.criterios`, 'criterio', 'Añadir un criterio')}${botonQuitar(curso, 'rubrica.bloques', i, `el bloque «${b.nombre}» y sus criterios`, true, 'Quitar el bloque')}</div>
    </details>`).join('')}
    ${botonAnadir(curso, 'rubrica.bloques', 'bloque', 'Añadir un bloque')}`;
}

function formMinimos(curso) {
  const insignias = (curso.insignias || []).map((i) => [i.id, i.nombre]);
  return `${(curso.minimos || []).map((m, i) => `<details class="desplegable desplegable--item" data-clave="minimos.${i}"><summary><b>${esc(m.id)}</b> · ${esc(m.texto)}</summary>
      <div class="rejilla-2">${campoTexto(curso, `minimos.${i}.texto`, 'Mínimo', m.texto)}${campoTexto(curso, `minimos.${i}.detalle`, 'Detalle', m.detalle)}
      ${campoSelect(curso, `minimos.${i}.tipo`, 'Cómo se comprueba', m.tipo || 'insignias', [['insignias', 'Con insignias'], ['rubrica', 'Con la rúbrica']])}
      ${campoTexto(curso, `minimos.${i}.requeridas`, 'Insignias necesarias', m.requeridas, { tipo: 'number' })}</div>
      ${m.tipo === 'rubrica' ? '' : checks(curso, `minimos.${i}.insignias`, 'Insignias que cuentan', insignias, m.insignias || [])}
      ${botonQuitar(curso, 'minimos', i, `el mínimo ${m.id}`, true)}</details>`).join('')}
    ${botonAnadir(curso, 'minimos', 'minimo', 'Añadir un mínimo')}`;
}

function formRepertorio(curso) {
  const rep = curso.repertorio || {};
  return curso.calendario.trimestres.map((t) => {
    const r = rep[t.id];
    if (!r) return `<section class="tarjeta tarjeta--punteada"><b>${esc(t.nombre)}</b>${botonAnadir(curso, `repertorio.${t.id}`, 'repertorio', 'Añadir el repertorio del trimestre')}</section>`;
    return `<details class="desplegable desplegable--item" data-clave="repertorio.${t.id}"><summary><b>${esc(t.nombre)}</b> · ${esc(String(r.obra || '').split(',')[0] || 'sin obra')}</summary>
      ${camposGenericos(curso, `repertorio.${t.id}`, r, [])}</details>`;
  }).join('');
}

function formTemporadas(curso) {
  const lista = curso.temporadas || [];
  return curso.calendario.trimestres.map((t) => `<h3 class="subtitulo">${esc(t.nombre)}</h3>
    ${lista.map((x, i) => [x, i]).filter(([x]) => x.trimestre === t.id).map(([x, i]) => `<details class="desplegable desplegable--item" data-clave="temporadas.${i}"><summary><b>${esc(x.nombre)}</b> · semanas ${x.semanas?.[0]}–${x.semanas?.[1]}</summary>
      <div class="rejilla-2">${campoTexto(curso, `temporadas.${i}.nombre`, 'Nombre', x.nombre)}${campoTexto(curso, `temporadas.${i}.ambientacion`, 'Ambientación', x.ambientacion)}
      ${campoTexto(curso, `temporadas.${i}.semanas.0`, 'Desde la semana', x.semanas?.[0], { tipo: 'number' })}${campoTexto(curso, `temporadas.${i}.semanas.1`, 'Hasta la semana', x.semanas?.[1], { tipo: 'number' })}
      ${campoTexto(curso, `temporadas.${i}.reto.nombre`, 'Reto cooperativo', x.reto?.nombre)}${campoTexto(curso, `temporadas.${i}.reto.unidad`, 'Unidad del reto', x.reto?.unidad, { ayuda: 'Por ejemplo: días de estudio, minutos o participantes.' })}
      ${campoTexto(curso, `temporadas.${i}.reto.meta`, 'Meta del reto', x.reto?.meta, { tipo: 'number' })}${campoTexto(curso, `temporadas.${i}.objeto.nombre`, 'Objeto del taller', x.objeto?.nombre)}</div>
      ${campoTexto(curso, `temporadas.${i}.reto.descripcion`, 'Descripción del reto', x.reto?.descripcion, { largo: true })}
      ${campoTexto(curso, `temporadas.${i}.desafio`, 'Desafío', x.desafio, { largo: true })}
      ${campoLineas(curso, `temporadas.${i}.secundarias`, 'Misiones secundarias', x.secundarias)}
      ${(x.desafiosAlumnado || []).length ? `<p class="pequeno"><b>Retos propuestos por el alumnado:</b> ${x.desafiosAlumnado.map((d) => `«${esc(d.texto)}»`).join(' · ')}</p>` : ''}
      ${botonQuitar(curso, 'temporadas', i, `la temporada «${x.nombre}»`, true)}</details>`).join('')}
    ${botonAnadir(curso, 'temporadas', 'temporada', `Añadir una temporada al ${t.nombre}`, `data-trimestre="${t.id}"`)}`).join('');
}

function formMisiones(curso) {
  const criterios = (curso.rubrica?.bloques || []).flatMap((b) => b.criterios.map((c) => [c.id, `${c.codigo} · ${c.corto || c.nombre}`]));
  const uds = (curso.uds || []).map((u) => [u.id, `${u.id} · ${u.titulo}`]);
  const insignias = (curso.insignias || []).filter((i) => i.tipo === 'dominio').map((i) => [i.id, i.nombre]);
  return curso.calendario.trimestres.map((t) => `<h3 class="subtitulo">${esc(t.nombre)}</h3>
    ${semanasDeTrimestre(t).map((s) => {
      const i = (curso.misiones || []).findIndex((m) => m.id === s.clave);
      if (i < 0) return `<div class="fila pequeno banco-vacio"><span>Semana ${s.numero}: sin misión</span>${botonAnadir(curso, 'misiones', 'mision', 'Crear', `data-clave="${s.clave}"`)}</div>`;
      const m = curso.misiones[i];
      const base = `misiones.${i}`;
      return `<details class="desplegable desplegable--item" data-clave="${base}"><summary><b>Semana ${s.numero}</b> · ${esc(m.titulo || 'Sin título')} <span class="tenue pequeno">· ${(m.criterios || []).length} criterios</span></summary>
        ${campoTexto(curso, `${base}.titulo`, 'Título', m.titulo)}
        ${campoLineas(curso, `${base}.objetivos`, 'Objetivos', m.objetivos, 'Uno por línea: dos o tres.')}
        ${campoTexto(curso, `${base}.logradaSi`, 'Lograda si', m.logradaSi, { largo: true })}
        ${checks(curso, `${base}.criterios`, 'Criterios que se valoran', criterios, m.criterios || [], { max: 3 })}
        <details class="desplegable" data-clave="${base}.uds"><summary>Unidades didácticas (${(m.uds || []).length})</summary>${checks(curso, `${base}.uds`, 'Unidades didácticas', uds, m.uds || [])}</details>
        <div class="rejilla-2">${campoTexto(curso, `${base}.minutosDia`, 'Minutos al día', m.minutosDia, { tipo: 'number' })}${campoTexto(curso, `${base}.dias`, 'Días', m.dias, { tipo: 'number' })}</div>
        ${campoTexto(curso, `${base}.estrategia`, 'Estrategia sugerida', m.estrategia, { largo: true })}
        ${campoTexto(curso, `${base}.pregunta`, 'Pregunta para la reflexión', m.pregunta)}
        <details class="desplegable" data-clave="${base}.insignias"><summary>Insignias que trabaja (${(m.insignias || []).length})</summary>${checks(curso, `${base}.insignias`, 'Insignias', insignias, m.insignias || [])}</details>
        ${botonQuitar(curso, 'misiones', i, `la misión de la semana ${s.numero}`, true)}</details>`;
    }).join('')}`).join('');
}

function formLiga(curso) {
  const niveles = curso.liga?.niveles || {};
  const asignadas = new Set(Object.values(niveles).flat());
  const libres = (curso.insignias || []).filter((i) => !asignadas.has(i.id) && i.tipo !== 'hito');
  const nombre = (id) => (curso.insignias || []).find((i) => i.id === id)?.nombre || id;
  return `${campoSelect(curso, 'liga.nivelInicial', 'Nivel de la Liga al empezar el curso', curso.liga?.nivelInicial ?? 1, NIVELES_LIGA.map((n) => [n.n, `${n.n} · ${n.nombre}`]))}
    <p class="pequeno tenue">Los niveles anteriores quedan reconocidos al dar de alta al alumno.</p>
    <div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col">Nivel</th><th scope="col">Insignias del nivel</th></tr></thead><tbody>
      ${NIVELES_LIGA.map((n) => {
        const ids = niveles[n.n] || [];
        return `<tr><th scope="row">${n.n} · ${esc(n.nombre)}<br><span class="tenue pequeno">${esc(n.hito)}</span></th><td><div class="chips">${ids.map((id) => `<span class="chip">${esc(nombre(id))} <button type="button" class="chip__quitar" aria-label="Quitar ${esc(nombre(id))} del nivel ${n.n}" data-accion="liga-quitar" data-curso="${esc(curso.id)}" data-nivel="${n.n}" data-id="${esc(id)}">×</button></span>`).join('')}</div>
          ${libres.length ? `<select aria-label="Añadir una insignia al nivel ${n.n}" data-cambio="liga-anadir" data-curso="${esc(curso.id)}" data-nivel="${n.n}"><option value="">Añadir…</option>${libres.map((i) => `<option value="${esc(i.id)}">${esc(i.nombre)}</option>`).join('')}</select>` : ''}</td></tr>`;
      }).join('')}
    </tbody></table></div>
    <h3 class="subtitulo">Insignias del curso</h3>
    ${(curso.insignias || []).map((ins, i) => `<details class="desplegable desplegable--item" data-clave="insignias.${i}"><summary class="fila" style="justify-content:flex-start">${iconoInsignia({ ...ins, obtenida: true }, { tam: 32 })} <b>${esc(ins.nombre)}</b> <span class="tenue pequeno">· ${esc(ins.tipo)}</span></summary>
      <div class="rejilla-2">${campoTexto(curso, `insignias.${i}.nombre`, 'Nombre', ins.nombre)}
      ${campoSelect(curso, `insignias.${i}.tipo`, 'Tipo', ins.tipo, [['dominio', 'Dominio'], ['hito', 'Hito (audición, control…)']])}
      ${campoSelect(curso, `insignias.${i}.icono`, 'Icono', ins.icono, GLIFOS_DISPONIBLES.map((g) => [g, g]))}</div>
      ${campoTexto(curso, `insignias.${i}.descripcion`, 'Descripción', ins.descripcion, { largo: true })}
      <p class="pequeno tenue">Identificador: ${esc(ins.id)}</p>
      ${botonQuitar(curso, 'insignias', i, `la insignia «${ins.nombre}»`, true)}</details>`).join('')}
    ${botonAnadir(curso, 'insignias', 'insignia', 'Añadir una insignia')}`;
}

function formAlumnado(ctx, curso) {
  const alumnos = alumnosDelCurso(ctx, curso);
  return `<p class="pequeno tenue">Solo códigos, nunca nombres. En la demostración, los alumnos marcados como ficticios traen historial inventado; los que añades empiezan de cero.</p>
    <div class="tabla-scroll"><table class="tabla tabla--compacta"><thead><tr><th scope="col">Código</th><th scope="col">Edad</th><th scope="col">Tipo de jugador</th><th scope="col"></th><th scope="col"><span class="oculto-visual">Acciones</span></th></tr></thead><tbody>
      ${alumnos.map((a) => `<tr><th scope="row"><a href="#/docente/alumno/${esc(a.codigo)}">${esc(a.codigo)}</a></th><td>${a.edad}</td><td>${esc(nombreTipo(tiposInicio(a.hexad).principal))}</td><td>${a.demo ? chip('ficticio', 'gris') : ''}</td>
        <td><button type="button" class="boton boton--claro boton--mini" data-accion="alumno-quitar" data-codigo="${esc(a.codigo)}">Quitar</button></td></tr>`).join('')}
    </tbody></table></div>
    <div class="rejilla-3 alta-alumno">
      <div class="campo"><label for="nuevo-codigo">Código</label><input id="nuevo-codigo" type="text" placeholder="${esc(`${curso.identificacion?.curso || ''}${curso.identificacion?.ensenanza || ''}07`)}" maxlength="12"></div>
      <div class="campo"><label for="nuevo-edad">Edad</label><input id="nuevo-edad" type="number" min="6" max="25" value="14"></div>
      <div class="campo"><span class="etiqueta">&nbsp;</span><button type="button" class="boton boton--teal" data-accion="alumno-anadir" data-curso="${esc(curso.id)}">Dar de alta</button></div>
    </div>
    ${formHexad(curso)}`;
}

// Cuestionario Hexad opcional: Violingo no trae las frases; el docente las copia de la versión que use.
function formHexad(curso) {
  const hx = curso.cuestionarioHexad;
  const intro = `<h3 class="subtitulo">Cuestionario Hexad (opcional)</h3>
    <p class="pequeno tenue">Violingo no incluye las frases de la escala Hexad, porque es un instrumento publicado. Si puedes usarlo, cópialas aquí de la versión que uses y el alumno lo responderá en su dispositivo. Si no, pásalo en papel o en un formulario del centro y anota las medias en su ficha.</p>`;
  if (!hx?.items?.length) {
    return `${intro}<button type="button" class="boton boton--secundario boton--teal-borde" data-accion="hexad-preparar" data-curso="${esc(curso.id)}">Preparar las 24 frases</button>`;
  }
  const llenas = hx.items.filter((it) => (it.texto || '').trim()).length;
  const grupos = Object.entries(LETRAS_HEXAD).map(([letra, tipo]) => {
    const items = hx.items.map((it, i) => ({ ...it, i })).filter((it) => it.id.startsWith(letra));
    const n = items.filter((it) => (it.texto || '').trim()).length;
    return `<details class="desplegable desplegable--item" data-clave="hexad-${letra}"><summary><b>${esc(nombreTipo(tipo))}</b> <span class="tenue pequeno">· ${letra} · ${n} de ${items.length}</span></summary>
      ${items.map((it) => campoTexto(curso, `cuestionarioHexad.items.${it.i}.texto`, `Frase ${it.id}`, it.texto)).join('')}</details>`;
  }).join('');
  return `${intro}
    ${campoTexto(curso, 'cuestionarioHexad.fuente', 'Fuente: versión y referencia', hx.fuente, { ayuda: 'Aparece al pie del cuestionario.' })}
    <p class="pequeno">${llenas} de ${hx.items.length} frases. El alumno puede responderlo cuando estén las ${hx.items.length}; se le presentan en un orden aleatorio, sin agrupar por tipo.</p>
    ${grupos}`;
}

function formJSON(curso, elemento) {
  const datos = Object.fromEntries(clavesElemento(elemento).map((k) => [k, curso[k]]));
  return `<details class="desplegable" data-clave="json-${elemento}"><summary>Modo avanzado: editar este elemento como JSON</summary>
    <textarea id="json-elemento" class="codigo codigo--alto" aria-label="JSON del elemento">${esc(JSON.stringify(datos, null, 2))}</textarea>
    <button type="button" class="boton boton--secundario boton--teal-borde" data-accion="curso-json" data-curso="${esc(curso.id)}" data-elemento="${elemento}">Aplicar el JSON</button></details>`;
}

function editor(ctx, curso, elemento) {
  const formularios = {
    identificacion: formIdentificacion, franja: formFranja, calendario: formCalendario, uds: formUds, rubrica: formRubrica, minimos: formMinimos,
    repertorio: formRepertorio, temporadas: formTemporadas, misiones: formMisiones, liga: formLiga, alumnado: (c) => formAlumnado(ctx, c),
  };
  const n = ELEMENTOS.findIndex(([id]) => id === elemento);
  return `${cabeceraDocente({
    titulo: `Editar · ${curso.nombre}`,
    sub: `${n + 1}. ${ELEMENTOS[n][1]} · los cambios se guardan solos en este navegador`,
    volver: { href: '#/docente/cursos', texto: 'Cursos' },
    derecha: `<button type="button" class="boton boton--teal" data-accion="curso-exportar" data-curso="${esc(curso.id)}">Exportar el archivo</button>`,
  })}
    <div class="editor">
      <nav class="editor__elementos" aria-label="Elementos del curso">${ELEMENTOS.map(([id, nombre], i) => `<a href="#/docente/cursos/${esc(curso.id)}/${id}" ${id === elemento ? 'aria-current="page"' : ''}><span class="elementos__n">${i + 1}</span>${nombre}</a>`).join('')}</nav>
      <section class="tarjeta editor__formulario">${formularios[elemento](curso)}${elemento === 'alumnado' ? '' : formJSON(curso, elemento)}</section>
    </div>`;
}

export function vistaCursos(ctx) {
  const curso = ctx.ruta.parametro && ctx.cursos[ctx.ruta.parametro];
  if (!curso) return listaCursos(ctx);
  const elemento = ELEMENTOS.some(([id]) => id === ctx.ruta.extra[0]) ? ctx.ruta.extra[0] : 'identificacion';
  return editor(ctx, curso, elemento);
}
