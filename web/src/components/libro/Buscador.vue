<script setup>
import { computed, ref, watch } from 'vue';
import { buscar, formatoPrecio } from '../../lib/libro.js';

const props = defineProps({ indice: { type: Array, required: true } });
const emit = defineEmits(['elegir']);

const consulta = ref('');
const abierto = ref(false);
const activo = ref(-1);
const resultados = computed(() => buscar(props.indice, consulta.value));
watch(consulta, () => {
  abierto.value = true;
  activo.value = resultados.value.length ? 0 : -1;
});

function elegir(r) {
  emit('elegir', r.servicio.id);
  abierto.value = false;
  consulta.value = '';
}
function teclas(ev) {
  const n = resultados.value.length;
  if (ev.key === 'ArrowDown' && n) { ev.preventDefault(); abierto.value = true; activo.value = (activo.value + 1) % n; }
  else if (ev.key === 'ArrowUp' && n) { ev.preventDefault(); activo.value = (activo.value - 1 + n) % n; }
  else if (ev.key === 'Enter' && abierto.value && resultados.value[activo.value]) { ev.preventDefault(); elegir(resultados.value[activo.value]); }
  else if (ev.key === 'Escape') { abierto.value = false; }
}
const mostrarLista = computed(() => abierto.value && consulta.value.trim() !== '');
</script>

<template>
  <div class="buscador" @focusout="(e) => !$el.contains(e.relatedTarget) && (abierto = false)">
    <label for="buscar-tratamiento" class="etiqueta">Busca un tratamiento</label>
    <div class="campo">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
      <input
        id="buscar-tratamiento"
        v-model="consulta"
        type="search"
        autocomplete="off"
        spellcheck="false"
        placeholder="Manicura, lifting, hydrafacial…"
        role="combobox"
        aria-autocomplete="list"
        aria-controls="resultados-busqueda"
        :aria-expanded="mostrarLista"
        :aria-activedescendant="mostrarLista && activo >= 0 ? `res-${activo}` : undefined"
        @keydown="teclas"
        @focus="abierto = true"
      />
      <button v-if="consulta" type="button" class="borrar" aria-label="Borrar búsqueda" @click="consulta = ''">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
    <!-- :hidden en vez de v-show: v-show pinta style="display:none", que la CSP bloquea -->
    <ul :hidden="!mostrarLista" id="resultados-busqueda" role="listbox" class="lista" aria-label="Resultados">
      <li
        v-for="(r, i) in resultados"
        :id="`res-${i}`"
        :key="r.servicio.id"
        role="option"
        :aria-selected="i === activo"
        :class="{ activo: i === activo }"
        @mousedown.prevent="elegir(r)"
        @mousemove="activo = i"
      >
        <span class="r-nombre">{{ r.servicio.nombre }}</span>
        <span class="r-donde">{{ r.bloque.nombre }}<template v-if="r.seccion !== r.bloque.nombre"> · {{ r.seccion }}</template></span>
        <span class="r-precio">{{ formatoPrecio(r.servicio) }}</span>
      </li>
      <li v-if="!resultados.length" class="vacio" role="presentation">No hay tratamientos con «{{ consulta }}».</li>
    </ul>
    <p class="sr" aria-live="polite">{{ mostrarLista ? `${resultados.length} resultados` : '' }}</p>
  </div>
</template>

<style scoped>
.buscador { position: relative; width: min(560px, 100%); margin-inline: auto; padding-inline: 16px; z-index: 30; }
.etiqueta { display: block; text-align: center; font-family: var(--script); font-size: 1.9rem; color: var(--taupe); line-height: 1; margin-bottom: 0.35rem; }
.campo { position: relative; }
.campo > svg { position: absolute; left: 1rem; top: 50%; translate: 0 -50%; width: 1.15rem; fill: none; stroke: var(--taupe); stroke-width: 1.6; stroke-linecap: round; }
input {
  width: 100%; box-sizing: border-box; padding: 0.85rem 1.2rem 0.85rem 2.8rem;
  font: inherit; font-size: 1rem; color: var(--tinta);
  background: var(--papel); border: 1px solid var(--taupe-suave); border-radius: 99em;
  box-shadow: 0 6px 20px -12px rgb(74 61 52 / 0.45);
  transition: border-color 0.2s, box-shadow 0.2s;
}
input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
.borrar { all: unset; position: absolute; right: 0.6rem; top: 50%; translate: 0 -50%; width: 2rem; height: 2rem; display: grid; place-items: center; border-radius: 50%; cursor: pointer; color: var(--taupe); }
.borrar:hover { background: var(--crema); }
.borrar:focus-visible { outline: 2px solid var(--oliva); }
.borrar svg { width: 0.95rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
input::placeholder { color: #a8978a; }
input:focus { outline: none; border-color: var(--oliva); box-shadow: 0 0 0 3px rgb(106 117 81 / 0.25); }
.lista[hidden] { display: none; }
.lista {
  position: absolute; left: 16px; right: 16px; top: calc(100% + 0.4rem); margin: 0; padding: 0.35rem; list-style: none;
  background: var(--papel); border: 1px solid var(--linea); border-radius: 1rem;
  box-shadow: 0 18px 40px -18px rgb(74 61 52 / 0.5); max-height: min(60vh, 26rem); overflow-y: auto;
}
li[role='option'] { display: grid; grid-template-columns: 1fr auto; column-gap: 1rem; padding: 0.6rem 0.8rem; border-radius: 0.7rem; cursor: pointer; }
li.activo { background: var(--crema); }
.r-nombre { font-family: var(--serif); font-size: 1.12rem; font-weight: 600; }
.r-precio { grid-row: 1 / 3; grid-column: 2; align-self: center; font-family: var(--serif); font-weight: 600; white-space: nowrap; }
.r-donde { font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--taupe); }
.vacio { padding: 0.8rem; color: var(--taupe-oscuro); text-align: center; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
