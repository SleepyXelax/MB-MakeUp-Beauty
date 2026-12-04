<script setup lang="ts">
/**
 * Entrar o crear cuenta (Firebase Auth con correo y contraseña).
 * Al registrarse se guarda el perfil en clientas/{uid}; las reglas validan cada campo.
 */
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { reactive, ref } from 'vue';
import { LIMITES, validarInvitado, type PerfilClienta } from '@mb/modelo';
import { firebase } from '../../lib/firebase';

const props = defineProps<{ registroInicial?: boolean }>();
const modo = ref<'entrar' | 'registro'>(props.registroInicial ? 'registro' : 'entrar');
const f = reactive({ email: '', clave: '', nombre: '', apellidos: '', telefono: '', alergias: '', consentimientoSalud: false, aceptaWhatsApp: true });
const error = ref('');
const aviso = ref('');
const enviando = ref(false);

const mensajeError = (codigo: string) =>
  ({
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Prueba a entrar.',
    'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
  })[codigo] ?? 'No se ha podido completar. Inténtalo de nuevo.';

async function enviar() {
  error.value = '';
  aviso.value = '';
  const { auth, db } = await firebase();
  if (modo.value === 'registro') {
    // Mismas reglas que la modalidad invitada para nombre, teléfono y alergias.
    const v = validarInvitado({ nombre: f.nombre, apellido: f.apellidos, telefono: f.telefono, alergias: f.alergias, consentimientoSalud: f.consentimientoSalud });
    if (!v.ok) {
      error.value = Object.values(v.errores)[0] ?? 'Revisa el formulario.';
      return;
    }
    if (f.clave.length < 8) {
      error.value = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }
  }
  enviando.value = true;
  try {
    if (modo.value === 'entrar') {
      await signInWithEmailAndPassword(auth, f.email.trim(), f.clave);
    } else {
      const cred = await createUserWithEmailAndPassword(auth, f.email.trim(), f.clave);
      const ahora = new Date().toISOString();
      const perfil: PerfilClienta = {
        nombre: f.nombre.trim(),
        apellidos: f.apellidos.trim(),
        telefono: f.telefono.trim(),
        email: cred.user.email ?? f.email.trim(),
        alergias: f.alergias.trim(),
        consentimientoSalud: ahora,
        aceptaWhatsApp: f.aceptaWhatsApp,
        creadoEn: ahora,
      };
      await setDoc(doc(db, 'clientas', cred.user.uid), perfil);
    }
  } catch (e) {
    error.value = mensajeError((e as { code?: string }).code ?? '');
  } finally {
    enviando.value = false;
  }
}

async function recordar() {
  error.value = '';
  if (!f.email) {
    error.value = 'Escribe tu correo y vuelve a pulsar.';
    return;
  }
  await sendPasswordResetEmail((await firebase()).auth, f.email.trim()).catch(() => undefined);
  // Mismo mensaje exista o no la cuenta: no revelamos qué correos están registrados.
  aviso.value = 'Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña.';
}
</script>

<template>
  <div class="acceso tarjeta-sitio">
    <div class="pestanas" role="tablist" aria-label="Acceso">
      <button role="tab" type="button" :aria-selected="modo === 'entrar'" @click="modo = 'entrar'">Entrar</button>
      <button role="tab" type="button" :aria-selected="modo === 'registro'" @click="modo = 'registro'">Crear cuenta</button>
    </div>

    <form novalidate @submit.prevent="enviar">
      <template v-if="modo === 'registro'">
        <div class="campo"><label for="r-nombre">Nombre</label><input id="r-nombre" v-model="f.nombre" autocomplete="given-name" :maxlength="LIMITES.nombre" required /></div>
        <div class="campo"><label for="r-apellidos">Apellidos</label><input id="r-apellidos" v-model="f.apellidos" autocomplete="family-name" :maxlength="LIMITES.apellido" required /></div>
        <div class="campo"><label for="r-tel">Teléfono</label><input id="r-tel" v-model="f.telefono" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required /></div>
      </template>
      <div class="campo"><label for="a-email">Correo electrónico</label><input id="a-email" v-model="f.email" type="email" inputmode="email" autocomplete="email" required /></div>
      <div class="campo">
        <label for="a-clave">Contraseña</label>
        <input id="a-clave" v-model="f.clave" type="password" :autocomplete="modo === 'registro' ? 'new-password' : 'current-password'" minlength="8" required />
      </div>
      <template v-if="modo === 'registro'">
        <div class="campo"><label for="r-alergias">Alergias conocidas</label><textarea id="r-alergias" v-model="f.alergias" :maxlength="LIMITES.alergias" placeholder="O «Ninguna»" required></textarea></div>
        <label class="casilla"><input v-model="f.consentimientoSalud" type="checkbox" /><span>Acepto que se guarden mis alergias para atenderme con seguridad. <a href="/privacidad/" target="_blank">Más información</a></span></label>
        <label class="casilla"><input v-model="f.aceptaWhatsApp" type="checkbox" /><span>Quiero recibir recordatorios y ofertas por WhatsApp.</span></label>
      </template>

      <p v-if="error" class="aviso aviso--error" role="alert">{{ error }}</p>
      <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
      <button class="boton boton--ancho" :disabled="enviando">{{ modo === 'entrar' ? 'Entrar' : 'Crear mi cuenta' }}</button>
      <button v-if="modo === 'entrar'" type="button" class="enlace" @click="recordar">He olvidado mi contraseña</button>
    </form>
  </div>
</template>

<style scoped>
.acceso { max-width: 28rem; margin-inline: auto; }
.pestanas { display: grid; grid-template-columns: 1fr 1fr; margin-bottom: 1rem; border-bottom: 1px solid var(--linea); }
.pestanas button { min-height: 44px; border: 0; background: none; font: 600 1rem var(--sans); color: var(--taupe); border-bottom: 3px solid transparent; cursor: pointer; }
.pestanas [aria-selected='true'] { color: var(--tinta); border-color: var(--oliva); }
.enlace { display: block; margin: 0.6rem auto 0; min-height: 44px; background: none; border: 0; color: var(--oliva); font: inherit; text-decoration: underline; cursor: pointer; }
</style>
