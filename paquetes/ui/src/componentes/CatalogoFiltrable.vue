<script setup lang="ts">
/**
 * Catálogo genérico con filtro por categoría y buscador: sirve para servicios de un salón,
 * la carta de una cafetería o los productos de una tienda.
 * Todo el texto se pinta con {{ }} (Vue lo escapa): nunca v-html.
 */
import { computed, ref } from 'vue';

export interface ElementoCatalogo {
  id: string;
  categoria: string;
  nombre: string;
  detalle?: string;
  precio: string;
  duracion?: string;
}

const props = defineProps<{
  categorias: { id: string; nombre: string }[];
  elementos: ElementoCatalogo[];
  textos: { buscar: string; todas: string; sinResultados: string; filtrar: string };
}>();

const categoriaActiva = ref<string>('');
const busqueda = ref('');

const normalizar = (t: string) =>
  t
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const visibles = computed(() => {
  const q = normalizar(busqueda.value.trim());
  return props.elementos.filter(
    (e) =>
      (!categoriaActiva.value || e.categoria === categoriaActiva.value) &&
      (!q || normalizar(`${e.nombre} ${e.detalle ?? ''}`).includes(q)),
  );
});

const grupos = computed(() =>
  props.categorias
    .map((c) => ({ ...c, elementos: visibles.value.filter((e) => e.categoria === c.id) }))
    .filter((g) => g.elementos.length > 0),
);
</script>

<template>
  <div class="catalogo">
    <div class="catalogo__controles">
      <label class="catalogo__buscar">
        <span class="visualmente-oculto">{{ textos.buscar }}</span>
        <input v-model="busqueda" type="search" :placeholder="textos.buscar" autocomplete="off" maxlength="60" />
      </label>
      <div class="catalogo__chips" role="group" :aria-label="textos.filtrar">
        <button type="button" :aria-pressed="categoriaActiva === ''" @click="categoriaActiva = ''">
          {{ textos.todas }}
        </button>
        <button
          v-for="c in categorias"
          :key="c.id"
          type="button"
          :aria-pressed="categoriaActiva === c.id"
          @click="categoriaActiva = c.id"
        >
          {{ c.nombre }}
        </button>
      </div>
    </div>

    <p v-if="grupos.length === 0" class="catalogo__vacio" role="status">{{ textos.sinResultados }}</p>

    <section v-for="g in grupos" :key="g.id" class="catalogo__grupo" :aria-labelledby="`cat-${g.id}`">
      <h2 :id="`cat-${g.id}`">{{ g.nombre }}</h2>
      <ul>
        <li v-for="e in g.elementos" :key="e.id" class="catalogo__elemento">
          <div>
            <span class="catalogo__nombre">{{ e.nombre }}</span>
            <span v-if="e.detalle" class="catalogo__detalle">{{ e.detalle }}</span>
          </div>
          <div class="catalogo__datos">
            <span class="catalogo__precio">{{ e.precio }}</span>
            <span v-if="e.duracion" class="catalogo__duracion">{{ e.duracion }}</span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.catalogo__controles {
  position: sticky;
  top: 0;
  z-index: 2;
  padding-block: 1rem;
  background: var(--color-fondo);
  display: grid;
  gap: 0.75rem;
}
.catalogo__buscar input {
  width: 100%;
  min-height: 44px;
  padding: 0.5em 1em;
  border-radius: 999px;
  border: 1px solid var(--color-borde);
  background: var(--color-superficie);
  color: var(--color-texto);
  font: inherit;
}
.catalogo__chips {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.25rem;
  scrollbar-width: thin;
}
.catalogo__chips button {
  flex: none;
  min-height: 40px;
  padding: 0.35em 1em;
  border-radius: 999px;
  border: 1px solid var(--color-borde);
  background: transparent;
  color: var(--color-texto);
  font: inherit;
  font-size: 0.95rem;
  cursor: pointer;
}
.catalogo__chips button[aria-pressed='true'] {
  background: var(--color-acento);
  border-color: var(--color-acento);
  color: var(--color-acento-texto);
}
.catalogo__grupo {
  margin-top: 2rem;
}
.catalogo__grupo ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.catalogo__elemento {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 0;
  border-bottom: 1px solid var(--color-borde);
}
.catalogo__nombre {
  display: block;
  font-weight: 500;
}
.catalogo__detalle,
.catalogo__duracion {
  display: block;
  font-size: 0.9rem;
  color: var(--color-suave);
}
.catalogo__datos {
  text-align: right;
  white-space: nowrap;
}
.catalogo__precio {
  display: block;
  font-weight: 600;
}
.catalogo__vacio {
  margin-top: 2rem;
  color: var(--color-suave);
}
</style>
