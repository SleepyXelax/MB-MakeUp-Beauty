/**
 * Abre un cobro en el libro de pagos (colección pagos) y, si es con tarjeta, crea el checkout en SumUp.
 */
import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { HttpsError } from 'firebase-functions/v2/https';
import type { Centimos } from '@kit/nucleo';
import type { EstadoPago, MetodoPago, RespuestaCobro } from '@mb/modelo';
import { db } from '../comun';
import { SUMUP_API_KEY, SUMUP_MERCHANT_CODE, SUMUP_URL_AVISO, WEB_URL } from '../config';
import { conceptoBloqueado } from './libro';
import { crearSumup, type PasarelaPago } from './sumup';

export function pasarelaSumup(): PasarelaPago {
  const apiKey = SUMUP_API_KEY.value();
  const merchantCode = SUMUP_MERCHANT_CODE.value();
  if (!apiKey || !merchantCode) {
    throw new HttpsError('failed-precondition', 'El pago online aún no está activado. Llámanos para reservar.');
  }
  return crearSumup({ apiKey, merchantCode });
}

interface Cobro {
  /** «reservas/<id>» o «pedidos/<id>»: el documento que se paga. */
  concepto: string;
  importe: Centimos;
  metodo: MetodoPago;
  descripcion: string;
}

/**
 * Regla 2 (bloqueo por concepto) dentro de una transacción: si ya hay un cobro pendiente o pagado
 * para ese concepto, no se crea otro.
 */
export async function abrirCobro({ concepto, importe, metodo, descripcion }: Cobro): Promise<RespuestaCobro> {
  const pagoRef = db.collection('pagos').doc();
  const referencia = pagoRef.id;

  await db.runTransaction(async (tx) => {
    const previos = await tx.get(db.collection('pagos').where('concepto', '==', concepto));
    if (conceptoBloqueado(previos.docs.map((d) => d.get('estado') as EstadoPago))) {
      throw new HttpsError('already-exists', 'Ya hay un pago en curso para esta solicitud.');
    }
    tx.create(pagoRef, {
      concepto,
      importe,
      metodo,
      proveedor: 'sumup',
      estado: 'pendiente' satisfies EstadoPago,
      creadoEn: FieldValue.serverTimestamp(),
    });
    tx.update(db.doc(concepto), { pagoId: referencia });
  });

  try {
    const cobro = await pasarelaSumup().crearCobro({
      referencia,
      importe,
      descripcion,
      urlAviso: SUMUP_URL_AVISO.value(),
      urlVuelta: `${WEB_URL.value()}/pago/?ref=${referencia}`,
    });
    await pagoRef.update({ idExterno: cobro.idExterno });
    return { tipo: 'redireccion', url: cobro.url, referencia };
  } catch (error) {
    // El cobro no llegó a la pasarela: se marca fallido para que se pueda volver a intentar.
    await pagoRef.update({ estado: 'fallido' satisfies EstadoPago });
    logger.error('No se pudo crear el checkout de SumUp', { referencia, error: String(error) });
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('unavailable', 'No se pudo conectar con la pasarela de pago. Inténtalo de nuevo.');
  }
}
