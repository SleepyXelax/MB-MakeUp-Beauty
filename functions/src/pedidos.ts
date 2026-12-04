import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { centimos } from '@kit/nucleo';
import { esMetodoPago, validarInvitado, type Producto, type RespuestaCobro } from '@mb/modelo';
import { db, perfilDe } from './comun';
import { REGION, SUMUP_API_KEY } from './config';
import { abrirCobro } from './pagos/cobros';

/**
 * Compra de un producto de la tienda de merch. Entrada: SolicitudPedido.
 * Las existencias se descuentan al confirmarse el pago (siguiente lote), aquí solo se comprueban.
 */
export const crearPedido = onCall({ region: REGION, secrets: [SUMUP_API_KEY] }, async (request): Promise<RespuestaCobro> => {
  const entrada = (request.data ?? {}) as Record<string, unknown>;
  if (!esMetodoPago(entrada.metodoPago)) throw new HttpsError('invalid-argument', 'Método de pago no válido.');
  const cantidad = entrada.cantidad;
  if (typeof cantidad !== 'number' || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10) {
    throw new HttpsError('invalid-argument', 'Cantidad no válida (1 a 10).');
  }
  if (typeof entrada.productoId !== 'string' || entrada.productoId.length > 80) throw new HttpsError('invalid-argument', 'Producto no válido.');
  const doc = await db.doc(`productos/${entrada.productoId}`).get();
  const producto = doc.data() as Producto | undefined;
  if (!producto?.activo) throw new HttpsError('not-found', 'Ese producto ya no está disponible.');
  if (producto.existencias !== null && producto.existencias < cantidad) throw new HttpsError('resource-exhausted', 'No quedan unidades suficientes.');

  let comprador: Record<string, unknown>;
  if (request.auth) {
    const p = await perfilDe(request.auth.uid);
    comprador = { uid: request.auth.uid, nombre: p.nombre, apellido: p.apellidos, telefono: p.telefono };
  } else {
    // En la tienda no hacen falta alergias: solo se piden datos de contacto.
    const invitado = validarInvitado({ ...(entrada.invitado as object), alergias: '-', consentimientoSalud: true });
    if (!invitado.ok) throw new HttpsError('invalid-argument', 'Revisa los datos del formulario.', invitado.errores);
    const { alergias: _a, consentimientoSalud: _c, ...contacto } = invitado.datos;
    comprador = { uid: null, ...contacto };
  }

  const importe = centimos(producto.precio * cantidad);
  const pedido = db.collection('pedidos').doc();
  await pedido.create({
    productoId: doc.id,
    productoNombre: producto.nombre,
    cantidad,
    importe,
    comprador,
    compradorUid: request.auth?.uid ?? null,
    metodoPago: entrada.metodoPago,
    estado: 'solicitado',
    creadoEn: FieldValue.serverTimestamp(),
  });
  return abrirCobro({ concepto: pedido.path, importe, metodo: entrada.metodoPago, descripcion: `${cantidad} × ${producto.nombre}` });
});
