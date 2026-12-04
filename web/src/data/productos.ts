/** Productos de ejemplo de la tienda de merch (los reales los crea la administración: colección productos). */
import { euros } from '@kit/nucleo';
import type { Producto } from '@mb/modelo';

export const productosEjemplo: Producto[] = [
  { id: 'ejemplo-neceser', nombre: 'Neceser MB (ejemplo)', descripcion: 'Neceser de tela con el logotipo bordado.', precio: euros(18), imagen: null, existencias: null, activo: true, orden: 1 },
  { id: 'ejemplo-tote', nombre: 'Bolsa tote MB (ejemplo)', descripcion: 'Bolsa de algodón color crema.', precio: euros(12), imagen: null, existencias: null, activo: true, orden: 2 },
  { id: 'ejemplo-tarjeta-regalo', nombre: 'Tarjeta regalo (ejemplo)', descripcion: 'Para regalar cualquier tratamiento del salón.', precio: euros(30), imagen: null, existencias: null, activo: true, orden: 3 },
];
