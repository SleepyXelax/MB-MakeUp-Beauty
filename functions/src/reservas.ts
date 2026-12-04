import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { formatearDinero } from '@kit/nucleo';
import { esMetodoPago, importeSenal, validarInvitado, type RespuestaCobro } from '@mb/modelo';
import { catalogoServicios, db, perfilDe, senalPorcentaje, servicioOError } from './comun';
import { REGION, SUMUP_API_KEY } from './config';
import { abrirCobro } from './pagos/cobros';

/**
 * Pide una cita para un servicio y abre el cobro de la señal.
 * Entrada: { servicioId, metodoPago, invitado? } (SolicitudReserva). El precio NUNCA viene del navegador.
 * La reserva queda «solicitada»; la dueña la confirma después (decisión 0004).
 */
export const crearReserva = onCall(
  { region: REGION, secrets: [SUMUP_API_KEY], enforceAppCheck: false },
  async (request): Promise<RespuestaCobro> => {
    const entrada = (request.data ?? {}) as Record<string, unknown>;
    if (!esMetodoPago(entrada.metodoPago)) throw new HttpsError('invalid-argument', 'Método de pago no válido.');
    const { servicio } = servicioOError(await catalogoServicios(), entrada.servicioId);

    let clienta: Record<string, unknown>;
    if (request.auth) {
      const perfil = await perfilDe(request.auth.uid);
      clienta = { uid: request.auth.uid, nombre: perfil.nombre, apellido: perfil.apellidos, telefono: perfil.telefono };
    } else {
      const invitado = validarInvitado(entrada.invitado);
      if (!invitado.ok) throw new HttpsError('invalid-argument', 'Revisa los datos del formulario.', invitado.errores);
      clienta = { uid: null, ...invitado.datos };
    }

    const importe = importeSenal(servicio, await senalPorcentaje());
    const reserva = db.collection('reservas').doc();
    await reserva.create({
      servicioId: servicio.id,
      servicioNombre: servicio.nombre,
      precioServicio: servicio.precio,
      precioDesde: servicio.precioDesde,
      senal: importe,
      clienta,
      clientaUid: request.auth?.uid ?? null,
      metodoPago: entrada.metodoPago,
      estado: 'solicitada',
      creadoEn: FieldValue.serverTimestamp(),
    });

    return abrirCobro({
      concepto: reserva.path,
      importe,
      metodo: entrada.metodoPago,
      descripcion: `Señal ${servicio.nombre} (${formatearDinero(importe)})`,
    });
  },
);
