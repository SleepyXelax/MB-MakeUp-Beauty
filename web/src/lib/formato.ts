import { formatearDinero, type Centimos } from '@kit/nucleo';

export const dinero = (c: Centimos) => formatearDinero(c);
/** Fecha ISO → «4 dic 2026». */
export const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date(iso));
/** Hoy en Madrid como AAAA-MM-DD (para comparar con las fechas de las ofertas). */
export const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
