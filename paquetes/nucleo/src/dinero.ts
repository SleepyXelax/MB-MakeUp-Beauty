/**
 * Dinero SIEMPRE en céntimos enteros (lección de la web del club: nada de 12.5 € en coma flotante).
 * El navegador solo muestra precios; quien calcula lo que se cobra es el servidor.
 */
export type Centimos = number & { readonly __centimos: unique symbol };

export function centimos(valor: number): Centimos {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new RangeError(`Importe no válido en céntimos: ${valor}`);
  }
  return valor as Centimos;
}

export function euros(valor: number): Centimos {
  return centimos(Math.round(valor * 100));
}

/** Porcentaje de un importe, redondeado al céntimo (p. ej. la señal del 10 %). */
export function porcentaje(importe: Centimos, por100: number): Centimos {
  if (!(por100 >= 0 && por100 <= 100)) {
    throw new RangeError(`Porcentaje fuera de rango: ${por100}`);
  }
  return centimos(Math.round((importe * por100) / 100));
}

export function formatearDinero(importe: Centimos, idioma = 'es-ES', moneda = 'EUR'): string {
  return new Intl.NumberFormat(idioma, {
    style: 'currency',
    currency: moneda,
    minimumFractionDigits: importe % 100 === 0 ? 0 : 2,
  }).format(importe / 100);
}
