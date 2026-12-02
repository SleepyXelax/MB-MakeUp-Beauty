# MB Makeup&Beauty — web

Sitio web de **MB Makeup&Beauty by Mirian Barrios** (Pueblo Nuevo, San Roque). Frontend con **Astro + Vue**.

## Puesta en marcha

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # genera dist/ (sitio estático)
npm run check:datos  # comprueba servicios.json, la paginación y la búsqueda
```

Requiere Node 22.23.4 o superior (lo exige Astro 7).

## Carta de servicios (`/servicios`)

Libro interactivo para explorar los tratamientos:

- **Paso de hoja en 3D** al avanzar o retroceder (flechas, teclado ←/→, Inicio/Fin, deslizar en móvil o clic en la esquina de la página).
- **Doble página** a partir de 900 px de ancho; **una página** en móvil.
- **Buscador** en la cabecera: sin distinguir tildes ni mayúsculas («pestanas» encuentra «pestañas»), palabras en cualquier orden. Al elegir un resultado, el libro pasa a su página y lo resalta.
- **Marcapáginas** con los grandes bloques (Maquillaje, Manicura, Pedicura…); el del bloque abierto se eleva.
- Respeta «reducir movimiento» del sistema: cambia de página sin animación.

### Archivos

| Archivo | Qué hace |
|---|---|
| `src/data/servicios.json` | Bloques, secciones y servicios (copiados de Booksy, fecha en `fuente.consultado`) |
| `src/lib/libro.js` | Paginación, búsqueda y formato de precios (sin dependencias del navegador) |
| `src/components/LibroServicios.vue` | El libro: estado, animación del paso de hoja, teclado y gestos |
| `src/components/Pagina.vue` | Diseño de cada tipo de página (portada, índice, apertura, tratamientos, contraportada) |
| `src/components/Buscador.vue` | Buscador accesible (combobox) |
| `src/components/Marcapaginas.vue` | Cintas de marcapáginas |
| `src/components/Ilustracion.vue` | Foto del tratamiento o ilustración provisional |
| `tools/comprobar-servicios.mjs` | Comprobaciones automáticas de datos y paginación |

### Cómo editar servicios

1. Edita `src/data/servicios.json`. Cada servicio necesita `id` único, `nombre`, `precio` (número), `precioDesde` (`true` si en Booksy aparece con «+»), `duracion` (p. ej. `"1h 30min"`) e `imagen`.
2. Las secciones con `"diseno": "lista"` se muestran como lista de precios sin foto (depilación, láser).
3. Ejecuta `npm run check:datos`. La paginación se recalcula sola.

### Fotos de los tratamientos

Ahora todas las imágenes son **ilustraciones provisionales** (`"imagen": null`). Para poner una foto real:

1. Guárdala en `public/img/servicios/` en WebP, cuadrada, ~600×600 px.
2. En el servicio, pon `"imagen": "/img/servicios/nombre-del-archivo.webp"`.
