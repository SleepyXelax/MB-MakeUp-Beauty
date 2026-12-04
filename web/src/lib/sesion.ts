/**
 * Estado de sesión compartido por todas las islas de Vue de una página.
 * El rol de administración sale del token (custom claim «admin»), que solo puede poner un administrador;
 * aun así, cada acción de administración la vuelven a comprobar las reglas y las functions.
 */
import type { User } from 'firebase/auth';
import { ref, shallowRef } from 'vue';
import { firebase, firebaseActivo } from './firebase';

export const usuario = shallowRef<User | null>(null);
export const esAdmin = ref(false);
export const cargandoSesion = ref(firebaseActivo);

let iniciado = false;
export async function iniciarSesion() {
  if (iniciado || !firebaseActivo || typeof window === 'undefined') return;
  iniciado = true;
  const [{ auth }, { onAuthStateChanged }] = await Promise.all([firebase(), import('firebase/auth')]);
  onAuthStateChanged(auth, async (u) => {
    usuario.value = u;
    esAdmin.value = u ? (await u.getIdTokenResult()).claims.admin === true : false;
    cargandoSesion.value = false;
  });
}

export async function cerrarSesion() {
  const [{ auth }, { signOut }] = await Promise.all([firebase(), import('firebase/auth')]);
  await signOut(auth);
}
