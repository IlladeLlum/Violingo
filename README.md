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
| 6 | Modo de prueba real, simulador, revisión y guía | Hecho |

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
- **Prueba real sin cuentas** (`js/engine/intercambio.js`, `js/views/prueba.js`): cada dispositivo (el del alumno, que comparte con su familia, y el del docente) guarda sus propios datos. Cada semana el alumno envía un resumen como un código de texto (VLG1) o un archivo por Classroom o por el correo del centro; el docente lo carga, valora y devuelve una respuesta (VLR1) con las valoraciones, la misión pactada y los ajustes. Los códigos van comprimidos, llevan una suma de control y solo contienen el código del alumno, nunca su nombre. Las semanas anteriores al alta no cuentan para los rangos ni para las alertas, y en el dispositivo del docente se avisa cuando pasa una semana sin resumen.
- **Tipo de jugador:** sale de la escala Hexad. Violingo no incluye las frases del cuestionario: el docente puede copiarlas en el archivo del curso, si tiene permiso para usarlas, y entonces el alumno lo responde en su dispositivo; si no, lo pasa en papel y anota las medias en la ficha.
- **Simulador del trimestre** (`js/engine/simulador.js`): en *Parámetros → Simulador*, un alumno ficticio estudia según un escenario (días, minutos, sesiones, valoración, misiones, una semana floja, otra en pausa y un comodín) y se ve, semana a semana y con el mismo motor, qué XP gana, a qué rango llega, su racha y las alertas, con los parámetros del borrador antes de guardarlos.
- **Curso de ejemplo ficticio** (`data/curso-ejemplo.json`) con un grupo de seis alumnos inventados para la demostración.

## Cursos privados

Cada curso es un archivo JSON con los once elementos de la plantilla y, si se quiere, la programación completa (clave `programacion`) para la vista de estudio. Los cursos basados en programaciones reales **no se suben a este repositorio**: se cargan desde *Ajustes → Cargar un archivo de curso* (o desde *Docente → Cursos*) y se guardan solo en el navegador de quien los carga. El archivo `.gitignore` excluye `privado/` y `*.privado.json`.

## Privacidad

- La aplicación no tiene servidor ni cuentas: los datos se guardan en el navegador (localStorage).
- El alumnado se identifica con códigos, nunca con nombres. Las exportaciones (CSV y copias) se generan en el navegador y no se envían a ningún sitio.
- Las grabaciones de prueba se guardan en el propio dispositivo (IndexedDB) y no se envían a ningún sitio. En la prueba real, las grabaciones van por el Classroom o el Drive del centro.
- En la prueba real, el resumen semanal y la respuesta viajan por los canales del centro como un código o un archivo de texto. Antes de empezar hay que tener el permiso del centro y el consentimiento (del propio alumno a partir de 14 años, artículo 7 de la LOPDGDD; de la familia si es menor de esa edad).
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

## Prueba real en cinco pasos

1. En los dos dispositivos, carga el mismo archivo de curso.
2. En *Ajustes → Preparar la prueba real*, elige el dispositivo (alumno o docente), el código del alumno y marca las comprobaciones.
3. Cada semana, al enviar la misión, el alumno copia el código del resumen o descarga el archivo y lo manda por Classroom o por el correo del centro.
4. El docente lo carga en *Datos*, valora en *Valorar* y prepara la respuesta desde la ficha del alumno.
5. El alumno carga la respuesta en *Resumen para tu docente*.

## Créditos

- Tipografías Inter y Space Grotesk, con licencia SIL Open Font License 1.1 (ver `fonts/`).
- Tipos de jugador según la escala Hexad: Tondello, G. F., Wehbe, R. R., Diamond, L., Busch, M., Marczewski, A. y Nacke, L. E. (2016). The gamification user types Hexad scale. En *Proceedings of the 2016 Annual Symposium on Computer-Human Interaction in Play* (pp. 229–243). ACM. https://doi.org/10.1145/2967934.2968082. Validación en español: Tondello, G. F., Mora, A., Marczewski, A. y Nacke, L. E. (2019). Empirical validation of the gamification user types Hexad scale in English and Spanish. *International Journal of Human-Computer Studies, 127*, 95–111. https://doi.org/10.1016/j.ijhcs.2018.10.002. Violingo no reproduce los ítems de la escala.

## Derechos

© 2026 Albert Grimalt Oliver. Todos los derechos reservados.

Este repositorio es público para poder publicar la demostración, pero no tiene licencia de uso: no se concede permiso para copiar, modificar ni distribuir su contenido sin autorización expresa del autor.
