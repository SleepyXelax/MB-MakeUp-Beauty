<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { aplicarTema, temaActual, type Tema } from '../tema';

const props = defineProps<{ etiquetaCambiar: string; etiquetaClaro: string; etiquetaOscuro: string }>();
const tema = ref<Tema>('light');

onMounted(() => {
  tema.value = temaActual();
});

function alternar() {
  tema.value = tema.value === 'dark' ? 'light' : 'dark';
  aplicarTema(tema.value);
}
</script>

<template>
  <button
    type="button"
    class="selector-tema"
    :aria-label="props.etiquetaCambiar"
    :aria-pressed="tema === 'dark'"
    :title="tema === 'dark' ? props.etiquetaClaro : props.etiquetaOscuro"
    @click="alternar"
  >
    <svg v-if="tema === 'dark'" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </g>
    </svg>
    <svg v-else viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  </button>
</template>

<style scoped>
.selector-tema {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 1px solid var(--color-borde);
  background: transparent;
  color: var(--color-texto);
  cursor: pointer;
}
</style>
