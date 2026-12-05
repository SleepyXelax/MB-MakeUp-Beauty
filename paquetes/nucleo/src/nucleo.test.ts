import { describe, expect, it } from 'vitest';
import { centimos, conAntelacion, euros, formatearDinero, instanteEnZona, partesEnZona, porcentaje } from './index';

describe('dinero', () => {
  it('trabaja en céntimos enteros', () => {
    expect(euros(12.5)).toBe(1250);
    expect(() => centimos(12.5)).toThrow();
    expect(() => centimos(-1)).toThrow();
  });
  it('calcula la señal del 10 % redondeando al céntimo', () => {
    expect(porcentaje(euros(25), 10)).toBe(250);
    expect(porcentaje(euros(5), 10)).toBe(50);
    expect(porcentaje(centimos(333), 10)).toBe(33);
    expect(() => porcentaje(euros(10), 120)).toThrow();
  });
  it('formatea en euros', () => {
    expect(formatearDinero(euros(25)).replace(/\s/g, ' ')).toBe('25 €');
    expect(formatearDinero(centimos(250)).replace(/\s/g, ' ')).toBe('2,50 €');
  });
});

describe('fechas en Europe/Madrid', () => {
  it('convierte hora local de invierno (UTC+1)', () => {
    expect(instanteEnZona(2027, 1, 15, 9, 0).toISOString()).toBe('2027-01-15T08:00:00.000Z');
  });
  it('convierte hora local de verano (UTC+2)', () => {
    expect(instanteEnZona(2027, 7, 15, 9, 0).toISOString()).toBe('2027-07-15T07:00:00.000Z');
  });
  it('lee el día de la semana en la zona del negocio, no en UTC', () => {
    // 23:30 UTC del domingo 17/1/2027 ya es lunes 00:30 en Madrid
    const p = partesEnZona(new Date('2027-01-17T23:30:00Z'));
    expect(p.diaSemana).toBe(1);
    expect(p.dia).toBe(18);
  });
  it('regla de las 24 h', () => {
    const inicio = instanteEnZona(2027, 2, 10, 10, 0);
    expect(conAntelacion(inicio, instanteEnZona(2027, 2, 9, 10, 0), 24)).toBe(true);
    expect(conAntelacion(inicio, instanteEnZona(2027, 2, 9, 10, 1), 24)).toBe(false);
  });
});
