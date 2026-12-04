<script setup lang="ts">
/**
 * Sección de servicios: el libro interactivo (ya desarrollado) + el panel de reserva y pago.
 * La carta se genera con src/data/servicios.json y, si la administración la ha editado,
 * se sustituye por la de Firestore (catalogo/servicios).
 */
import { computed, onMounted, ref } from 'vue';
import { formatearDinero } from '@kit/nucleo';
import { buscarServicio, importeSenal, type CatalogoServicios, type Servicio } from '@mb/modelo';
import { usarDocumento } from '../../lib/datos';
import LibroServicios from '../libro/LibroServicios.vue';
import PanelPago from '../pago/PanelPago.vue';
import { formatoPrecio } from '../../lib/libro.js';

const props = defineProps<{ datos: CatalogoServicios }>();
const catalogo = usarDocumento<CatalogoServicios>('catalogo/servicios', props.datos);
const ajustes = usarDocumento<{ senalPorcentaje: number }>('ajustes/negocio', { senalPorcentaje: 10 });

const elegido = ref<Servicio | null>(null);
// /servicios/?reservar=<id> (desde las sugerencias de la cuenta) abre directamente el panel de ese servicio.
onMounted(() => {
  const id = new URLSearchParams(window.location.search).get('reservar');
  if (id) elegido.value = buscarServicio(catalogo.value, id)?.servicio ?? null;
});
const detalles = computed(() => {
  const s = elegido.value;
  if (!s) return [];
  const pct = ajustes.value.senalPorcentaje;
  return [
    `${formatoPrecio(s)} · ${s.duracion}`,
    `Hoy pagas la señal (${pct} %): ${formatearDinero(importeSenal(s, pct))}. El resto, en el salón.`,
    'Te confirmaremos el día y la hora por WhatsApp.',
  ];
});
const peticion = computed(() =>
  elegido.value ? { funcion: 'crearReserva' as const, datos: { servicioId: elegido.value.id, metodoPago: 'tarjeta' as const } } : null,
);
// Si cambia la carta (llega la de Firestore), el libro se vuelve a montar para repaginar.
const clave = computed(() => JSON.stringify(catalogo.value.bloques.map((b) => b.secciones.map((s) => s.servicios.length))));
</script>

<template>
  <LibroServicios :key="clave" :datos="catalogo" @reservar="(s: Servicio) => (elegido = s)" />
  <PanelPago :abierto="elegido !== null" :titulo="elegido ? `Reservar: ${elegido.nombre}` : ''" :detalles="detalles" :peticion="peticion" @cerrar="elegido = null" />
</template>
