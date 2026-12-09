# Violingo

Violingo: prototipo de un sistema gamificado para el estudio del violín, con misiones semanales, registro del estudio, grabaciones, rangos ligados a la rúbrica y vistas para alumnado, familias y docentes.

**Demostración:** https://illadellum.github.io/Violingo/

## Estado del prototipo

| Paso | Contenido | Estado |
| --- | --- | --- |
| 1 | Ficha de datos y parámetros | Hecho |
| 2 | Mapa de pantallas | Hecho |
| 3 | Motor general y vista del alumno | Hecho |
| 4 | Vistas de la familia y del docente, editor de cursos y panel de parámetros | Hecho |
| 5 | Curso de 3.º de EP (archivo privado) y vista de estudio de la programación | Hecho |
| 6 | Modo de prueba real, simulador, revisión y guía | Pendiente |

## Qué incluye

- **Motor** (`js/engine/`): puntos de experiencia, rangos trimestrales, racha con día de descanso y comodines, modo pausa, colofonia, insignias, Liga Histórica, mínimos exigibles y alertas para el docente.
- **Estudio repartido:** el temporizador se puede pausar y retomar durante el día, y las sesiones se suman. La aplicación sugiere bloques cortos y reconoce los días con el estudio repartido: «más veces y menos tiempo, mejor que una vez y mucho tiempo».
- **Vista del alumno** (`js/views/alumno/`): inicio adaptado al tipo de jugador (Hexad), misión, estudiar, grabar y reflexionar, progreso, Liga Histórica, taller, temporada, itinerario y ajustes, con modo estudio para mayores de 14 años.
- **Iconos propios** (`js/ui/iconos.js`): emblemas de rango, insignias y medallas de la Liga dibujados en SVG.
- **Vista de la familia** (`js/views/familia/`): dentro de la vista del alumno. Resumen de cada semana, grabación, modo pausa (con su efecto en los umbrales del rango y un aviso al docente) y, de 8 a 10 años, la confirmación del registro.
- **Vista del docente** (`js/views/docente/`): panel del grupo, alertas con notas de la conversación, validar y valorar con el banco de comentarios, pactar la misión desde el banco del curso con la cobertura de la rúbrica, ficha de cada alumno (evaluación trimestral con equivalencia orientativa de 1 a 10 opcional, insignias, mínimos y exenciones, ajustes), temporadas y retos, y datos (CSV para Idoceo y hojas de cálculo, copia de seguridad).
- **Editor de cursos:** los once elementos de la plantilla, con formularios y un modo JSON avanzado; cargar, exportar, duplicar y crear cursos, y avisos de coherencia.
- **Panel de parámetros:** puntos y rangos, tiempo, taller, insignias y alertas, por curso y, los de tiempo, por alumno.
- **Vista de estudio de la programación** (`js/views/docente/programacion.js`): mapa de las unidades didácticas por trimestres con la ficha completa de cada una, relaciones entre objetivos, criterios de evaluación, criterios de calificación, instrumentos y UD, rúbrica, competencias, mínimos y repertorio. Muestra los textos en el idioma original del archivo del curso.
- **Avisos de coherencia** (`js/engine/coherencia.js`): comparan las fichas de las UD con la tabla de relaciones y la de competencias, y detectan criterios u objetivos que no trabaja ninguna UD, códigos que no existen, pesos de la rúbrica que no cuadran y criterios que no valora ninguna misión del banco.
- **Curso de ejemplo ficticio** (`data/curso-ejemplo.json`) con un grupo de seis alumnos inventados para la demostración.

## Cursos privados

Cada curso es un archivo JSON con los once elementos de la plantilla y, si se quiere, la programación completa (clave `programacion`) para la vista de estudio. Los cursos basados en programaciones reales **no se suben a este repositorio**: se cargan desde *Ajustes → Cargar un archivo de curso* (o desde *Docente → Cursos*) y se guardan solo en el navegador de quien los carga. El archivo `.gitignore` excluye `privado/` y `*.privado.json`.

## Privacidad

- La aplicación no tiene servidor ni cuentas: los datos se guardan en el navegador (localStorage).
- El alumnado se identifica con códigos, nunca con nombres. Las exportaciones (CSV y copias) se generan en el navegador y no se envían a ningún sitio.
- Las grabaciones de prueba se guardan en el propio dispositivo (IndexedDB) y no se envían a ningún sitio. En la prueba real, las grabaciones van por el Classroom o el Drive del centro.
- Las tipografías están incluidas en el repositorio, así que no se hacen peticiones a servicios externos.

## Uso en local

No hace falta compilar nada. Basta con servir la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8000
# y abrir http://localhost:8000
```

Pruebas del motor (Node.js 20 o superior):

```bash
npm test
```

## Créditos

- Tipografías Inter y Space Grotesk, con licencia SIL Open Font License 1.1 (ver `fonts/`).

## Derechos

© 2026 Albert Grimalt Oliver. Todos los derechos reservados.

Este repositorio es público para poder publicar la demostración, pero no tiene licencia de uso: no se concede permiso para copiar, modificar ni distribuir su contenido sin autorización expresa del autor.
