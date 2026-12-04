import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { db, exigirAdmin } from './comun';
import { REGION } from './config';

/** Confirmar o rechazar una cita solicitada. Entrada: { reservaId, decision: 'confirmada' | 'rechazada' }. */
export const decidirReserva = onCall({ region: REGION }, async (request) => {
  exigirAdmin(request);
  const { reservaId, decision } = (request.data ?? {}) as { reservaId?: unknown; decision?: unknown };
  if (typeof reservaId !== 'string' || reservaId.length > 64) throw new HttpsError('invalid-argument', 'Reserva no válida.');
  if (decision !== 'confirmada' && decision !== 'rechazada') throw new HttpsError('invalid-argument', 'Decisión no válida.');
  const ref = db.doc(`reservas/${reservaId}`);
  await db.runTransaction(async (tx) => {
    const r = await tx.get(ref);
    if (!r.exists) throw new HttpsError('not-found', 'No existe esa reserva.');
    if (r.get('estado') !== 'solicitada') throw new HttpsError('failed-precondition', 'Esa reserva ya se decidió.');
    // TODO(lote siguiente): al rechazar, devolver la señal (regla 7: devoluciones solo desde Functions).
    tx.update(ref, { estado: decision, decididaEn: FieldValue.serverTimestamp() });
  });
  return { ok: true };
});
