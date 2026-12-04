<script setup lang="ts">
/**
 * Hoja inferior (bottom sheet) para pagar una reserva o un pedido.
 * Con cuenta: un toque. Sin cuenta: formulario de invitada. El importe lo calcula SIEMPRE el servidor;
 * aquí solo se muestra como información. El pago se hace en la página de SumUp (tarjeta).
 */
import { nextTick, onMounted, ref, watch } from 'vue';
import type { DatosInvitado, RespuestaCobro, SolicitudPedido, SolicitudReserva } from '@mb/modelo';
import { firebase, firebaseActivo } from '../../lib/firebase';
import { cargandoSesion, iniciarSesion, usuario } from '../../lib/sesion';
import FormInvitado from './FormInvitado.vue';

type Peticion = { funcion: 'crearReserva'; datos: Omit<SolicitudReserva, 'invitado'> } | { funcion: 'crearPedido'; datos: Omit<SolicitudPedido, 'invitado'> };

const props = defineProps<{
  abierto: boolean;
  titulo: string;
  /** Líneas de resumen: precio, duración, señal… */
  detalles: string[];
  peticion: Peticion | null;
}>();
const emit = defineEmits<{ cerrar: [] }>();

const dialogo = ref<HTMLDialogElement | null>(null);
const form = ref<InstanceType<typeof FormInvitado> | null>(null);
const enviando = ref(false);
const error = ref('');

onMounted(iniciarSesion);
watch(
  () => props.abierto,
  async (abierto) => {
    await nextTick();
    if (abierto && !dialogo.value?.open) {
      error.value = '';
      dialogo.value?.showModal();
    } else if (!abierto && dialogo.value?.open) dialogo.value.close();
  },
);

async function pagar() {
  if (!props.peticion) return;
  error.value = '';
  let invitado: DatosInvitado | undefined;
  if (!usuario.value) {
    const v = form.value?.validar();
    if (!v) return;
    invitado = v;
  }
  if (!firebaseActivo) {
    error.value = 'Modo demostración: el pago se activará cuando se conecten Firebase y SumUp.';
    return;
  }
  enviando.value = true;
  try {
    const [{ functions }, { httpsCallable }] = await Promise.all([firebase(), import('firebase/functions')]);
    const llamar = httpsCallable<unknown, RespuestaCobro>(functions, props.peticion.funcion);
    const { data } = await llamar({ ...props.peticion.datos, ...(invitado ? { invitado } : {}) });
    // Solo se redirige a la página de pago de SumUp (comprobado por si el servidor devolviera otra cosa).
    const destino = new URL(data.url);
    if (destino.protocol !== 'https:' || !/(^|\.)sumup\.com$/.test(destino.hostname)) throw new Error('Destino de pago inesperado');
    window.location.assign(destino.href);
  } catch (e) {
    const mensaje = (e as { message?: string }).message;
    error.value = mensaje && !mensaje.startsWith('internal') ? mensaje : 'No se ha podido iniciar el pago. Inténtalo de nuevo.';
    enviando.value = false;
  }
}
</script>

<template>
  <dialog ref="dialogo" class="hoja" :aria-labelledby="'panel-titulo'" @close="emit('cerrar')" @cancel="emit('cerrar')">
    <form method="dialog" class="hoja__cerrar">
      <button class="boton boton--suave" aria-label="Cerrar">✕</button>
    </form>
    <h2 id="panel-titulo">{{ titulo }}</h2>
    <ul class="detalles">
      <li v-for="d in detalles" :key="d">{{ d }}</li>
    </ul>

    <p v-if="cargandoSesion" class="aviso">Comprobando tu sesión…</p>
    <p v-else-if="usuario" class="aviso">Reservas con tu cuenta ({{ usuario.email }}).</p>
    <FormInvitado v-else ref="form" :pedir-alergias="peticion?.funcion === 'crearReserva'" :pedir-indicaciones="peticion?.funcion === 'crearReserva'" />

    <p v-if="error" class="aviso aviso--error" role="alert">{{ error }}</p>
    <div class="hoja__pie">
      <button type="button" class="boton boton--oliva boton--ancho" :disabled="enviando || cargandoSesion" @click="pagar">
        {{ enviando ? 'Abriendo el pago…' : 'Pagar con tarjeta' }}
      </button>
      <p class="seguro">Pago seguro con SumUp. No guardamos los datos de tu tarjeta.</p>
    </div>
  </dialog>
</template>

<style scoped>
.hoja {
  /* En móvil: hoja que sube desde abajo, a pantalla casi completa */
  margin: auto 0 0; width: 100%; max-width: 100%; max-height: 92dvh;
  border: 0; border-radius: 1.2rem 1.2rem 0 0; padding: 1.2rem 1rem calc(1rem + var(--seguro-abajo));
  background: var(--papel); color: var(--tinta); overflow-y: auto; overscroll-behavior: contain;
}
.hoja::backdrop { background: rgb(40 30 25 / 0.55); }
.hoja[open] { animation: subir 0.28s ease-out; }
@keyframes subir { from { transform: translateY(100%); } }
@media (min-width: 40rem) {
  .hoja { margin: auto; width: min(32rem, 100% - 2rem); border-radius: 1.2rem; }
}
.hoja__cerrar { position: sticky; top: 0; float: right; margin: -0.4rem -0.3rem 0 0; }
.hoja__cerrar .boton { width: 44px; padding: 0; }
h2 { margin-right: 3rem; }
.detalles { list-style: none; padding: 0; margin: 0 0 1rem; color: var(--taupe-oscuro); }
.hoja__pie { position: sticky; bottom: calc(-1rem - var(--seguro-abajo)); background: var(--papel); padding-block: 0.8rem; margin-top: 0.5rem; }
.seguro { font-size: 0.8rem; text-align: center; color: var(--taupe); margin: 0.5rem 0 0; }
</style>
