// Acciones de la vista del docente: alertas, validar y valorar, pactar misiones, ficha del alumno, temporadas y datos.
import { esc } from '../ui/componentes.js';
import { semanaPorClave, temporadaDe } from '../engine/calendario.js';
import { resolverParametros } from '../engine/parametros.js';
import { diaISO, fechaCorta } from '../engine/fechas.js';
import { csvValoraciones, csvRegistro } from '../engine/exportar.js';
import { TIPOS_ALERTA } from '../engine/alertas.js';
import { ordenHexad, puntuacionesPara } from '../data/hexad.js';
import { criterio } from '../contexto.js';
import { guardarCurso, prepararEstado } from '../estado.js';
import { misionEnEdicion } from '../views/docente/misiones.js';

const copia = (x) => JSON.parse(JSON.stringify(x));

export function accionesDocente(api) {
  const { app } = api;
  const hoy = () => diaISO(api.ahora());
  const alumnoDe = (codigo) => app.estado.alumnos[codigo];
  const ui = app.ui;

  function borradorValoracion(clave) {
    ui.valorar[clave] = ui.valorar[clave] || { valoracion: {}, estado: null, comentario: '', insignias: [] };
    return ui.valorar[clave];
  }

  // Misión en edición para un alumno y una semana: se guarda como borrador en su registro.
  function borradorMision(el) {
    const a = alumnoDe(el.dataset.codigo);
    const curso = app.cursos[a.curso];
    const semana = semanaPorClave(curso, el.dataset.semana);
    const r = a.semanas[semana.clave] = a.semanas[semana.clave] || {};
    if (!r.borradorMision) r.borradorMision = misionEnEdicion(curso, a, semana).mision;
    return { a, curso, semana, r, m: r.borradorMision };
  }

  function abrirConversacion(clave) {
    const ctx = api.contextoDocente();
    const al = ctx.alertas.find((x) => x.clave === clave);
    if (!al) return;
    const conv = app.estado.docente.alertas[clave] || { estado: 'abierta', notas: [] };
    const con = { alumno: 'el alumno', familia: 'la familia', ambos: 'el alumno y la familia' };
    api.dialogo(`<h2>${esc(al.codigo)} · ${esc(TIPOS_ALERTA[al.id] || al.texto)}</h2>
      <p class="pequeno">${esc(al.detalle || al.texto)}</p>
      ${conv.notas.length ? `<ul class="conversacion">${conv.notas.map((n) => `<li><span class="pequeno tenue">${fechaCorta(n.fecha)} · con ${esc(con[n.con] || n.con)}</span><p>${esc(n.texto)}</p></li>`).join('')}</ul>` : '<p class="pequeno tenue">Todavía no hay notas. La conversación se tiene en clase o por los canales del centro; aquí se apuntan los acuerdos.</p>'}
      <div class="campo"><label for="nota-con">Con quién</label><select id="nota-con">${Object.entries(con).map(([id, t]) => `<option value="${id}">Con ${t}</option>`).join('')}</select></div>
      <div class="campo"><label for="nota-texto">Nota</label><textarea id="nota-texto" placeholder="Qué habéis hablado y qué acordáis"></textarea></div>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cerrar</button><button type="button" class="boton boton--teal" data-accion="alerta-nota" data-clave="${esc(clave)}">Añadir la nota</button></div>
      ${conv.estado === 'hablada' ? '' : `<button type="button" class="enlace" data-accion="alerta-estado" data-clave="${esc(clave)}" data-estado="hablada">Marcar como hablada</button>`}`, { ancho: true });
  }

  function cambiarTipo(a, orden, valor) {
    const o = ordenHexad(a.hexad);
    let principal = o[0].id;
    let segundo = o[1].id;
    if (orden === '1') {
      if (valor === segundo) segundo = principal;
      principal = valor;
    } else {
      if (valor === principal) principal = segundo;
      segundo = valor;
    }
    a.hexad = puntuacionesPara(principal, segundo);
  }

  const acciones = {
    // ---------- Alertas ----------
    'alertas-ver'(el) { ui.alertasVer = el.dataset.ver; },
    'alerta-abrir'(el) {
      abrirConversacion(el.dataset.clave);
      return false;
    },
    'alerta-nota'(el) {
      const texto = document.getElementById('nota-texto')?.value.trim();
      if (!texto) {
        api.aviso('Escribe la nota antes de añadirla.');
        return false;
      }
      const con = document.getElementById('nota-con')?.value || 'alumno';
      const conv = app.estado.docente.alertas[el.dataset.clave] = app.estado.docente.alertas[el.dataset.clave] || { estado: 'abierta', notas: [] };
      conv.notas.push({ fecha: hoy(), con, texto });
      api.guardar();
      abrirConversacion(el.dataset.clave);
    },
    'alerta-estado'(el) {
      const conv = app.estado.docente.alertas[el.dataset.clave] = app.estado.docente.alertas[el.dataset.clave] || { estado: 'abierta', notas: [] };
      conv.estado = el.dataset.estado;
      api.cerrarDialogo();
      api.aviso(el.dataset.estado === 'hablada' ? 'Alerta marcada como hablada.' : 'Alerta reabierta.');
    },

    // ---------- Validar y valorar ----------
    'val-criterio'(el) {
      const b = borradorValoracion(el.dataset.clave);
      b.valoracion[el.dataset.criterio] = Number(el.dataset.valor);
    },
    'val-estado'(el) { borradorValoracion(el.dataset.clave).estado = el.dataset.estado; },
    'val-banco'(el) {
      const b = borradorValoracion(el.dataset.clave);
      const texto = app.estado.docente.comentarios[Number(el.dataset.i)];
      if (texto) b.comentario = b.comentario.trim() ? `${b.comentario.trim()} ${texto}` : texto;
    },
    'banco-guardar'(el) {
      const texto = borradorValoracion(el.dataset.clave).comentario.trim();
      if (!texto) {
        api.aviso('Escribe primero el comentario.');
        return false;
      }
      if (!app.estado.docente.comentarios.includes(texto)) app.estado.docente.comentarios.push(texto);
      api.aviso('Comentario guardado en el banco.');
    },
    'val-insignia'(el) {
      const b = borradorValoracion(el.dataset.clave);
      b.insignias = api.alternar(b.insignias, el.dataset.id);
    },
    'ver-descriptores'(el) {
      const curso = app.cursos[el.dataset.curso];
      const c = criterio(curso, el.dataset.criterio);
      const niveles = curso.rubrica?.niveles || [];
      api.dialogo(`<h2>${esc(c.codigo)} · ${esc(c.nombre)}</h2>
        <dl class="descriptores">${[4, 3, 2, 1].map((n) => `<dt>${n} · ${esc(niveles.find((x) => x.valor === n)?.nombre || '')}</dt><dd>${c.descriptores?.[n] ? esc(c.descriptores[n]) : '<span class="tenue">Descriptor pendiente en el archivo del curso.</span>'}</dd>`).join('')}</dl>
        <button type="button" class="boton boton--teal boton--bloque" data-accion="cerrar-dialogo">Cerrar</button>`, { ancho: true });
      return false;
    },
    'valorar-guardar'(el) {
      const a = alumnoDe(el.dataset.codigo);
      const clave = el.dataset.semana;
      const k = `${a.codigo}|${clave}`;
      const b = ui.valorar[k];
      if (!b?.estado) return false;
      const r = a.semanas[clave] = a.semanas[clave] || {};
      Object.assign(r, { valoracion: { ...b.valoracion }, estado: b.estado, comentario: b.comentario.trim(), validada: true, validadaEn: hoy() });
      const tiene = new Set((a.insignias || []).map((x) => x.id));
      for (const id of b.insignias) if (!tiene.has(id)) a.insignias.push({ id, fecha: hoy(), por: 'docente', semana: clave });
      r.insigniasConcedidas = [...b.insignias];
      delete ui.valorar[k];
      const siguiente = api.contextoDocente().porValorar[0];
      api.aviso(`Valoración de <b>${esc(a.codigo)}</b> guardada y enviada.${siguiente ? ' Pasamos a la siguiente entrega.' : ''}`);
      location.hash = siguiente ? `#/docente/valorar/${siguiente.alumno.codigo}/${siguiente.clave}` : '#/docente/valorar';
    },

    // ---------- Pactar la misión ----------
    'mision-usar'(el) {
      const { r, semana } = borradorMision(el);
      const curso = app.cursos[alumnoDe(el.dataset.codigo).curso];
      const banco = (curso.misiones || []).find((m) => m.id === el.dataset.id);
      if (!banco) return false;
      r.borradorMision = { ...copia(banco), base: banco.id, id: `${semana.clave}-pactada` };
      api.aviso(`Cargada la misión «${esc(banco.titulo)}» del banco. Ajústala y envíala.`);
    },
    'mision-objetivo-anadir'(el) {
      const { m } = borradorMision(el);
      if ((m.objetivos || []).length < 3) m.objetivos = [...(m.objetivos || []), ''];
    },
    'mision-objetivo-quitar'(el) {
      const { m } = borradorMision(el);
      m.objetivos = (m.objetivos || []).filter((_, i) => i !== Number(el.dataset.i));
    },
    'mision-guardar'(el) {
      borradorMision(el);
      api.aviso('Borrador guardado. El alumno no lo ve hasta que lo envíes.');
    },
    'mision-enviar'(el) {
      const { a, r, m, semana, curso } = borradorMision(el);
      const p = resolverParametros(curso, a);
      const objetivos = (m.objetivos || []).map((x) => x.trim()).filter(Boolean);
      const faltas = [];
      if (!m.titulo?.trim()) faltas.push('un título');
      if (!objetivos.length) faltas.push('al menos un objetivo');
      if (!(m.criterios || []).length) faltas.push('al menos un criterio');
      if (faltas.length) {
        api.aviso(`Falta ${faltas.join(', ')}.`);
        return false;
      }
      r.misionPropia = { ...copia(m), objetivos, criterios: m.criterios.slice(0, p.xp.criteriosMax) };
      r.mision = r.misionPropia.id;
      r.pactadaEn = hoy();
      delete r.borradorMision;
      api.aviso(`Misión de la semana ${semana.numero} enviada a <b>${esc(a.codigo)}</b>.`);
    },
    'propuesta-aceptar'(el) {
      const { a, m } = borradorMision(el);
      if ((m.objetivos || []).filter((x) => x.trim()).length >= 3) {
        api.aviso('Ya hay tres objetivos: ajusta uno para incluir la propuesta.');
        return false;
      }
      m.objetivos = [...(m.objetivos || []).filter((x) => x.trim()), el.dataset.texto];
      const prop = (a.propuestas || []).find((x) => (el.dataset.id && x.id === el.dataset.id) || x.texto === el.dataset.texto);
      if (prop) prop.estado = 'aceptada';
      api.aviso('Propuesta añadida como objetivo.');
    },
    'propuesta-ajustar'(el) {
      const a = alumnoDe(el.dataset.codigo);
      const prop = (a.propuestas || []).find((x) => (el.dataset.id && x.id === el.dataset.id) || x.texto === el.dataset.texto);
      if (prop) prop.estado = 'ajustada';
      api.aviso('Ajusta la misión con lo que propone y envíasela.');
    },

    // ---------- Ficha del alumno ----------
    'ficha-trimestre'(el) { ui.fichaTrimestre = el.dataset.trimestre; },
    'insignia-alternar'(el) {
      const a = alumnoDe(el.dataset.codigo);
      const tiene = (a.insignias || []).some((x) => x.id === el.dataset.id);
      a.insignias = tiene ? a.insignias.filter((x) => x.id !== el.dataset.id) : [...(a.insignias || []), { id: el.dataset.id, fecha: hoy(), por: 'docente' }];
      if (tiene && a.vistas) a.vistas.insignias = (a.vistas.insignias || []).filter((x) => x !== el.dataset.id);
      api.aviso(tiene ? 'Insignia retirada.' : 'Insignia concedida. El alumno la verá al entrar.');
    },
    'minimo-exento'(el) {
      const a = alumnoDe(el.dataset.codigo);
      if ((a.exenciones || []).includes(el.dataset.id)) {
        a.exenciones = a.exenciones.filter((x) => x !== el.dataset.id);
        if (a.notasExencion) delete a.notasExencion[el.dataset.id];
        api.aviso('Exención retirada.');
        return;
      }
      api.dialogo(`<h2>Marcar el mínimo ${esc(el.dataset.id)} como exento</h2>
        <p class="pequeno tenue">Solo para situaciones excepcionales justificadas que prevé la programación, como una ausencia por motivos médicos.</p>
        <div class="campo"><label for="nota-exencion">Motivo</label><textarea id="nota-exencion"></textarea></div>
        <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
        <button type="button" class="boton boton--teal" data-accion="minimo-exento-guardar" data-codigo="${esc(a.codigo)}" data-id="${esc(el.dataset.id)}">Marcar exento</button></div>`);
      return false;
    },
    'minimo-exento-guardar'(el) {
      const nota = document.getElementById('nota-exencion')?.value.trim();
      if (!nota) {
        api.aviso('Escribe el motivo de la exención.');
        return false;
      }
      const a = alumnoDe(el.dataset.codigo);
      a.exenciones = [...new Set([...(a.exenciones || []), el.dataset.id])];
      a.notasExencion = { ...(a.notasExencion || {}), [el.dataset.id]: nota };
      api.cerrarDialogo();
      api.aviso('Mínimo marcado como exento.');
    },
    'param-alumno'(el) {
      const a = alumnoDe(el.dataset.codigo);
      ui.param = { curso: a.curso, alcance: a.codigo, pestana: 'tiempo', borrador: null };
      location.hash = '#/docente/parametros/tiempo';
      return false;
    },

    // ---------- Temporadas y retos ----------
    'reto-propuesta'(el) {
      const a = alumnoDe(el.dataset.codigo);
      const prop = (a.propuestas || []).find((x) => (el.dataset.id && x.id === el.dataset.id) || x.texto === el.dataset.texto);
      if (!prop) return false;
      prop.estado = el.dataset.estado;
      if (prop.estado === 'aprobada') {
        const curso = app.cursos[a.curso];
        const ficha = api.contextoDocente().fichas.find((f) => f.alumno.codigo === a.codigo);
        const actual = temporadaDe(curso, ficha?.semana);
        const lista = curso.temporadas || [];
        const siguiente = lista[lista.findIndex((t) => t.id === actual?.id) + 1] || actual;
        if (siguiente) {
          siguiente.desafiosAlumnado = [...(siguiente.desafiosAlumnado || []), { texto: prop.texto, codigo: a.codigo }];
          guardarCurso(curso);
        }
        api.aviso(`Reto aprobado${siguiente ? ` para la temporada «${esc(siguiente.nombre)}»` : ''}.`);
      } else api.aviso('Propuesta archivada.');
    },

    // ---------- Programación ----------
    'prog-trimestre'(el) { ui.prog = { ...(ui.prog || {}), trimestre: el.dataset.valor }; },
    'prog-tipo'(el) { ui.prog = { ...(ui.prog || {}), tipo: el.dataset.valor }; },
    'prog-idioma'(el) { ui.prog = { ...(ui.prog || {}), idioma: el.dataset.valor }; },

    // ---------- Datos ----------
    'exportar-valoraciones'(el) {
      const curso = app.cursos[el.dataset.curso];
      const tri = curso.calendario.trimestres.find((t) => t.id === el.dataset.trimestre);
      const alumnos = Object.values(app.estado.alumnos).filter((a) => a.curso === curso.id);
      const p = resolverParametros(curso, null);
      api.descargar(`violingo-valoraciones-${curso.id}-${tri.id}.csv`, csvValoraciones({ curso, alumnos, trimestre: tri, equivalencia: !!p.evaluacion?.equivalencia10 }));
      return false;
    },
    'exportar-registro'(el) {
      const curso = app.cursos[el.dataset.curso];
      const alumnos = Object.values(app.estado.alumnos).filter((a) => a.curso === curso.id);
      api.descargar(`violingo-registro-${curso.id}.csv`, csvRegistro({ alumnos }));
      return false;
    },
    'exportar-copia'() {
      const datos = { ...app.estado, exportadoEl: api.ahora().toISOString(), formato: 'violingo-copia' };
      api.descargar(`violingo-copia-${hoy()}.json`, JSON.stringify(datos, null, 2), 'application/json');
      return false;
    },
  };

  const cambios = {
    'filtro-curso'(el) { ui.filtroCurso = el.value; },
    'curso-temporadas'(el) { ui.cursoTemporadas = el.value; },
    'curso-programacion'(el) {
      ui.cursoProgramacion = el.value;
      if (/^#\/docente\/programacion\/mapa\/./.test(location.hash)) {
        location.hash = '#/docente/programacion/mapa';
        return false;
      }
    },
    'datos-campo'(el) { ui.datos = { ...(ui.datos || {}), [el.dataset.campo]: el.value }; },
    'val-comentario'(el) {
      borradorValoracion(el.dataset.clave).comentario = el.value;
      return false;
    },
    'val-insignia-otra'(el) {
      if (!el.value) return false;
      const b = borradorValoracion(el.dataset.clave);
      if (!b.insignias.includes(el.value)) b.insignias.push(el.value);
    },
    'mision-semana'(el) {
      location.hash = `#/docente/misiones/${el.dataset.codigo}/${el.value}`;
      return false;
    },
    'mision-campo'(el) {
      const { m } = borradorMision(el);
      const campo = el.dataset.campo;
      if (campo === 'objetivos') {
        m.objetivos = [...(m.objetivos || [])];
        m.objetivos[Number(el.dataset.i)] = el.value;
      } else if ('numero' in el.dataset) {
        m[campo] = el.value === '' ? null : Number(el.value);
      } else m[campo] = el.value;
      api.guardar();
      return false;
    },
    'mision-lista'(el) {
      const { m, a, curso } = borradorMision(el);
      const campo = el.dataset.campo;
      const max = resolverParametros(curso, a).xp.criteriosMax;
      const lista = m[campo] || [];
      if (el.checked && campo === 'criterios' && lista.length >= max) {
        api.aviso(`Como máximo, ${max} criterios por misión.`);
        el.checked = false;
        return false;
      }
      m[campo] = el.checked ? [...new Set([...lista, el.dataset.valor])] : lista.filter((x) => x !== el.dataset.valor);
    },
    'alumno-edad'(el) {
      const edad = Number(el.value);
      if (!Number.isInteger(edad) || edad < 6 || edad > 25) {
        api.aviso('Escribe una edad entre 6 y 25 años.');
        return false;
      }
      alumnoDe(el.dataset.codigo).edad = edad;
    },
    'alumno-liga'(el) { alumnoDe(el.dataset.codigo).nivelLiga = Number(el.value); },
    'alumno-hexad'(el) {
      const a = alumnoDe(el.dataset.codigo);
      cambiarTipo(a, el.dataset.orden, el.value);
      a.hexadOrigen = 'docente';
    },
    async 'importar-copia'(el) {
      const archivo = el.files?.[0];
      if (!archivo) return false;
      let datos;
      try {
        datos = JSON.parse(await archivo.text());
      } catch {
        api.aviso('El archivo no es un JSON válido.');
        return false;
      }
      if (datos?.version !== 1 || !datos.alumnos || typeof datos.alumnos !== 'object') {
        api.aviso('No es una copia de seguridad de Violingo.');
        return false;
      }
      const faltan = [...new Set(Object.values(datos.alumnos).map((a) => a.curso))].filter((id) => !app.cursos[id]);
      if (faltan.length) {
        api.aviso(`Antes, carga el archivo de curso: ${esc(faltan.join(', '))}.`);
        return false;
      }
      delete datos.exportadoEl;
      delete datos.formato;
      app.estado = prepararEstado(datos, {});
      if (!app.estado.alumnos[app.estado.alumnoActivo]) app.estado.alumnoActivo = Object.keys(app.estado.alumnos)[0];
      api.aviso('Copia restaurada.');
    },
  };

  return { acciones, cambios };
}
