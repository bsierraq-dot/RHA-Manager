# RHA Manager

Aplicación web de un solo archivo para gestionar y hacer seguimiento a los RHA (Road Hazards Assessments): rutas sobre un mapa de Colombia, vigencia calculada por fechas, puntos de interés, indicadores y exportación.

Página publicada: https://bsierraq-dot.github.io/RHA-Manager/ (el archivo `index.html` de este repositorio).

## Colores (solo cuatro)
- Verde: vigente
- Amarillo: vence en un mes o menos
- Rojo: vencido
- Negro: ruta prohibida (casilla manual del RHA)

## Estructura
- `index.html`: aplicación ya construida (es lo que sirve GitHub Pages).
- `src/app.src.html`: código fuente de la aplicación.
- `src/build.js`: une `leaflet.css` y `base.json` con el fuente, genera `RHA_Manager.html` y ejecuta las pruebas de las reglas de vigencia.
- `src/base.json`: mapa base incrustado (departamentos, ciudades y rutas nacionales; datos de OpenStreetMap y Natural Earth).
- `src/vias.js`: genera `base.json` a partir de descargas en bruto (no incluidas).

## Construir
```
node src/build.js
```
Genera `RHA_Manager.html`; para publicar, súbelo como `index.html`.

## Límites
- Los RHA se guardan en el navegador de cada persona. Usa "Exportar respaldo (JSON)".
- Las vías de referencia son de OpenStreetMap, no la fuente oficial de INVÍAS.
- El trazado por carretera usa el servicio público de demostración de OSRM, sin garantía de disponibilidad.
