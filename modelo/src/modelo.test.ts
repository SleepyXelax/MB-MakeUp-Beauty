import { describe, expect, it } from 'vitest';
import {
  buscarServicio,
  importeSenal,
  ofertaVigente,
  sugerirTratamientos,
  validarInvitado,
  type CatalogoServicios,
  type Oferta,
  type TratamientoRealizado,
} from './index';

const s = (id: string, precio = 20) => ({ id, nombre: id, precio, precioDesde: false, duracion: '1h', imagen: null });
const catalogo: CatalogoServicios = {
  bloques: [
    { id: 'manicura', nombre: 'Manicura', marcapaginas: 'Manicura', subtitulo: '', icono: 'esmalte', secciones: [{ nombre: 'Manicura', servicios: [s('semi'), s('gel', 35), s('nail-art')] }] },
    { id: 'mirada', nombre: 'Mirada', marcapaginas: 'Mirada', subtitulo: '', icono: 'ojo', secciones: [{ nombre: 'Pestañas', servicios: [s('lifting', 33.5), s('tinte')] }] },
  ],
};

describe('validarInvitado', () => {
  const valido = { nombre: ' Ana ', apellido: 'Prueba', telefono: '600 11 22 33', alergias: 'Ninguna', consentimientoSalud: true };
  it('acepta los obligatorios y limpia espacios', () => {
    const r = validarInvitado(valido);
    expect(r).toEqual({ ok: true, datos: { ...valido, nombre: 'Ana' } });
  });
  it('incluye los opcionales solo si vienen', () => {
    const r = validarInvitado({ ...valido, email: 'ana@ejemplo.es', indicaciones: 'Uñas cortas' });
    expect(r.ok && r.datos.email).toBe('ana@ejemplo.es');
    expect(r.ok && r.datos.indicaciones).toBe('Uñas cortas');
  });
  it('señala cada campo que falta o está mal', () => {
    const r = validarInvitado({ telefono: '123', email: 'no-es-correo' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(['alergias', 'apellido', 'consentimientoSalud', 'email', 'nombre', 'telefono']);
  });
  it('no acepta alergias sin consentimiento expreso (dato de salud)', () => {
    const r = validarInvitado({ ...valido, consentimientoSalud: 'true' });
    expect(r.ok).toBe(false);
  });
  it('rechaza entradas que no son objetos', () => {
    expect(validarInvitado(null).ok).toBe(false);
  });
});

describe('catálogo y señal', () => {
  it('encuentra el servicio y su bloque', () => {
    expect(buscarServicio(catalogo, 'lifting')?.bloque.id).toBe('mirada');
    expect(buscarServicio(catalogo, 'no-existe')).toBeNull();
  });
  it('calcula la señal en céntimos', () => {
    expect(importeSenal(s('x', 33.5), 10)).toBe(335);
    expect(importeSenal(s('x', 35), 10)).toBe(350);
  });
});

describe('sugerencias', () => {
  const hechos: TratamientoRealizado[] = [
    { id: 't1', servicioId: 'semi', nombre: 'semi', fecha: '2026-10-01', fotos: [] },
    { id: 't2', servicioId: 'gel', nombre: 'gel', fecha: '2026-11-15', fotos: [] },
  ];
  const oferta: Oferta = { id: 'o1', titulo: 'Mirada', descripcion: '', servicioIds: ['tinte'], desde: '2026-12-01', hasta: '2026-12-31', activa: true };

  it('pone primero las ofertas vigentes, luego lo relacionado y luego repetir', () => {
    const r = sugerirTratamientos(catalogo, hechos, [oferta], '2026-12-04');
    expect(r.map((x) => [x.servicio.id, x.motivo])).toEqual([
      ['tinte', 'oferta'],
      ['nail-art', 'relacionado'],
      ['gel', 'repetir'],
      ['semi', 'repetir'],
    ]);
  });
  it('ignora ofertas caducadas o desactivadas', () => {
    expect(ofertaVigente(oferta, '2027-01-01')).toBe(false);
    expect(ofertaVigente({ ...oferta, activa: false }, '2026-12-04')).toBe(false);
    expect(sugerirTratamientos(catalogo, [], [oferta], '2027-01-01')).toEqual([]);
  });
  it('respeta el límite', () => {
    expect(sugerirTratamientos(catalogo, hechos, [oferta], '2026-12-04', 2)).toHaveLength(2);
  });
});
