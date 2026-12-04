<script setup>
// Imagen de un tratamiento. Mientras no haya foto real (imagen: null en servicios.json)
// se dibuja una ilustración provisional con el icono del bloque.
defineProps({
  icono: { type: String, required: true },
  imagen: { type: String, default: null },
  alt: { type: String, default: '' },
  tono: { type: Number, default: 0 },
});

// Trazos de 48×48, solo líneas, para que encajen con el estilo fino del logotipo.
const ICONOS = {
  pintalabios: ['M16 26h16v16a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z', 'M19 26v-8h10v8', 'M19 18v-6l10-5v11', 'M16 32h16'],
  esmalte: ['M20 6h8v12h-8z', 'M18 18h12v4H18z', 'M15 22h18a3 3 0 0 1 3 3v14a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V25a3 3 0 0 1 3-3z', 'M17 30c4 2 10 2 14 0'],
  flor: ['M24 40c-8-6-10-16 0-28 10 12 8 22 0 28z', 'M24 40C15 40 6 35 5 25c8 0 15 5 19 15z', 'M24 40c9 0 18-5 19-15-8 0-15 5-19 15z', 'M14 44h20'],
  ojo: ['M4 26c8-12 32-12 40 0-8 12-32 12-40 0z', 'M24 20a6 6 0 1 1 0 12 6 6 0 0 1 0-12z', 'M10 18l-3-4', 'M17 15l-2-5', 'M24 14V8', 'M31 15l2-5', 'M38 18l3-4'],
  rostro: ['M24 6c8 0 13 7 13 17s-6 19-13 19-13-9-13-19S16 6 24 6z', 'M17 22c2 2 5 2 7 0', 'M25 22c2 2 5 2 7 0', 'M20 33c3 2 6 2 9 0', 'M24 24v4'],
  labios: ['M5 25c6-9 13-11 19-6 6-5 13-3 19 6-7 11-31 11-38 0z', 'M5 25c12 3 26 3 38 0'],
  hoja: ['M10 38c0-18 12-29 30-30 0 18-11 30-30 30z', 'M10 38l20-20', 'M18 30h8', 'M22 26v-8'],
  destello: ['M22 8c1 10 6 15 16 16-10 1-15 6-16 16-1-10-6-15-16-16 10-1 15-6 16-16z', 'M38 4c.5 3 2 4.5 5 5-3 .5-4.5 2-5 5-.5-3-2-4.5-5-5 3-.5 4.5-2 5-5z'],
  regalo: ['M8 20h32v8H8z', 'M10 28h28v14H10z', 'M24 20v22', 'M24 20c-5-9-12-8-11-3s6 3 11 3', 'M24 20c5-9 12-8 11-3s-6 3-11 3'],
};
</script>

<template>
  <div class="ilustracion" :class="`tono-${tono % 3}`">
    <img v-if="imagen" :src="imagen" :alt="alt" loading="lazy" decoding="async" />
    <svg v-else viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path v-for="(d, i) in ICONOS[icono] ?? ICONOS.destello" :key="i" :d="d" />
    </svg>
  </div>
</template>

<style scoped>
.ilustracion {
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
  border-radius: 0.6em;
  aspect-ratio: 1;
  background: radial-gradient(circle at 30% 25%, var(--crema-claro), var(--crema) 60%, var(--crema-oscuro));
  box-shadow: inset 0 0 0 1px rgb(149 125 106 / 0.18);
}
.tono-1 { background: radial-gradient(circle at 70% 25%, #f1ebe4, #ddd0c4 65%, #cdbcae); }
.tono-2 { background: radial-gradient(circle at 40% 70%, #eceee4, #d9dccb 60%, #c3c9b0); }
.ilustracion::after {
  /* Brillo diagonal suave, como papel satinado */
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgb(255 255 255 / 0.35), transparent 45%);
  pointer-events: none;
}
img { width: 100%; height: 100%; object-fit: cover; }
svg {
  width: 46%;
  height: 46%;
  fill: none;
  stroke: var(--taupe-oscuro);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.75;
}
.tono-2 svg { stroke: var(--oliva); }
</style>
