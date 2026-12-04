/**
 * Sugerencias de la cuenta de la clienta: a partir de lo que ya se ha hecho y de las ofertas activas.
 * Reglas sencillas y explicables (sin «caja negra»):
 *  1. Servicios en oferta activa (primero los relacionados con lo que ya se ha hecho).
 *  2. Otros servicios de los mismos bloques que los tratamientos realizados y que aún no ha probado.
 *  3. Repetir los tratamientos de mantenimiento que ya se hizo (último primero).
 */
import { todosLosServicios } from './catalogo';
import type { CatalogoServicios, Oferta, Servicio, TratamientoRealizado } from './tipos';

export type MotivoSugerencia = 'oferta' | 'relacionado' | 'repetir';

export interface Sugerencia {
  servicio: Servicio;
  motivo: MotivoSugerencia;
  oferta?: Oferta;
}

/** ¿Está la oferta activa en la fecha dada (AAAA-MM-DD, hora de Madrid)? */
export function ofertaVigente(oferta: Oferta, hoy: string): boolean {
  return oferta.activa && oferta.desde <= hoy && hoy <= oferta.hasta;
}

export function sugerirTratamientos(
  catalogo: CatalogoServicios,
  realizados: TratamientoRealizado[],
  ofertas: Oferta[],
  hoy: string,
  limite = 6,
): Sugerencia[] {
  const servicios = todosLosServicios(catalogo);
  const porId = new Map(servicios.map((e) => [e.servicio.id, e]));
  const hechos = new Set(realizados.map((t) => t.servicioId));
  const bloquesHechos = new Set(realizados.map((t) => porId.get(t.servicioId)?.bloque.id).filter(Boolean));
  const resultado: Sugerencia[] = [];
  const usados = new Set<string>();
  const anadir = (s: Sugerencia) => {
    if (usados.has(s.servicio.id) || resultado.length >= limite) return;
    usados.add(s.servicio.id);
    resultado.push(s);
  };

  const vigentes = ofertas.filter((o) => ofertaVigente(o, hoy));
  const enOferta = vigentes.flatMap((oferta) =>
    oferta.servicioIds.map((id) => ({ oferta, entrada: porId.get(id) })).filter((x) => x.entrada !== undefined),
  );
  const relacion = (bloqueId: string) => (bloquesHechos.has(bloqueId) ? 0 : 1);
  enOferta
    .sort((a, b) => relacion(a.entrada!.bloque.id) - relacion(b.entrada!.bloque.id))
    .forEach(({ oferta, entrada }) => anadir({ servicio: entrada!.servicio, motivo: 'oferta', oferta }));

  for (const e of servicios) {
    if (bloquesHechos.has(e.bloque.id) && !hechos.has(e.servicio.id)) anadir({ servicio: e.servicio, motivo: 'relacionado' });
  }

  [...realizados]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .forEach((t) => {
      const e = porId.get(t.servicioId);
      if (e) anadir({ servicio: e.servicio, motivo: 'repetir' });
    });

  return resultado;
}
