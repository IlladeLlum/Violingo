// Acciones del editor de cursos y del panel de parámetros.
import { esc } from '../ui/componentes.js';
import { diaISO } from '../engine/fechas.js';
import { fusionar } from '../engine/parametros.js';
import { guardarCurso, quitarCursoGuardado, validarCurso, crearAlumno } from '../estado.js';
import { clavesElemento } from '../views/docente/cursos.js';
import { construirBorrador, estadoParametros, erroresParametros, leer } from '../views/docente/parametros.js';

const copia = (x) => JSON.parse(JSON.stringify(x));

function fijar(obj, ruta, valor) {
  const partes = ruta.split('.');
  let o = obj;
  partes.slice(0, -1).forEach((k, i) => {
    if (o[k] == null || typeof o[k] !== 'object') o[k] = /^\d+$/.test(partes[i + 1]) ? [] : {};
    o = o[k];
  });
  const ultima = partes[partes.length - 1];
  if (valor === undefined) {
    if (Array.isArray(o)) o.splice(Number(ultima), 1);
    else delete o[ultima];
  } else o[ultima] = valor;
}

function siguienteNumero(ids, prefijo) {
  const nums = ids.map((id) => Number(String(id).replace(prefijo, ''))).filter(Number.isFinite);
  return (nums.length ? Math.max(...nums) : 0) + 1;
}

function slug(texto) {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item';
}

export function accionesCursos(api) {
  const { app } = api;
  const hoy = () => diaISO(api.ahora());
  let temporizador = null;

  function guardarYa(curso) {
    curso.editado = hoy();
    if (!guardarCurso(curso)) api.aviso('No se ha podido guardar el curso en este navegador.');
  }
  function guardarPronto(curso) {
    curso.editado = hoy();
    clearTimeout(temporizador);
    temporizador = setTimeout(() => guardarCurso(curso), 400);
  }

  const PLANTILLAS = {
    ud: (curso) => ({ id: `UD${siguienteNumero((curso.uds || []).map((u) => u.id), 'UD')}`, titulo: 'Nueva unidad', tipo: '', trimestres: {}, criterios: [], contenidos: '' }),
    bloque: (curso) => ({ id: `B${siguienteNumero(curso.rubrica.bloques.map((b) => b.id), 'B')}`, nombre: 'Nuevo bloque', peso: 0, criterios: [] }),
    criterio: (curso) => {
      const ids = curso.rubrica.bloques.flatMap((b) => b.criterios.map((c) => c.id));
      const prefijo = (ids[0] || 'C').match(/^[A-Za-z]+/)?.[0] || 'C';
      const id = `${prefijo}${siguienteNumero(ids, prefijo)}`;
      return { id, codigo: id, nombre: 'Nuevo criterio', corto: '', peso: 0, descriptores: { 4: '', 3: '', 2: '', 1: '' } };
    },
    minimo: (curso) => ({ id: `M${siguienteNumero((curso.minimos || []).map((m) => m.id), 'M')}`, texto: 'Nuevo mínimo', detalle: '', tipo: 'insignias', insignias: [], requeridas: 1 }),
    repertorio: () => ({ obra: '', alternativas: [], estudios: [], escalas: '', arco: '' }),
    temporada: (curso, el) => {
      const tri = el.dataset.trimestre;
      const delTri = (curso.temporadas || []).filter((t) => t.trimestre === tri);
      const fin = delTri.reduce((m, t) => Math.max(m, t.semanas?.[1] || 0), 0);
      return {
        id: `${tri}-${delTri.length + 1}-${Date.now().toString(36).slice(-3)}`, trimestre: tri, semanas: [fin + 1, fin + 3], nombre: 'Nueva temporada', ambientacion: '',
        reto: { nombre: '', descripcion: '', meta: 0, unidad: 'días de estudio' }, desafio: '', objeto: { id: `obj-${Date.now().toString(36)}`, nombre: '', valor: 'nota' }, secundarias: [],
      };
    },
    mision: (curso, el) => ({ id: el.dataset.clave, titulo: 'Nueva misión', objetivos: [''], logradaSi: '', criterios: [], uds: [], minutosDia: 30, dias: 5, estrategia: '', pregunta: '', insignias: [] }),
    insignia: (curso) => {
      const ids = new Set((curso.insignias || []).map((i) => i.id));
      let n = (curso.insignias || []).length + 1;
      while (ids.has(`insignia-${n}`)) n++;
      return { id: `insignia-${n}`, nombre: 'Nueva insignia', tipo: 'dominio', icono: 'nota', descripcion: '' };
    },
  };

  function cursoNuevo({ nombre, ensenanza, curso: n }, base = null) {
    const ejemplo = Object.values(app.cursos).find((c) => c.publico) || Object.values(app.cursos)[0];
    const id = `${slug(`${n}${ensenanza}-${nombre}`)}-${Date.now().toString(36).slice(-4)}`;
    const nuevo = base ? copia(base) : {
      formato: 'violingo-curso', version: 1, franjaEdad: '14+',
      calendario: copia(ejemplo.calendario),
      rubrica: { niveles: copia(ejemplo.rubrica.niveles), bloques: [{ id: 'B1', nombre: 'Nuevo bloque', peso: 100, criterios: [{ id: 'C1', codigo: 'C.1', nombre: 'Nuevo criterio', corto: '', peso: 100, descriptores: { 4: '', 3: '', 2: '', 1: '' } }] }] },
      uds: [], insignias: [], liga: { nivelInicial: 1, niveles: {} }, minimos: [], repertorio: {}, temporadas: [], misiones: [],
    };
    Object.assign(nuevo, { id, nombre, publico: false, ficticio: false, sinDemo: true });
    nuevo.identificacion = { ...(nuevo.identificacion || { instrumento: 'Violín', anyoAcademico: '', docente: '' }), ensenanza, curso: n };
    delete nuevo.alumnoDemo;
    delete nuevo.editado;
    delete nuevo.nota;
    delete nuevo.alumnado;
    return nuevo;
  }

  function dialogoCurso(accion, titulo, cursoId = '') {
    api.dialogo(`<h2>${esc(titulo)}</h2>
      <div class="campo"><label for="nuevo-nombre">Nombre</label><input id="nuevo-nombre" type="text" placeholder="Violín · 4.º de EP"></div>
      <div class="rejilla-2">
        <div class="campo"><label for="nuevo-ensenanza">Enseñanza</label><select id="nuevo-ensenanza"><option value="EP">Profesionales (EP)</option><option value="EE">Elementales (EE)</option></select></div>
        <div class="campo"><label for="nuevo-curso">Curso</label><select id="nuevo-curso">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}">${n}.º</option>`).join('')}</select></div>
      </div>
      <p class="pequeno tenue">El curso nuevo se guarda solo en este navegador. Su alumnado se da de alta en el elemento 11.</p>
      <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
      <button type="button" class="boton boton--teal" data-accion="${accion}" data-curso="${esc(cursoId)}">Crear</button></div>`);
  }

  function leerDialogoCurso() {
    const nombre = document.getElementById('nuevo-nombre')?.value.trim();
    return { nombre, ensenanza: document.getElementById('nuevo-ensenanza')?.value || 'EP', curso: Number(document.getElementById('nuevo-curso')?.value || 1) };
  }

  const acciones = {
    // ---------- Cursos ----------
    'curso-exportar'(el) {
      const curso = app.cursos[el.dataset.curso];
      const salida = copia(curso);
      delete salida.editado;
      api.descargar(`violingo-curso-${curso.id}.json`, JSON.stringify(salida, null, 2), 'application/json');
      if (!curso.publico) api.aviso('Archivo exportado. Es privado: guárdalo en tu Drive y no lo subas al repositorio público.', { ms: 8000 });
      return false;
    },
    'curso-duplicar'(el) {
      dialogoCurso('curso-duplicar-confirmar', 'Duplicar para otro curso', el.dataset.curso);
      return false;
    },
    'curso-duplicar-confirmar'(el) {
      const datos = leerDialogoCurso();
      if (!datos.nombre) {
        api.aviso('Escribe el nombre del curso.');
        return false;
      }
      const nuevo = cursoNuevo(datos, app.cursos[el.dataset.curso]);
      app.cursos[nuevo.id] = nuevo;
      guardarYa(nuevo);
      api.cerrarDialogo();
      api.aviso(`Curso «${esc(nuevo.nombre)}» creado a partir de una copia.`);
      location.hash = `#/docente/cursos/${nuevo.id}/identificacion`;
    },
    'curso-nuevo'() {
      dialogoCurso('curso-nuevo-confirmar', 'Crear un curso en blanco');
      return false;
    },
    'curso-nuevo-confirmar'() {
      const datos = leerDialogoCurso();
      if (!datos.nombre) {
        api.aviso('Escribe el nombre del curso.');
        return false;
      }
      const nuevo = cursoNuevo(datos);
      app.cursos[nuevo.id] = nuevo;
      guardarYa(nuevo);
      api.cerrarDialogo();
      api.aviso(`Curso «${esc(nuevo.nombre)}» creado. Empieza por la rúbrica y el calendario.`);
      location.hash = `#/docente/cursos/${nuevo.id}/identificacion`;
    },
    async 'curso-restaurar'(el) {
      try {
        const original = await (await fetch('data/curso-ejemplo.json', { cache: 'no-cache' })).json();
        if (original.id !== el.dataset.curso) return false;
        quitarCursoGuardado(original.id);
        app.cursos[original.id] = original;
        api.aviso('Curso de ejemplo restaurado.');
      } catch {
        api.aviso('No se ha podido leer el curso original.');
        return false;
      }
    },
    'curso-quitar-navegador'(el) {
      const curso = app.cursos[el.dataset.curso];
      api.dialogo(`<h2>¿Quitar «${esc(curso.nombre)}» de este navegador?</h2>
        <p class="tenue">Se borran el curso y el progreso de su alumnado en este navegador. Si lo vas a necesitar, exporta antes el archivo y una copia de seguridad.</p>
        <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
        <button type="button" class="boton boton--ambar" data-accion="curso-quitar-confirmar" data-curso="${esc(curso.id)}">Quitar</button></div>`);
      return false;
    },
    'curso-quitar-confirmar'(el) {
      const id = el.dataset.curso;
      if (Object.keys(app.cursos).length < 2) {
        api.aviso('Tiene que quedar al menos un curso.');
        return false;
      }
      quitarCursoGuardado(id);
      delete app.cursos[id];
      for (const [codigo, a] of Object.entries(app.estado.alumnos)) if (a.curso === id) delete app.estado.alumnos[codigo];
      if (!app.estado.alumnos[app.estado.alumnoActivo]) app.estado.alumnoActivo = Object.keys(app.estado.alumnos)[0];
      api.cerrarDialogo();
      api.aviso('Curso quitado de este navegador.');
      location.hash = '#/docente/cursos';
    },

    // ---------- Editor ----------
    'curso-anadir'(el) {
      const curso = app.cursos[el.dataset.curso];
      const crear = PLANTILLAS[el.dataset.plantilla];
      if (!crear) return false;
      const nuevo = crear(curso, el);
      const destino = leer(curso, el.dataset.ruta);
      if (Array.isArray(destino)) {
        destino.push(nuevo);
        app.ui.abrir = `${el.dataset.ruta}.${destino.length - 1}`;
      } else if (destino == null && el.dataset.plantilla !== 'repertorio') {
        fijar(curso, el.dataset.ruta, [nuevo]);
        app.ui.abrir = `${el.dataset.ruta}.0`;
      } else {
        fijar(curso, el.dataset.ruta, nuevo);
        app.ui.abrir = el.dataset.ruta;
      }
      guardarYa(curso);
      api.aviso('Añadido. Despliégalo para completarlo.');
    },
    'curso-quitar'(el) {
      const curso = app.cursos[el.dataset.curso];
      if (el.dataset.confirmar && !el.dataset.confirmado) {
        api.dialogo(`<h2>¿Quitar ${esc(el.dataset.confirmar)}?</h2><p class="tenue">Las misiones, UD o insignias que lo usen mostrarán un aviso de coherencia.</p>
          <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
          <button type="button" class="boton boton--ambar" data-accion="curso-quitar" data-curso="${esc(curso.id)}" data-ruta="${esc(el.dataset.ruta)}" data-i="${esc(el.dataset.i)}" data-confirmado="1">Quitar</button></div>`);
        return false;
      }
      const lista = leer(curso, el.dataset.ruta);
      if (!Array.isArray(lista)) return false;
      lista.splice(Number(el.dataset.i), 1);
      guardarYa(curso);
      api.cerrarDialogo();
      api.aviso('Quitado.');
    },
    'curso-json'(el) {
      const curso = app.cursos[el.dataset.curso];
      let datos;
      try {
        datos = JSON.parse(document.getElementById('json-elemento')?.value || '');
      } catch {
        api.aviso('El JSON no es válido: revisa las comas y las comillas.');
        return false;
      }
      const antes = copia(curso);
      for (const k of clavesElemento(el.dataset.elemento)) if (k in datos) curso[k] = datos[k];
      const errores = validarCurso(curso);
      if (errores.length) {
        Object.assign(curso, antes);
        api.aviso(errores.join(' '));
        return false;
      }
      guardarYa(curso);
      api.aviso('JSON aplicado.');
    },
    'liga-quitar'(el) {
      const curso = app.cursos[el.dataset.curso];
      const niveles = curso.liga.niveles;
      niveles[el.dataset.nivel] = (niveles[el.dataset.nivel] || []).filter((x) => x !== el.dataset.id);
      if (!niveles[el.dataset.nivel].length) delete niveles[el.dataset.nivel];
      guardarYa(curso);
    },
    'alumno-anadir'(el) {
      const curso = app.cursos[el.dataset.curso];
      const codigo = (document.getElementById('nuevo-codigo')?.value || '').trim().toUpperCase();
      const edad = Number(document.getElementById('nuevo-edad')?.value || 14);
      if (!/^[A-Z0-9]{2,12}$/.test(codigo)) {
        api.aviso('El código tiene de 2 a 12 letras o números, sin espacios. Nunca el nombre del alumno.');
        return false;
      }
      if (app.estado.alumnos[codigo]) {
        api.aviso('Ya hay un alumno con ese código.');
        return false;
      }
      if (!(edad >= 6 && edad <= 25)) {
        api.aviso('Escribe una edad entre 6 y 25 años.');
        return false;
      }
      app.estado.alumnos[codigo] = crearAlumno(curso, { codigo, edad });
      if (app.estado.modo === 'real') app.estado.alumnos[codigo].alta = hoy();
      curso.alumnado = [...(curso.alumnado || []).filter((x) => x.codigo !== codigo), { codigo, edad }];
      guardarYa(curso);
      api.aviso(`Alta de <b>${esc(codigo)}</b>. Empieza sin historial.`);
    },
    'alumno-quitar'(el) {
      const codigo = el.dataset.codigo;
      if (!el.dataset.confirmado) {
        api.dialogo(`<h2>¿Quitar a ${esc(codigo)}?</h2><p class="tenue">Se borra su historial de este navegador.</p>
          <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
          <button type="button" class="boton boton--ambar" data-accion="alumno-quitar" data-codigo="${esc(codigo)}" data-confirmado="1">Quitar</button></div>`);
        return false;
      }
      if (Object.keys(app.estado.alumnos).length < 2) {
        api.aviso('Tiene que quedar al menos un alumno.');
        return false;
      }
      const a = app.estado.alumnos[codigo];
      const curso = a && app.cursos[a.curso];
      delete app.estado.alumnos[codigo];
      if (curso?.alumnado) {
        curso.alumnado = curso.alumnado.filter((x) => x.codigo !== codigo);
        guardarYa(curso);
      }
      if (app.estado.alumnoActivo === codigo) app.estado.alumnoActivo = Object.keys(app.estado.alumnos)[0];
      api.cerrarDialogo();
      api.aviso(`${esc(codigo)} quitado.`);
    },

    // ---------- Parámetros ----------
    'param-guardar'() {
      const ctx = api.contextoDocente();
      const est = estadoParametros(ctx);
      if (erroresParametros(est.p).length) return false;
      const { parametros, tiempo } = construirBorrador(est.curso, est.borrador);
      if (est.alumno) {
        est.alumno.tiempo = { ...(est.alumno.tiempo || {}), ...tiempo };
        api.aviso(`Tiempo de <b>${esc(est.alumno.codigo)}</b> guardado.`);
      } else {
        est.curso.parametros = fusionar(est.curso.parametros || {}, parametros);
        if (Object.keys(tiempo).length) est.curso.tiempo = { ...(est.curso.tiempo || {}), ...tiempo };
        guardarYa(est.curso);
        api.aviso(`Parámetros de «${esc(est.curso.nombre)}» guardados.`);
      }
      app.ui.param = { ...app.ui.param, borrador: null };
    },
    'param-descartar'() { app.ui.param = { ...app.ui.param, borrador: null }; },
    'sim-restablecer'() { app.ui.param = { ...app.ui.param, simulador: { trimestre: app.ui.param?.simulador?.trimestre } }; },
    'param-restablecer'(el) {
      const est = estadoParametros(api.contextoDocente());
      if (!el.dataset.confirmado) {
        api.dialogo(`<h2>${est.alumno ? `¿Usar los valores del curso para ${esc(est.alumno.codigo)}?` : '¿Volver a los valores del TFM?'}</h2>
          <p class="tenue">${est.alumno ? 'Se quitan sus ajustes de tiempo personales.' : `Se quitan todos los ajustes de «${esc(est.curso.nombre)}». Los valores por edad y por curso de profesionales se mantienen.`}</p>
          <div class="botones"><button type="button" class="boton boton--secundario" data-accion="cerrar-dialogo">Cancelar</button>
          <button type="button" class="boton boton--teal" data-accion="param-restablecer" data-confirmado="1">Restablecer</button></div>`);
        return false;
      }
      if (est.alumno) delete est.alumno.tiempo;
      else {
        delete est.curso.parametros;
        delete est.curso.tiempo;
        guardarYa(est.curso);
      }
      app.ui.param = { ...app.ui.param, borrador: null };
      api.cerrarDialogo();
      api.aviso('Valores restablecidos.');
    },
  };

  const cambios = {
    'curso-campo'(el, tipo) {
      const curso = app.cursos[el.dataset.curso];
      const ruta = el.dataset.ruta;
      const actual = leer(curso, ruta);
      let valor = el.value;
      if (el.dataset.tipo === 'numero' || (typeof actual === 'number' && el.tagName === 'SELECT')) {
        if (valor === '') valor = null;
        else {
          valor = Number(valor);
          if (!Number.isFinite(valor)) return false;
        }
      } else if (el.dataset.tipo === 'lineas') {
        valor = valor.split('\n').map((x) => x.trim()).filter(Boolean);
      } else if (el.dataset.tipo === 'json') {
        try {
          valor = JSON.parse(valor);
        } catch {
          if (tipo === 'change') api.aviso('Ese JSON no es válido todavía.');
          return false;
        }
      } else if (el.tagName === 'SELECT' && valor === '' && /\.trimestres\.[^.]+$/.test(ruta)) {
        valor = undefined; // sin papel en ese trimestre
      } else if (el.tagName === 'SELECT' && /^\d+$/.test(valor) && ruta.endsWith('identificacion.curso')) {
        valor = Number(valor);
      }
      fijar(curso, ruta, valor);
      if (el.tagName === 'SELECT') {
        guardarYa(curso);
        return undefined; // repinta: puede cambiar lo que dependa de este valor
      }
      guardarPronto(curso);
      return false;
    },
    'curso-check'(el) {
      const curso = app.cursos[el.dataset.curso];
      const lista = leer(curso, el.dataset.ruta) || [];
      const max = Number(el.dataset.max || 0);
      if (el.checked && max && lista.length >= max) {
        api.aviso(`Como máximo, ${max}.`);
        el.checked = false;
        return false;
      }
      fijar(curso, el.dataset.ruta, el.checked ? [...new Set([...lista, el.dataset.valor])] : lista.filter((x) => x !== el.dataset.valor));
      guardarYa(curso);
    },
    'liga-anadir'(el) {
      if (!el.value) return false;
      const curso = app.cursos[el.dataset.curso];
      curso.liga = curso.liga || { nivelInicial: 1, niveles: {} };
      curso.liga.niveles = curso.liga.niveles || {};
      curso.liga.niveles[el.dataset.nivel] = [...new Set([...(curso.liga.niveles[el.dataset.nivel] || []), el.value])];
      guardarYa(curso);
    },
    param(el, tipo) {
      let valor;
      if (el.dataset.tipo === 'bool') valor = el.checked;
      else if (el.dataset.tipo === 'lista') {
        valor = el.value.split(/[,;\s]+/).map(Number).filter((x) => Number.isFinite(x) && x > 0);
        if (!valor.length) return false;
      } else {
        if (el.value === '') return false;
        valor = Number(el.value);
        if (!Number.isFinite(valor)) return false;
      }
      const p = app.ui.param = app.ui.param || {};
      p.borrador = p.borrador || { valores: {} };
      p.borrador.valores = { ...p.borrador.valores, [el.dataset.ruta]: valor };
      if (tipo === 'input') return false;
    },
    'param-curso'(el) { app.ui.param = { curso: el.value, alcance: 'curso', borrador: null }; },
    'sim-campo'(el, tipo) {
      if (tipo === 'input') return false;
      const sim = { ...(app.ui.param?.simulador || {}) };
      const campo = el.dataset.campo;
      if (campo === 'retos') sim.retos = el.checked;
      else if (campo === 'trimestre' || campo === 'misiones') sim[campo] = el.value;
      else if (el.value !== '' && Number.isFinite(Number(el.value))) sim[campo] = Number(el.value);
      app.ui.param = { ...(app.ui.param || {}), simulador: sim };
    },
    'param-alcance'(el) { app.ui.param = { ...app.ui.param, alcance: el.value, borrador: null }; },
  };

  return { acciones, cambios };
}
