// Acciones de la prueba real: preparar el dispositivo, enviar y cargar códigos, cuestionario Hexad y salir.
import { esc } from '../ui/componentes.js';
import { diaISO, fechaCorta } from '../engine/fechas.js';
import { semanaDelCurso } from '../engine/calendario.js';
import { decodificar, aplicarResumen, aplicarRespuesta } from '../engine/intercambio.js';
import { crearAlumno, estadoDocenteInicial, guardarCurso, borrarEstado } from '../estado.js';
import { MOTIVOS_PAUSA } from '../data/comentarios.js';
import { nombreTipo, ordenHexad } from '../data/hexad.js';
import { borradorPrueba, erroresPrueba, resultadoHexad, LETRAS_HEXAD } from '../views/prueba.js';

// Separa los códigos que vengan juntos en un mismo texto o archivo.
// Admite texto alrededor (un correo, un comentario) y saltos de línea junto a los guiones.
export function trocearCodigos(texto) {
  return String(texto || '').replace(/\s*-\s*/g, '-').match(/VL[GR]1-[0-9A-Z]+(?:-[0-9A-Z]+)+/gi) || [];
}

export function accionesPrueba(api) {
  const { app } = api;

  async function textoDeArchivos(el) {
    const textos = [];
    for (const f of el.files || []) textos.push(await f.text());
    el.value = '';
    return textos.join('\n');
  }

  // ---------- Dispositivo del alumno: cargar la respuesta del docente ----------
  async function cargarRespuesta(texto) {
    const codigos = trocearCodigos(texto);
    let r;
    try {
      r = await decodificar(codigos.find((c) => /^VLR1/i.test(c)) || codigos[0] || texto);
    } catch (e) {
      api.aviso(esc(e.message), { ms: 8000 });
      return false;
    }
    const a = api.alumno();
    if (r.tipo !== 'respuesta') {
      api.aviso('Ese es el código de tu resumen (VLG1). Aquí va la respuesta de tu docente, que empieza por <b>VLR1</b>.', { ms: 8000 });
      return false;
    }
    if (r.codigo !== a.codigo) {
      api.aviso(`Esta respuesta es para <b>${esc(r.codigo)}</b> y tu código es <b>${esc(a.codigo)}</b>.`, { ms: 8000 });
      return false;
    }
    const curso = app.cursos[a.curso];
    if (r.datos.curso !== curso.id) {
      api.aviso('La respuesta es de otro curso. Los dos dispositivos tienen que usar el mismo archivo de curso.', { ms: 8000 });
      return false;
    }
    const res = aplicarRespuesta(a, curso, r.datos);
    if (res.cursoCambiado && !guardarCurso(curso)) api.aviso('No se han podido guardar los ajustes del curso en este dispositivo.');
    a.ultimaRespuesta = diaISO(api.ahora());
    const n = res.semanasValidadas.length;
    api.aviso(n
      ? `Respuesta cargada: <b>${n} ${n === 1 ? 'semana validada' : 'semanas validadas'}</b>. Ya cuentan sus puntos.`
      : 'Respuesta cargada. No trae valoraciones nuevas.', { ms: 7000 });
    return true;
  }

  // ---------- Dispositivo del docente: cargar los resúmenes del alumnado ----------
  async function cargarResumenes(texto) {
    const trozos = trocearCodigos(texto);
    if (!trozos.length) {
      api.aviso('No hay ningún código de Violingo. Los resúmenes empiezan por <b>VLG1</b>.', { ms: 7000 });
      return false;
    }
    const informe = [];
    for (const t of trozos) {
      const etiqueta = t.slice(0, 22);
      try {
        const r = await decodificar(t);
        if (r.tipo !== 'resumen') {
          informe.push({ ok: false, codigo: r.codigo, texto: 'Es una respuesta del docente (VLR1): la carga el alumno en su dispositivo.' });
          continue;
        }
        const curso = app.cursos[r.datos.curso];
        if (!curso) {
          informe.push({ ok: false, codigo: r.codigo, texto: `Falta el curso «${r.datos.curso}». Cárgalo antes en Cursos.` });
          continue;
        }
        let a = app.estado.alumnos[r.codigo];
        const nuevo = !a;
        if (nuevo) {
          a = { ...crearAlumno(curso, { codigo: r.codigo, edad: r.datos.edad || 14 }), hexadOrigen: 'provisional', alta: r.datos.alta || r.datos.desde };
          app.estado.alumnos[r.codigo] = a;
        } else if (a.curso !== curso.id) {
          informe.push({ ok: false, codigo: r.codigo, texto: `En este dispositivo, ${r.codigo} está en otro curso.` });
          continue;
        }
        const res = aplicarResumen(a, r.datos);
        if (!res.aplicado) {
          informe.push({ ok: false, codigo: r.codigo, texto: res.motivo });
          continue;
        }
        for (const p of res.nuevasPausas.filter((x) => x.por === 'familia')) {
          app.estado.docente.avisos.push({
            clave: `aviso|${p.id}`, id: 'pausa', codigo: a.codigo, fecha: p.creada || r.datos.hasta, semana: semanaDelCurso(curso, p.creada || r.datos.hasta),
            texto: 'Modo pausa activado por la familia',
            detalle: `Del ${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)} · ${MOTIVOS_PAUSA[p.motivo] || ''}.`,
            sugerencia: 'Si hace falta, se puede hablar con la familia para ajustar la misión.',
          });
        }
        const pendientes = res.semanas.filter((k) => a.semanas[k]?.enviada && !a.semanas[k]?.validada).length;
        informe.push({
          ok: true, codigo: r.codigo,
          texto: `${nuevo ? 'Alta nueva. ' : ''}Trabajo hasta el ${fechaCorta(r.datos.hasta)}${pendientes ? ` · ${pendientes} ${pendientes === 1 ? 'misión' : 'misiones'} por valorar` : ''}${res.nuevasPausas.length ? ' · pausa nueva de la familia' : ''}.`,
        });
      } catch (e) {
        informe.push({ ok: false, codigo: etiqueta, texto: e.message });
      }
    }
    if (!app.estado.alumnos[app.estado.alumnoActivo]) app.estado.alumnoActivo = Object.keys(app.estado.alumnos)[0];
    const bien = informe.filter((x) => x.ok).length;
    api.dialogo(`<h2>${bien} de ${informe.length} ${informe.length === 1 ? 'resumen cargado' : 'resúmenes cargados'}</h2>
      <ul class="lista-limpia pila informe">${informe.map((x) => `<li class="pequeno"><b>${x.ok ? '✓' : '✗'} ${esc(x.codigo || '')}</b> · ${esc(x.texto)}</li>`).join('')}</ul>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cerrar</button>
      <a class="boton boton--teal" href="#/docente/valorar">Ir a valorar</a></div>`);
    return true;
  }

  const acciones = {
    // ---------- Preparar ----------
    'prueba-empezar'() {
      const b = borradorPrueba(app);
      const errores = erroresPrueba(b);
      if (errores.length) {
        api.aviso(esc(errores[0]));
        return false;
      }
      api.dialogo(`<h2>¿Empezar la prueba real?</h2>
        <p class="tenue">Se borran los datos de demostración de este navegador y empieza un registro nuevo ${b.dispositivo === 'alumno' ? `para <b>${esc(String(b.codigo).toUpperCase())}</b>` : 'para el docente'} con el curso «${esc(b.curso.nombre)}».</p>
        <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
        <button type="button" class="boton" data-accion="prueba-confirmar">Empezar</button></div>`);
      return false;
    },
    'prueba-confirmar'() {
      const b = borradorPrueba(app);
      if (erroresPrueba(b).length) return false;
      const codigos = b.dispositivo === 'alumno'
        ? [String(b.codigo).toUpperCase()]
        : [...new Set(String(b.codigos).toUpperCase().split(/[\s,;]+/).filter(Boolean))];
      const edad = b.dispositivo === 'alumno' ? Number(b.edad) : 14;
      const alta = diaISO(new Date());
      const alumnos = Object.fromEntries(codigos.map((c) => [c, { ...crearAlumno(b.curso, { codigo: c, edad }), hexadOrigen: 'provisional', alta }]));
      app.estado = {
        version: 1, modo: 'real', dispositivo: b.dispositivo, desfaseMs: 0,
        alumnos, alumnoActivo: codigos[0], docente: estadoDocenteInicial(),
        prueba: { inicio: diaISO(new Date()), curso: b.curso.id },
      };
      app.ui = { ...app.ui, prueba: null, valorar: {}, pausa: {}, param: {}, borradores: {}, hexad: {} };
      app.avisados.clear();
      api.cerrarDialogo();
      location.hash = b.dispositivo === 'docente' ? '#/docente/grupo' : '#/alumno/inicio';
      api.aviso(b.dispositivo === 'docente'
        ? 'Prueba real en marcha. Los resúmenes del alumnado se cargan en <b>Datos</b>.'
        : 'Prueba real en marcha. Cada semana, envía el resumen a tu docente desde <b>Ajustes</b> o al enviar la misión.', { ms: 8000 });
    },
    'prueba-salir'() {
      api.dialogo(`<h2>¿Salir de la prueba real?</h2>
        <p class="tenue">Se borra todo lo registrado en este dispositivo durante la prueba y vuelve la demostración. Antes, descarga una copia de seguridad si la vas a necesitar.</p>
        <div class="botones"><button type="button" class="boton boton--secundario" data-accion="exportar-copia">Descargar la copia</button>
        <button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
        <button type="button" class="boton boton--ambar" data-accion="prueba-salir-confirmar">Salir y borrar</button></div>`);
      return false;
    },
    'prueba-salir-confirmar'() {
      borrarEstado();
      location.hash = '#/alumno/inicio';
      location.reload();
      return false;
    },

    // ---------- Códigos ----------
    async 'codigo-copiar'(el) {
      const area = el.closest('section')?.querySelector('[data-codigo-salida]');
      if (!area) return false;
      try {
        await navigator.clipboard.writeText(area.value);
      } catch {
        area.select();
        document.execCommand?.('copy');
      }
      api.aviso('Código copiado. Pégalo en Classroom o en un correo del centro.');
      return false;
    },
    'codigo-descargar'(el) {
      const area = el.closest('section')?.querySelector('[data-codigo-salida]');
      if (!area) return false;
      api.descargar(el.dataset.nombre || 'violingo.txt', `${area.value}\n`, 'text/plain;charset=utf-8');
      return false;
    },
    async 'respuesta-cargar'(el) {
      const campo = document.getElementById(el.dataset.campo);
      if (!(campo?.value || '').trim()) {
        api.aviso('Pega primero el código de la respuesta.');
        return false;
      }
      return (await cargarRespuesta(campo.value)) ? undefined : false;
    },
    async 'resumenes-cargar'(el) {
      const campo = document.getElementById(el.dataset.campo);
      if (!(campo?.value || '').trim()) {
        api.aviso('Pega primero uno o varios códigos de resumen.');
        return false;
      }
      return (await cargarResumenes(campo.value)) ? undefined : false;
    },

    // ---------- Cuestionario Hexad ----------
    'hexad-guardar'() {
      const a = api.alumno();
      const curso = app.cursos[a.curso];
      const respuestas = a.hexadRespuestas || {};
      const resultado = resultadoHexad(curso, respuestas);
      if (Object.values(resultado).some((v) => !v)) {
        api.aviso('Faltan frases por puntuar.');
        return false;
      }
      a.hexad = resultado;
      a.hexadOrigen = 'cuestionario';
      a.hexadFecha = diaISO(api.ahora());
      const orden = ordenHexad(resultado);
      api.aviso(`Tu tipo de jugador: <b>${esc(orden[0].nombre)}</b>, y después ${esc(orden[1].nombre.toLowerCase())}. Tu inicio se ordena según él.`, { ms: 8000 });
      location.hash = '#/alumno/ajustes';
    },
    'hexad-preparar'(el) {
      const curso = app.cursos[el.dataset.curso];
      if (!curso || curso.cuestionarioHexad?.items?.length) return false;
      curso.cuestionarioHexad = {
        fuente: '',
        escala: { min: 1, max: 7, etiquetas: { 1: 'Totalmente en desacuerdo', 7: 'Totalmente de acuerdo' } },
        items: Object.entries(LETRAS_HEXAD).flatMap(([l, tipo]) => [1, 2, 3, 4].map((n) => ({ id: `${l}${n}`, tipo, texto: '' }))),
      };
      curso.editado = diaISO(api.ahora());
      if (!guardarCurso(curso)) api.aviso('No se ha podido guardar el curso en este navegador.');
      app.ui.abrir = 'hexad-P';
    },
  };

  const cambios = {
    'prueba-campo'(el) {
      const b = { ...(app.ui.prueba || {}) };
      const campo = el.dataset.campo;
      if (campo === 'checks') b.checks = { ...(b.checks || {}), [el.dataset.valor]: el.checked };
      else if (campo === 'codigo' || campo === 'codigos') b[campo] = el.value.toUpperCase();
      else b[campo] = el.value;
      app.ui.prueba = b;
    },
    async 'respuesta-archivo'(el) {
      const texto = await textoDeArchivos(el);
      if (!texto.trim()) return false;
      return (await cargarRespuesta(texto)) ? undefined : false;
    },
    async 'resumenes-archivo'(el) {
      const texto = await textoDeArchivos(el);
      if (!texto.trim()) return false;
      return (await cargarResumenes(texto)) ? undefined : false;
    },
    'hexad-respuesta'(el) {
      const a = api.alumno();
      a.hexadRespuestas = { ...(a.hexadRespuestas || {}), [el.dataset.item]: Number(el.value) };
      api.guardar();
      const hechas = Object.keys(a.hexadRespuestas).length;
      const total = Number(document.querySelector('[data-hexad-total]')?.dataset.hexadTotal || 24);
      document.querySelectorAll('[data-hexad-cuenta]').forEach((x) => { x.textContent = `${hechas} de ${total}`; });
      const boton = document.querySelector('[data-accion="hexad-guardar"]');
      if (boton) boton.disabled = hechas < total;
      return false;
    },
    'alumno-hexad-valor'(el, tipo) {
      const a = app.estado.alumnos[el.dataset.codigo];
      if (!a || tipo === 'input') return false;
      const v = Number(String(el.value).replace(',', '.'));
      if (!(v >= 1 && v <= 7)) {
        api.aviso('Cada media va de 1 a 7.');
        return false;
      }
      a.hexad = { ...(a.hexad || {}), [el.dataset.tipo]: Math.round(v * 100) / 100 };
      a.hexadOrigen = 'docente';
      api.aviso(`Tipo de ${esc(a.codigo)}: <b>${esc(nombreTipo(ordenHexad(a.hexad)[0].id))}</b>.`);
    },
  };

  return { acciones, cambios };
}
