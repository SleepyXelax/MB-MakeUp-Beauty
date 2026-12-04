/**
 * Aviso de SumUp: POST { event_type: 'CHECKOUT_STATUS_CHANGED', id: <id del checkout> }.
 * SumUp no documenta firma en los avisos, así que (regla 6) NUNCA nos fiamos del cuerpo:
 * consultamos el checkout real a SumUp y solo con esa respuesta cambiamos el libro de pagos.
 * Respondemos rápido con 2xx vacío; si fallamos, SumUp reintenta (1 min, 5 min, 20 min, 2 h).
 */
import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onRequest } from 'firebase-functions/v2/https';
import type { EstadoPago } from '@mb/modelo';
import { db } from './comun';
import { REGION, SUMUP_API_KEY } from './config';
import { estadoDesdeSumup, puedePasar } from './pagos/libro';
import { pasarelaSumup } from './pagos/cobros';

export const avisoSumup = onRequest({ region: REGION, secrets: [SUMUP_API_KEY], cors: false }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).end();
    return;
  }
  const cuerpo = (req.body ?? {}) as { event_type?: unknown; id?: unknown };
  // Eventos desconocidos: se ignoran en silencio, como recomienda SumUp.
  if (cuerpo.event_type !== 'CHECKOUT_STATUS_CHANGED' || typeof cuerpo.id !== 'string' || cuerpo.id.length > 100) {
    res.status(200).end();
    return;
  }

  const encontrados = await db.collection('pagos').where('idExterno', '==', cuerpo.id).limit(1).get();
  const pagoDoc = encontrados.docs[0];
  if (!pagoDoc) {
    res.status(200).end(); // no es nuestro (o es un aviso falso): nada que hacer
    return;
  }

  // Regla 5: estado real consultado a SumUp.
  const real = await pasarelaSumup().consultar(cuerpo.id);
  const nuevo = estadoDesdeSumup(real.estado);
  // Regla 3: idempotencia por checkout + estado (SumUp no envía un id de evento propio).
  const aviso = db.doc(`avisosPasarela/sumup_${cuerpo.id}_${real.estado}`);

  await db.runTransaction(async (tx) => {
    const [yaVisto, pago] = await Promise.all([tx.get(aviso), tx.get(pagoDoc.ref)]);
    if (yaVisto.exists) return;
    tx.create(aviso, { recibidoEn: FieldValue.serverTimestamp(), pagoId: pago.id, estado: real.estado });
    if (!nuevo) return;

    const actual = pago.get('estado') as EstadoPago;
    // Regla 4: importe, moneda y referencia deben coincidir con lo que abrimos.
    const coincide = real.referencia === pago.id && real.moneda === 'EUR' && real.importe === pago.get('importe');
    if (!coincide) {
      tx.update(pago.ref, { revisar: true });
      logger.warn('Aviso de SumUp que no coincide con el libro', { pagoId: pago.id });
      return;
    }
    if (!puedePasar(actual, nuevo)) return;
    tx.update(pago.ref, { estado: nuevo, actualizadoEn: FieldValue.serverTimestamp() });
    tx.update(db.doc(pago.get('concepto') as string), { estadoPago: nuevo });
  });

  res.status(200).end();
});
