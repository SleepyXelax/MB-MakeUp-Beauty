/** Datos ficticios para ver la cuenta en «modo demostración» (sin Firebase). Nunca datos reales. */
import type { Anuncio, PerfilClienta, TratamientoRealizado } from '@mb/modelo';

export const perfilDemo: PerfilClienta = {
  nombre: 'Lucía',
  apellidos: 'Ejemplo Ficticio',
  telefono: '600 00 00 00',
  email: 'lucia@ejemplo.com',
  alergias: 'Ninguna',
  consentimientoSalud: '2026-12-01T10:00:00.000Z',
  aceptaWhatsApp: true,
  creadoEn: '2026-12-01T10:00:00.000Z',
};
export const tratamientosDemo: TratamientoRealizado[] = [
  { id: 'd1', servicioId: 'manicura-semipermanente', nombre: 'Manicura semipermanente', fecha: '2026-11-20T10:00:00.000Z', fotos: [] },
  { id: 'd2', servicioId: 'lifting-pestanas-coreano', nombre: 'Lifting de pestañas coreano', fecha: '2026-10-08T12:00:00.000Z', fotos: [] },
];
export const anunciosDemo: Anuncio[] = [
  { id: 'a1', titulo: 'Horario de Navidad', mensaje: 'Hola {nombre}: del 24 al 26 de diciembre el salón estará cerrado.', publico: true, creadoEn: '2026-12-01T10:00:00.000Z' },
];
