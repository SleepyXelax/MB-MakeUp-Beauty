<script setup lang="ts">
/** Tienda de merch: productos activos y compra con el mismo panel de pago (tarjeta por SumUp). */
import { computed, ref } from 'vue';
import type { Producto } from '@mb/modelo';
import { usarColeccion } from '../../lib/datos';
import { dinero } from '../../lib/formato';
import PanelPago from '../pago/PanelPago.vue';

const props = defineProps<{ semilla: Producto[] }>();
const productos = usarColeccion<Producto>('productos', 'activo', props.semilla);
const ordenados = computed(() => [...productos.value].sort((a, b) => a.orden - b.orden));

const elegido = ref<Producto | null>(null);
const cantidad = ref(1);
const agotado = (p: Producto) => p.existencias !== null && p.existencias < 1;
function comprar(p: Producto) {
  cantidad.value = 1;
  elegido.value = p;
}
const peticion = computed(() =>
  elegido.value ? { funcion: 'crearPedido' as const, datos: { productoId: elegido.value.id, cantidad: cantidad.value, metodoPago: 'tarjeta' as const } } : null,
);
const detalles = computed(() =>
  elegido.value ? [elegido.value.descripcion, `${cantidad.value} × ${dinero(elegido.value.precio)}`, 'Recogida en el salón (envíos: próximamente).'] : [],
);
</script>

<template>
  <ul class="rejilla">
    <li v-for="p in ordenados" :key="p.id" class="tarjeta-sitio producto">
      <img v-if="p.imagen" :src="p.imagen" :alt="p.nombre" width="400" height="400" loading="lazy" />
      <div v-else class="sin-foto" aria-hidden="true"><span>MB</span></div>
      <h3>{{ p.nombre }}</h3>
      <p class="desc">{{ p.descripcion }}</p>
      <p class="precio-grande">{{ dinero(p.precio) }}</p>
      <button type="button" class="boton boton--ancho" :disabled="agotado(p)" @click="comprar(p)">
        {{ agotado(p) ? 'Agotado' : 'Comprar' }}<span class="sr"> {{ p.nombre }}</span>
      </button>
    </li>
  </ul>
  <PanelPago :abierto="elegido !== null" :titulo="elegido?.nombre ?? ''" :detalles="detalles" :peticion="peticion" @cerrar="elegido = null" />
</template>

<style scoped>
.producto { display: flex; flex-direction: column; gap: 0.35rem; }
.producto img, .sin-foto { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 0.6rem; }
.sin-foto { display: grid; place-items: center; background: linear-gradient(135deg, var(--crema), var(--taupe-suave)); }
.sin-foto span { font: 600 3rem var(--serif); color: var(--papel); }
.producto h3 { margin: 0.4rem 0 0; }
.desc { margin: 0; color: var(--taupe-oscuro); flex: 1; }
.precio-grande { margin: 0.2rem 0 0.5rem; }
</style>
