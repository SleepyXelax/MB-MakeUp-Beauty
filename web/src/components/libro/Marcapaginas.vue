<script setup>
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  bloques: { type: Array, required: true },
  activo: { type: String, default: null },
});
const emit = defineEmits(['elegir']);

// En móvil la fila se desplaza: mantenemos visible el marcapáginas activo.
const fila = ref(null);
watch(
  () => props.activo,
  async () => {
    await nextTick();
    // scrollTo sobre la fila (no scrollIntoView) para no desplazar la página entera.
    const ul = fila.value;
    const li = ul?.querySelector('[aria-current="true"]')?.parentElement;
    if (!ul || !li) return;
    const izquierda = li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ul.scrollTo({ left: Math.max(0, izquierda), behavior: suave ? 'smooth' : 'auto' });
  },
);
</script>

<template>
  <nav class="marcapaginas" aria-label="Marcapáginas: bloques de servicios">
    <ul ref="fila">
      <li v-for="(b, i) in bloques" :key="b.id" :class="`cinta-${i % 3}`">
        <button type="button" :aria-current="activo === b.id ? 'true' : undefined" @click="emit('elegir', b.id)">
          {{ b.marcapaginas }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.marcapaginas { width: 100%; min-width: 0; }
ul {
  list-style: none; margin: 0; padding: 0.9rem 0.25rem 0; position: relative; display: flex; justify-content: center; gap: 0.3rem;
  overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity;
}
ul::-webkit-scrollbar { display: none; }
li { flex: 0 0 auto; scroll-snap-align: center; }
button {
  --c: var(--taupe);
  all: unset; box-sizing: border-box; cursor: pointer; display: block;
  padding: 0.95rem 0.8rem 0.5rem; min-width: 4.6rem; text-align: center;
  font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--crema-claro);
  background: var(--c);
  /* Cinta de marcapáginas con muesca en V en la punta superior */
  clip-path: polygon(0 0, 50% 0.45rem, 100% 0, 100% 100%, 0 100%);
  box-shadow: inset 0 -6px 8px -6px rgb(0 0 0 / 0.35);
  transform: translateY(0.35rem);
  transition: transform 0.35s cubic-bezier(0.3, 0.7, 0.2, 1), filter 0.2s;
}
.cinta-1 button { --c: var(--oliva); }
.cinta-2 button { --c: var(--crema-oscuro); color: var(--tinta); }
button:hover { transform: translateY(0); filter: brightness(1.06); }
button[aria-current='true'] { transform: translateY(-0.55rem); font-weight: 600; }
button:focus-visible { outline: 2px solid var(--tinta); outline-offset: -4px; }
@media (max-width: 899px) {
  ul { justify-content: flex-start; padding-inline: 1rem; }
}
</style>
