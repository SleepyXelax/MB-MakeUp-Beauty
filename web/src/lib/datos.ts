/**
 * Lectura del contenido que edita la administración (servicios, cursos, productos, ofertas).
 * Cada página se genera con los datos de ejemplo de src/data (rápido y visible en Google) y, al abrirse,
 * los sustituye por los de Firestore si Firebase está configurado.
 */
import { onMounted, shallowRef, type ShallowRef } from 'vue';
import { firebase, firebaseActivo } from './firebase';

/** Colección pública filtrada por su campo de visibilidad (las reglas exigen ese filtro). */
export function usarColeccion<T extends { id: string }>(nombre: string, campoVisible: 'activo' | 'activa', semilla: T[]): ShallowRef<T[]> {
  const datos = shallowRef<T[]>(semilla);
  onMounted(async () => {
    if (!firebaseActivo) return;
    try {
      const [{ db }, { collection, getDocs, query, where }] = await Promise.all([firebase(), import('firebase/firestore')]);
      const r = await getDocs(query(collection(db, nombre), where(campoVisible, '==', true)));
      if (!r.empty) datos.value = r.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
    } catch {
      /* Sin conexión: seguimos con los datos publicados. */
    }
  });
  return datos;
}

export function usarDocumento<T>(ruta: string, semilla: T): ShallowRef<T> {
  const datos = shallowRef<T>(semilla);
  onMounted(async () => {
    if (!firebaseActivo) return;
    try {
      const [{ db }, { doc, getDoc }] = await Promise.all([firebase(), import('firebase/firestore')]);
      const r = await getDoc(doc(db, ruta));
      if (r.exists()) datos.value = r.data() as T;
    } catch {
      /* Sin conexión: seguimos con los datos publicados. */
    }
  });
  return datos;
}
