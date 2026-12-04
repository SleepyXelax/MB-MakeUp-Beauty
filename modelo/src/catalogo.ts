import { euros, porcentaje, type Centimos } from '@kit/nucleo';
import type { BloqueCatalogo, CatalogoServicios, Servicio } from './tipos';

export interface ServicioEnCatalogo {
  servicio: Servicio;
  bloque: BloqueCatalogo;
  seccion: string;
}

export function todosLosServicios(catalogo: CatalogoServicios): ServicioEnCatalogo[] {
  return catalogo.bloques.flatMap((bloque) =>
    bloque.secciones.flatMap((s) => s.servicios.map((servicio) => ({ servicio, bloque, seccion: s.nombre }))),
  );
}

export function buscarServicio(catalogo: CatalogoServicios, id: string): ServicioEnCatalogo | null {
  return todosLosServicios(catalogo).find((e) => e.servicio.id === id) ?? null;
}

/**
 * Lo que se cobra al pedir la cita: la señal (decisión 0004 del Kit: 10 % modificable).
 * El resto se paga en el salón. Solo lo calcula el servidor; la web lo muestra como información.
 */
export function importeSenal(servicio: Servicio, senalPorcentaje: number): Centimos {
  return porcentaje(euros(servicio.precio), senalPorcentaje);
}
