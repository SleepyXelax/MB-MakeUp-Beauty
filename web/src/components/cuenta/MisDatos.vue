<script setup lang="ts">
/** Datos de registro de la clienta, editables. El correo no se cambia aquí (va ligado al acceso). */
import { doc, setDoc } from 'firebase/firestore';
import { reactive, ref, watch } from 'vue';
import { LIMITES, validarInvitado, type PerfilClienta } from '@mb/modelo';
import { firebase } from '../../lib/firebase';
import { usuario } from '../../lib/sesion';
import { negocio } from '../../data/negocio';

const props = defineProps<{ perfil: PerfilClienta; demo: boolean }>();
const f = reactive({ ...props.perfil });
watch(
  () => props.perfil,
  (p) => Object.assign(f, p),
);
const estado = ref<'' | 'guardando' | 'guardado'>('');
const error = ref('');

async function guardar() {
  error.value = '';
  const v = validarInvitado({ nombre: f.nombre, apellido: f.apellidos, telefono: f.telefono, alergias: f.alergias, consentimientoSalud: true });
  if (!v.ok) {
    error.value = Object.values(v.errores)[0] ?? 'Revisa el formulario.';
    return;
  }
  if (props.demo || !usuario.value) {
    estado.value = 'guardado';
    return;
  }
  estado.value = 'guardando';
  try {
    const datos: PerfilClienta = { ...props.perfil, nombre: f.nombre.trim(), apellidos: f.apellidos.trim(), telefono: f.telefono.trim(), alergias: f.alergias.trim(), aceptaWhatsApp: f.aceptaWhatsApp };
    await setDoc(doc((await firebase()).db, 'clientas', usuario.value.uid), datos);
    estado.value = 'guardado';
  } catch {
    estado.value = '';
    error.value = 'No se han podido guardar los cambios.';
  }
}
</script>

<template>
  <section aria-labelledby="t-datos">
    <h1 id="t-datos">Mis datos</h1>
    <form class="tarjeta-sitio" novalidate @submit.prevent="guardar" @input="estado = ''">
      <div class="campo"><label for="d-nombre">Nombre</label><input id="d-nombre" v-model="f.nombre" autocomplete="given-name" :maxlength="LIMITES.nombre" /></div>
      <div class="campo"><label for="d-apellidos">Apellidos</label><input id="d-apellidos" v-model="f.apellidos" autocomplete="family-name" :maxlength="LIMITES.apellido" /></div>
      <div class="campo"><label for="d-tel">Teléfono</label><input id="d-tel" v-model="f.telefono" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" /></div>
      <div class="campo"><label for="d-email">Correo electrónico</label><input id="d-email" :value="f.email" type="email" readonly aria-describedby="d-email-n" /><p id="d-email-n" class="nota">Para cambiarlo, escríbenos.</p></div>
      <div class="campo"><label for="d-alergias">Alergias conocidas</label><textarea id="d-alergias" v-model="f.alergias" :maxlength="LIMITES.alergias"></textarea></div>
      <label class="casilla"><input v-model="f.aceptaWhatsApp" type="checkbox" /><span>Quiero recibir recordatorios y ofertas por WhatsApp.</span></label>
      <p v-if="error" class="aviso aviso--error" role="alert">{{ error }}</p>
      <p v-if="estado === 'guardado'" class="aviso" role="status">Cambios guardados{{ demo ? ' (demostración: no se guarda nada)' : '' }}.</p>
      <button class="boton boton--ancho" :disabled="estado === 'guardando'">Guardar cambios</button>
    </form>
    <p class="nota borrar">
      ¿Quieres que borremos tu cuenta y tus datos? Escríbenos por <a :href="negocio.whatsapp" target="_blank" rel="noopener noreferrer">WhatsApp</a> y lo hacemos.
    </p>
  </section>
</template>

<style scoped>
.nota { font-size: 0.85rem; color: var(--taupe); margin: 0; }
.borrar { margin-top: 1rem; }
input[readonly] { background: var(--crema-claro); color: var(--taupe-oscuro); }
</style>
