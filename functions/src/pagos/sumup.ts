/**
 * Adaptador de SumUp (pagos online). Documentación consultada el 4/12/2026:
 *  - Crear checkout: POST https://api.sumup.com/v0.1/checkouts
 *    https://developer.sumup.com/api/checkouts/create
 *  - Hosted Checkout (página de pago de SumUp): hosted_checkout.enabled → hosted_checkout_url
 *    https://developer.sumup.com/online-payments/checkouts/hosted-checkout
 *  - Avisos: se activan con return_url; llegan como { event_type, id } y hay que consultar
 *    el checkout antes de dar nada por pagado. https://developer.sumup.com/online-payments/webhooks
 * SumUp online NO ofrece Bizum ni transferencia en España (sí tarjeta, Apple Pay, Google Pay y PayPal
 * según lo que tenga activado el comercio). Por eso la web solo ofrece tarjeta por ahora (decisión del 4/12/2026).
 */
import type { Centimos } from '@kit/nucleo';
import { aEuros, desdeEuros } from './libro';

export interface CobroCreado {
  idExterno: string;
  url: string;
}
export interface CobroConsultado {
  idExterno: string;
  referencia: string;
  /** PENDING | PAID | FAILED | EXPIRED */
  estado: string;
  importe: Centimos;
  moneda: string;
}

/** Interfaz común de pasarela (decisión 0003 del Kit: cada pasarela es un adaptador). */
export interface PasarelaPago {
  crearCobro(p: { referencia: string; importe: Centimos; descripcion: string; urlAviso: string; urlVuelta: string }): Promise<CobroCreado>;
  consultar(idExterno: string): Promise<CobroConsultado>;
}

export class ErrorPasarela extends Error {
  constructor(
    message: string,
    readonly estadoHttp: number,
  ) {
    super(message);
  }
}

interface Opciones {
  apiKey: string;
  merchantCode: string;
  base?: string;
  fetch?: typeof fetch;
}

export function crearSumup({ apiKey, merchantCode, base = 'https://api.sumup.com', fetch: f = fetch }: Opciones): PasarelaPago {
  const cabeceras = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };

  async function pedir(ruta: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
    const r = await f(`${base}${ruta}`, { ...init, headers: cabeceras, signal: AbortSignal.timeout(10_000) });
    // No registramos el cuerpo de la respuesta: puede llevar datos personales del pagador.
    if (!r.ok) throw new ErrorPasarela(`SumUp respondió ${r.status} en ${ruta}`, r.status);
    return (await r.json()) as Record<string, unknown>;
  }

  return {
    async crearCobro({ referencia, importe, descripcion, urlAviso, urlVuelta }) {
      const cuerpo = {
        checkout_reference: referencia,
        amount: aEuros(importe),
        currency: 'EUR',
        merchant_code: merchantCode,
        description: descripcion,
        return_url: urlAviso,
        redirect_url: urlVuelta,
        hosted_checkout: { enabled: true },
      };
      const r = await pedir('/v0.1/checkouts', { method: 'POST', body: JSON.stringify(cuerpo) });
      if (typeof r.id !== 'string' || typeof r.hosted_checkout_url !== 'string') {
        throw new ErrorPasarela('Respuesta de SumUp sin id o sin hosted_checkout_url', 502);
      }
      return { idExterno: r.id, url: r.hosted_checkout_url };
    },

    async consultar(idExterno) {
      const r = await pedir(`/v0.1/checkouts/${encodeURIComponent(idExterno)}`);
      return {
        idExterno: String(r.id),
        referencia: String(r.checkout_reference ?? ''),
        estado: String(r.status ?? ''),
        importe: desdeEuros(Number(r.amount ?? 0)),
        moneda: String(r.currency ?? ''),
      };
    },
  };
}
