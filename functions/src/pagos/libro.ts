/**
 * Reglas puras del libro de pagos (sin Firebase, para poder probarlas).
 * Ver las 8 reglas del agente «pagos» del Kit.
 */
import { centimos, type Centimos } from '@kit/nucleo';
import type { EstadoPago } from '@mb/modelo';

/** Regla 1: solo estas transiciones son posibles, y solo las hace el servidor. */
const TRANSICIONES: Record<EstadoPago, readonly EstadoPago[]> = {
  pendiente: ['pagado', 'fallido', 'caducado'],
  pagado: ['reembolsado'],
  fallido: [],
  caducado: [],
  reembolsado: [],
};

export function puedePasar(de: EstadoPago, a: EstadoPago): boolean {
  return TRANSICIONES[de].includes(a);
}

/** Estado de un checkout de SumUp (PENDING, PAID, FAILED, EXPIRED) en nuestro libro. null = sin cambios. */
export function estadoDesdeSumup(estado: string): EstadoPago | null {
  switch (estado) {
    case 'PAID':
      return 'pagado';
    case 'FAILED':
      return 'fallido';
    case 'EXPIRED':
      return 'caducado';
    default:
      return null;
  }
}

/** SumUp trabaja en euros con decimales; nosotros en céntimos enteros. */
export const aEuros = (importe: Centimos): number => importe / 100;
export const desdeEuros = (importe: number): Centimos => centimos(Math.round(importe * 100));

/** Regla 2: un concepto (reserva, pedido) solo puede tener un cobro vivo o hecho. */
export function conceptoBloqueado(estadosExistentes: EstadoPago[]): boolean {
  return estadosExistentes.some((e) => e === 'pendiente' || e === 'pagado');
}
