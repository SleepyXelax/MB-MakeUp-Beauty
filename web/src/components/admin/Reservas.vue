<script setup lang="ts">
/** Reservas recibidas: confirmar o rechazar (lo hace una Cloud Function) y avisar por WhatsApp. */
import { httpsCallable } from 'firebase/functions';
import { onMounted, ref } from 'vue';
import { enlaceWhatsApp, formatearDinero, type Centimos } from '@kit/nucleo';
import { firebase, firebaseActivo } from '../../lib/firebase';
import { listar, sembrarDemo, type Doc } from '../../lib/almacenAdmin';

interface Reserva extends Doc {
  servicioNombre: string;
  senal: Centimos;
  estado: 'solicitada' | 'confirmada' | 'rechazada';
  estadoPago?: string;
  clienta: { nombre: string; apellido?: string; telefono: string; alergias?: string; indicaciones?: string };
}
const reservas = ref<Reserva[]>([]);
const error = ref('');

async function cargar() {
  sembrarDemo('reservas', [
    { id: 'demo-r1', servicioNombre: 'Manicura semipermanente', senal: 200, estado: 'solicitada', estadoPago: 'pagado', clienta: { nombre: 'Lucía', apellido: 'Ejemplo', telefono: '600 00 00 00', alergias: 'Ninguna', indicaciones: 'Uñas cortas' } },
  ]);
  reservas.value = (await listar('reservas', 'creadoEn', 50)) as Reserva[];
}
onMounted(cargar);

async function decidir(r: Reserva, decision: 'confirmada' | 'rechazada') {
  error.value = '';
  if (!firebaseActivo) {
    r.estado = decision;
    return;
  }
  try {
    await httpsCallable((await firebase()).functions, 'decidirReserva')({ reservaId: r.id, decision });
    await cargar();
  } catch (e) {
    error.value = (e as Error).message;
  }
}
const aviso = (r: Reserva) =>
  enlaceWhatsApp(
    r.clienta.telefono,
    r.estado === 'rechazada'
      ? `Hola ${r.clienta.nombre}, lo sentimos: no podemos atenderte para «${r.servicioNombre}» en esas fechas. Te devolvemos la señal.`
      : `Hola ${r.clienta.nombre}, ¡tu cita de «${r.servicioNombre}» está confirmada! Te esperamos el día … a las … .`,
  );
const ESTADO_PAGO: Record<string, string> = { pagado: 'Señal pagada', pendiente: 'Pago pendiente', fallido: 'Pago fallido', caducado: 'Pago caducado' };
</script>

<template>
  <section>
    <h2>Reservas</h2>
    <p v-if="error" class="aviso aviso--error" role="alert">{{ error }}</p>
    <p v-if="!reservas.length" class="vacio">No hay reservas todavía.</p>
    <ul class="lista">
      <li v-for="r in reservas" :key="r.id" class="tarjeta-sitio">
        <p class="estado" :data-estado="r.estado">{{ r.estado }} · {{ ESTADO_PAGO[r.estadoPago ?? 'pendiente'] }}</p>
        <h3>{{ r.servicioNombre }}</h3>
        <p>{{ r.clienta.nombre }} {{ r.clienta.apellido }} · {{ r.clienta.telefono }}</p>
        <p v-if="r.clienta.alergias" class="dato">Alergias: {{ r.clienta.alergias }}</p>
        <p v-if="r.clienta.indicaciones" class="dato">Indicaciones: {{ r.clienta.indicaciones }}</p>
        <p class="dato">Señal: {{ formatearDinero(r.senal) }}</p>
        <div class="acciones">
          <template v-if="r.estado === 'solicitada'">
            <button type="button" class="boton" @click="decidir(r, 'confirmada')">Confirmar</button>
            <button type="button" class="boton boton--suave" @click="decidir(r, 'rechazada')">Rechazar</button>
          </template>
          <a v-if="aviso(r)" class="boton boton--oliva" :href="aviso(r)!" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.lista { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
.lista p { margin: 0 0 0.2rem; }
.estado { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--oliva); font-weight: 600; }
.estado[data-estado='rechazada'] { color: #a3392f; }
h3 { margin: 0.2rem 0; }
.dato { font-size: 0.92rem; color: var(--taupe-oscuro); }
.acciones { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.6rem; }
.vacio { color: var(--taupe); }
</style>
