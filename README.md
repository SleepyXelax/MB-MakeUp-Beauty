# MB Makeup&Beauty — web y app de gestión

Web de **MB Makeup&Beauty by Mirian Barrios** (Pueblo Nuevo, San Roque), pensada sobre todo para el **móvil**
(Android e iPhone). Construida con el **Kit-Herramientas-Desarrollo-Web**: mismas reglas de código y seguridad
(ver `docs/decisiones/` y el `CLAUDE.md` del Kit).

| Carpeta | Qué hay |
|---|---|
| `web/` | Frontend: **Astro + Vue** (TypeScript) |
| `functions/` | Backend: **Cloud Functions en Node 22** (TypeScript): reservas, pedidos, pagos con SumUp y panel |
| `modelo/` | Contrato de datos compartido por web y backend: tipos, validaciones, señal y sugerencias |
| `paquetes/` | Paquetes del Kit (`nucleo`, `i18n`, `ui`) |
| `firestore.rules`, `storage.rules` | Reglas de seguridad (denegar por defecto) |
| `pruebas/reglas/` | Pruebas de las reglas con el emulador |

## Secciones de la web

| Ruta | Sección |
|---|---|
| `/` | Inicio con accesos a todas las secciones |
| `/servicios/` | Libro de servicios + reserva y pago de la señal (con cuenta o como **invitada**) |
| `/cuenta/` | Cuenta de la clienta, con **selector lateral derecho**: *Inicio* (tratamientos anteriores con fotos, sugerencias, avisos) y *Mis datos* |
| `/tienda/` | Tienda de merch |
| `/formaciones/` | Formaciones por modalidad (presencial, online, personalizada): duración, precio y qué incluye |
| `/preguntas-frecuentes/` | Preguntas frecuentes |
| `/admin/` | Panel: reservas, clientas, anuncios por WhatsApp, servicios, formaciones, tienda, ofertas y ajustes |

Abajo, siempre visible: Instagram, TikTok, WhatsApp y llamar.

**Modalidad invitada:** al reservar sin cuenta se piden nombre, apellido, teléfono y alergias conocidas
(con consentimiento expreso), y opcionalmente email e indicación previa al servicio. Debajo se explica qué
ventajas da tener cuenta.

**WhatsApp:** los botones del panel abren `wa.me` con el chat de la clienta y el mensaje escrito. **No se envía
nada solo**: la dueña pulsa «Enviar» en WhatsApp.

**Pagos:** solo tarjeta con SumUp (página de pago de SumUp). SumUp online no ofrece Bizum ni transferencia en
España; ver `docs/decisiones/0005-esqueleto-web-movil.md`.

## Puesta en marcha

Necesitas Node 22.12 o superior, pnpm 10 (`corepack enable`) y, para las pruebas de reglas, Java 21.

```bash
pnpm install
pnpm dev              # web en http://localhost:4321 (también accesible desde el móvil en la misma wifi)
pnpm comprobar        # lint, tipos, pruebas, compilación y revisión de lo publicable
pnpm test:reglas      # reglas de Firestore con el emulador
```

La web ya está conectada al proyecto de Firebase `mbmakeupandbeauty-737b2` (`web/src/lib/firebase.ts` y
`.firebaserc`). Con `PUBLIC_FIREBASE_DESACTIVADO=true` en `web/.env` funciona en **modo demostración** (datos
ficticios, sin cuentas ni pagos). Para que todo funcione:

1. En la consola: plan Blaze, Authentication (correo/contraseña), Firestore y Storage en `europe-southwest1`.
2. Publica reglas y functions (lo hace Sleepy): `firebase deploy --only firestore,storage,functions`.
3. Copia `functions/.env.ejemplo` a `functions/.env.<id-del-proyecto>` con el código de comercio de SumUp.
4. Guarda la clave de SumUp en Secret Manager: `firebase functions:secrets:set SUMUP_API_KEY` (lo hace Sleepy).
5. Da el rol de administración: `node functions/scripts/hacer-admin.mjs correo@ejemplo.com`.

Publicar (lo hace Sleepy): `pnpm build && firebase deploy --project pruebas`.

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
| `web/src/data/servicios.json` | Bloques, secciones y servicios (copiados de Booksy, fecha en `fuente.consultado`) |
| `web/src/lib/libro.js` | Paginación, búsqueda y formato de precios (sin dependencias del navegador) |
| `web/src/components/libro/LibroServicios.vue` | El libro: estado, animación del paso de hoja, teclado y gestos |
| `web/src/components/libro/Pagina.vue` | Diseño de cada tipo de página (portada, índice, apertura, tratamientos, contraportada) |
| `web/src/components/libro/Buscador.vue` | Buscador accesible (combobox) |
| `web/src/components/libro/Marcapaginas.vue` | Cintas de marcapáginas |
| `web/src/components/libro/Ilustracion.vue` | Foto del tratamiento o ilustración provisional |
| `web/tools/comprobar-servicios.mjs` | Comprobaciones automáticas de datos y paginación |

### Cómo editar servicios

1. Edita `web/src/data/servicios.json`. Cada servicio necesita `id` único, `nombre`, `precio` (número), `precioDesde` (`true` si en Booksy aparece con «+»), `duracion` (p. ej. `"1h 30min"`) e `imagen`.
2. Las secciones con `"diseno": "lista"` se muestran como lista de precios sin foto (depilación, láser).
3. Ejecuta `pnpm --filter @mb/web check:datos`. La paginación se recalcula sola.

### Fotos de los tratamientos

Ahora todas las imágenes son **ilustraciones provisionales** (`"imagen": null`). Para poner una foto real:

1. Guárdala en `web/public/img/servicios/` en WebP, cuadrada, ~600×600 px.
2. En el servicio, pon `"imagen": "/img/servicios/nombre-del-archivo.webp"`.
