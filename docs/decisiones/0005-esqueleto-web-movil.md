# 0005. Esqueleto de la web móvil de MB

Fecha: 4 de diciembre de 2026 · Estado: propuesta (pendiente de que Sleepy revise el PR)

Complementa las decisiones 0001-0004 del Kit-Herramientas-Desarrollo-Web.

## Estructura
- Este repositorio sigue la forma del Kit: `paquetes/` (copiados del Kit en su commit 14d0e3a: `nucleo`, `i18n`, `ui`),
  `modelo/` (contrato de datos de MB, compartido por web y servidor), `web/` (Astro + Vue) y `functions/`
  (Cloud Functions en Node 22 + TypeScript, región `europe-southwest1`, Madrid).
- `paquetes/nucleo` gana `whatsapp.ts` (genérico): conviene devolverlo al Kit.
- Solo español por ahora (el libro de servicios ya lo era). `@kit/i18n` queda disponible para añadir inglés.

## Móvil primero
- `viewport-fit=cover` y zonas seguras del iPhone (`env(safe-area-inset-*)`), `100dvh`, campos de 16 px (sin zoom en
  Safari), objetivos táctiles de 44 px, sin scroll horizontal a 360 y 390 px, manifiesto para «Añadir a inicio».
- El SDK de Firebase (~600 KB) se descarga bajo demanda: las páginas públicas no lo cargan al abrirse.

## Pagos: solo tarjeta (SumUp)
- SumUp online no ofrece Bizum ni transferencia en España (documentación consultada el 4/12/2026).
  Sleepy eligió «solo tarjeta por ahora». `METODOS_PAGO` en `modelo/src/tipos.ts` está preparado para añadir más.
- Al reservar se cobra la señal (10 %, editable en Ajustes del panel) con el Hosted Checkout de SumUp.
- Los avisos de SumUp no van firmados: siempre se consulta el checkout real antes de cambiar el libro de pagos.

## Alergias (dato de salud)
- La decisión 0004 decía «la web no guarda datos de salud». Sleepy pide ahora el campo «Alergias conocidas»
  obligatorio en la modalidad invitada. Se guarda solo con **consentimiento expreso** (casilla obligatoria y fecha),
  limitado a alergias (sin cuestionarios), visible solo para la clienta y la administración.
- Los cuestionarios y consentimientos del láser y la micropigmentación siguen en papel.
- Pendiente: texto legal de privacidad definitivo y plazo de conservación.

## WhatsApp
- Enlaces `https://wa.me/<número>?text=<mensaje>`: abren el chat con el mensaje escrito y **no envían nada**;
  la dueña pulsa «Enviar». Solo a clientas que aceptaron mensajes por WhatsApp.
