import { describe, expect, it } from 'vitest';
import { enlaceWhatsApp, rellenarPlantilla, telefonoInternacional } from './index';

describe('whatsapp', () => {
  it('normaliza teléfonos españoles escritos de muchas formas', () => {
    expect(telefonoInternacional('600 11 22 33')).toBe('34600112233');
    expect(telefonoInternacional('+34 600-112-233')).toBe('34600112233');
    expect(telefonoInternacional('0034600112233')).toBe('34600112233');
    expect(telefonoInternacional('(+34) 912 345 678')).toBe('34912345678');
  });
  it('acepta números de otros países con prefijo', () => {
    expect(telefonoInternacional('+350 20012345')).toBe('35020012345');
  });
  it('rechaza números que no lo son', () => {
    expect(telefonoInternacional('12345')).toBeNull();
    expect(telefonoInternacional('500112233')).toBeNull();
    expect(telefonoInternacional('hola')).toBeNull();
    expect(telefonoInternacional('')).toBeNull();
  });
  it('rellena plantillas sin tocar las claves que faltan', () => {
    expect(rellenarPlantilla('Hola {nombre}, tu cita de {servicio}', { nombre: 'Ana' })).toBe('Hola Ana, tu cita de {servicio}');
  });
  it('crea un enlace wa.me con el mensaje codificado (no envía nada)', () => {
    expect(enlaceWhatsApp('600112233', 'Hola Ana & co: ¿mañana?')).toBe(
      'https://wa.me/34600112233?text=Hola%20Ana%20%26%20co%3A%20%C2%BFma%C3%B1ana%3F',
    );
    expect(enlaceWhatsApp('123', 'x')).toBeNull();
  });
});
