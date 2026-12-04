import { describe, expect, it } from 'vitest';
import { crearTraductor, diferenciasDeClaves } from './index';

const es = { hola: 'Hola, {nombre}', menu: { inicio: 'Inicio' } } as const;
const en = { hola: 'Hi, {nombre}', menu: { inicio: 'Home' } };

describe('i18n', () => {
  const { t, esIdioma } = crearTraductor<'es' | 'en', typeof es>({ principal: 'es', idiomas: ['es', 'en'] }, { es, en });
  it('traduce y sustituye valores', () => {
    expect(t('en', 'hola', { nombre: 'Ana' })).toBe('Hi, Ana');
    expect(t('es', 'menu.inicio')).toBe('Inicio');
  });
  it('reconoce idiomas válidos', () => {
    expect(esIdioma('en')).toBe(true);
    expect(esIdioma('fr')).toBe(false);
  });
  it('detecta claves que faltan, sobran o están vacías', () => {
    expect(diferenciasDeClaves(es, { hola: '', extra: 'x' } as never)).toEqual(['vacío hola', 'falta menu', 'sobra extra']);
  });
});
