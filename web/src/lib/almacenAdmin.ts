/**
 * Acceso a datos del panel de administración. Con Firebase: Firestore (las reglas exigen el rol admin).
 * En modo demostración: memoria del navegador con datos ficticios, para poder ver el panel sin backend.
 */
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, type QueryConstraint } from 'firebase/firestore';
import { firebase, firebaseActivo } from './firebase';

export type Doc = Record<string, unknown> & { id: string };
const memoria = new Map<string, Map<string, Record<string, unknown>>>();
let contador = 0;

export function sembrarDemo(coleccion: string, docs: Doc[]) {
  if (firebaseActivo || memoria.has(coleccion)) return;
  memoria.set(coleccion, new Map(docs.map(({ id, ...d }) => [id, d])));
}

export async function listar(coleccion: string, ordenarPor?: string, maximo = 200): Promise<Doc[]> {
  if (!firebaseActivo) return [...(memoria.get(coleccion) ?? new Map())].map(([id, d]) => ({ ...d, id }));
  const filtros: QueryConstraint[] = [limit(maximo)];
  if (ordenarPor) filtros.unshift(orderBy(ordenarPor, 'desc'));
  const r = await getDocs(query(collection((await firebase()).db, coleccion), ...filtros));
  return r.docs.map((d) => ({ ...d.data(), id: d.id }));
}

export async function leer<T>(ruta: string): Promise<T | null> {
  if (!firebaseActivo) {
    const [c, id] = ruta.split('/');
    return (memoria.get(c ?? '')?.get(id ?? '') as T | undefined) ?? null;
  }
  const d = await getDoc(doc((await firebase()).db, ruta));
  return d.exists() ? (d.data() as T) : null;
}

/** Crea (sin id) o reemplaza (con id) un documento. Devuelve el id. */
export async function guardar(coleccion: string, id: string | null, datos: Record<string, unknown>): Promise<string> {
  if (!firebaseActivo) {
    const c = memoria.get(coleccion) ?? new Map();
    memoria.set(coleccion, c);
    const nuevoId = id ?? `demo-${++contador}`;
    c.set(nuevoId, datos);
    return nuevoId;
  }
  const { db } = await firebase();
  if (id) {
    await setDoc(doc(db, coleccion, id), datos);
    return id;
  }
  return (await addDoc(collection(db, coleccion), datos)).id;
}

export async function borrar(coleccion: string, id: string) {
  if (!firebaseActivo) {
    memoria.get(coleccion)?.delete(id);
    return;
  }
  await deleteDoc(doc((await firebase()).db, coleccion, id));
}
