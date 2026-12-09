# Violingo

Violingo: prototipo de un sistema gamificado para el estudio del violín, con misiones semanales, registro del estudio, grabaciones, rangos ligados a la rúbrica y vistas para alumnado, familias y docentes.

**Demostración:** https://illadellum.github.io/violingo/

## Estado del prototipo

| Paso | Contenido | Estado |
| --- | --- | --- |
| 1 | Ficha de datos y parámetros | Hecho |
| 2 | Mapa de pantallas | Hecho |
| 3 | Motor general y vista del alumno | Hecho |
| 4 | Vistas de la familia y del docente, editor de cursos y panel de parámetros | Pendiente |
| 5 | Curso de 3.º de EP (archivo privado) y vista de estudio de la programación | Pendiente |
| 6 | Modo de prueba real, simulador, revisión y guía | Pendiente |

## Qué incluye

- **Motor** (`js/engine/`): puntos de experiencia, rangos trimestrales, racha con día de descanso y comodines, modo pausa, colofonia, insignias, Liga Histórica, mínimos exigibles y alertas para el docente.
- **Estudio repartido:** el temporizador se puede pausar y retomar durante el día, y las sesiones se suman. La aplicación sugiere bloques cortos y reconoce los días con el estudio repartido: «más veces y menos tiempo, mejor que una vez y mucho tiempo».
- **Vista del alumno** (`js/views/alumno/`): inicio adaptado al tipo de jugador (Hexad), misión, estudiar, grabar y reflexionar, progreso, Liga Histórica, taller, temporada, itinerario y ajustes, con modo estudio para mayores de 14 años.
- **Iconos propios** (`js/ui/iconos.js`): emblemas de rango, insignias y medallas de la Liga dibujados en SVG.
- **Curso de ejemplo ficticio** (`data/curso-ejemplo.json`) para la demostración.

## Cursos privados

Cada curso es un archivo JSON con los once elementos de la plantilla. Los cursos basados en programaciones reales **no se suben a este repositorio**: se cargan desde *Ajustes → Cargar un archivo de curso* y se guardan solo en el navegador de quien los carga. El archivo `.gitignore` excluye `privado/` y `*.privado.json`.

## Privacidad

- La aplicación no tiene servidor ni cuentas: los datos se guardan en el navegador (localStorage).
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
