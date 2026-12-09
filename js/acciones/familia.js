// Acciones de la familia (y del docente) sobre el modo pausa y la confirmación del registro.
import { borradorPausa } from '../views/familia/familia.js';
import { MOTIVOS_PAUSA } from '../data/comentarios.js';
import { diaISO, fechaCorta, sumarDias } from '../engine/fechas.js';
import { semanaDelCurso } from '../engine/calendario.js';

export function accionesFamilia(api) {
  const alumnoDe = (codigo) => api.app.estado.alumnos[codigo] || api.alumno();
  const hoy = () => diaISO(api.ahora());

  return {
    acciones: {
      'pausa-activar'(el) {
        const a = alumnoDe(el.dataset.codigo);
        const b = borradorPausa(api.app, hoy());
        if (!b.desde || !b.hasta || b.hasta < b.desde) {
          api.aviso('Revisa las fechas de la pausa.');
          return false;
        }
        if ((a.pausas || []).some((p) => p.desde <= b.hasta && b.desde <= p.hasta)) {
          api.aviso('Ya hay una pausa en esas fechas.');
          return false;
        }
        const por = el.dataset.por === 'docente' ? 'docente' : 'familia';
        const pausa = { id: api.idNuevo('pausa'), desde: b.desde, hasta: b.hasta, motivo: b.motivo, por, creada: hoy() };
        a.pausas = [...(a.pausas || []), pausa];
        if (por === 'familia') {
          const curso = api.app.cursos[a.curso];
          api.app.estado.docente.avisos.push({
            clave: `aviso|${pausa.id}`, id: 'pausa', codigo: a.codigo, fecha: hoy(), semana: semanaDelCurso(curso, hoy()),
            texto: 'Modo pausa activado por la familia',
            detalle: `Del ${fechaCorta(b.desde)} al ${fechaCorta(b.hasta)} · ${MOTIVOS_PAUSA[b.motivo]}.`,
            sugerencia: 'Si hace falta, se puede hablar con la familia para ajustar la misión.',
          });
        }
        api.app.ui.pausa = {};
        const avisoDocente = api.app.estado.modo === 'real' ? ' El docente lo verá en el próximo resumen semanal.' : ' El docente ha recibido un aviso.';
        api.aviso(`Modo pausa activado del <b>${fechaCorta(b.desde)}</b> al <b>${fechaCorta(b.hasta)}</b>.${por === 'familia' ? avisoDocente : ''}`);
      },
      'pausa-terminar'(el) {
        const a = alumnoDe(el.dataset.codigo);
        const p = (a.pausas || []).find((x) => x.id === el.dataset.id);
        if (!p) return false;
        if (p.desde < hoy()) p.hasta = sumarDias(hoy(), -1);
        else a.pausas = a.pausas.filter((x) => x.id !== p.id);
        api.aviso('Pausa terminada: desde hoy, el estudio vuelve a contar.');
      },
      'pausa-anular'(el) {
        const a = alumnoDe(el.dataset.codigo);
        a.pausas = (a.pausas || []).filter((x) => x.id !== el.dataset.id);
        api.app.estado.docente.avisos = api.app.estado.docente.avisos.filter((x) => x.clave !== `aviso|${el.dataset.id}`);
        api.aviso('Pausa anulada.');
      },
      'confirmar-registro'(el) {
        const a = api.alumno();
        const r = a.semanas[el.dataset.clave] = a.semanas[el.dataset.clave] || {};
        if (r.confirmadoFamilia) {
          delete r.confirmadoFamilia;
          api.aviso('Confirmación retirada.');
        } else {
          r.confirmadoFamilia = { fecha: hoy() };
          api.aviso('Registro confirmado. ¡Gracias!');
        }
      },
    },
    cambios: {
      'pausa-campo'(el, tipo) {
        api.app.ui.pausa = { ...borradorPausa(api.app, hoy()), [el.dataset.campo]: el.value };
        if (tipo === 'input') return false;
      },
    },
  };
}
