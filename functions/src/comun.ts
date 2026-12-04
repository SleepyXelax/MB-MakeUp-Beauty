import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { buscarServicio, type CatalogoServicios, type DatosInvitado, type PerfilClienta } from '@mb/modelo';
import semillaServicios from '../../web/src/data/servicios.json';
import { SENAL_POR_DEFECTO } from './config';

if (!getApps().length) initializeApp();
export const db = getFirestore();

/** Los roles van en los «custom claims» del token (los pone un administrador con scripts/hacer-admin.mjs). */
export function exigirAdmin(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Inicia sesión.');
  if (request.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Solo para administración.');
  return request.auth.uid;
}

/** Catálogo vigente: el que edita la administración en Firestore, o la carta publicada si aún no hay. */
export async function catalogoServicios(): Promise<CatalogoServicios> {
  const doc = await db.doc('catalogo/servicios').get();
  return doc.exists ? (doc.data() as CatalogoServicios) : (semillaServicios as CatalogoServicios);
}

export function servicioOError(catalogo: CatalogoServicios, id: unknown) {
  if (typeof id !== 'string' || id.length > 80) throw new HttpsError('invalid-argument', 'Servicio no válido.');
  const e = buscarServicio(catalogo, id);
  if (!e) throw new HttpsError('not-found', 'Ese servicio ya no está disponible.');
  return e;
}

export async function senalPorcentaje(): Promise<number> {
  const ajustes = await db.doc('ajustes/negocio').get();
  const valor = ajustes.get('senalPorcentaje');
  return typeof valor === 'number' && valor >= 0 && valor <= 100 ? valor : SENAL_POR_DEFECTO;
}

/** Quién pide: clienta con cuenta (datos de su perfil) o invitada (datos del formulario). */
export type Solicitante = { tipo: 'clienta'; uid: string; nombre: string; telefono: string } | { tipo: 'invitada'; datos: DatosInvitado };

export async function perfilDe(uid: string): Promise<PerfilClienta> {
  const doc = await db.doc(`clientas/${uid}`).get();
  if (!doc.exists) throw new HttpsError('failed-precondition', 'Completa tu perfil antes de reservar.');
  return doc.data() as PerfilClienta;
}
