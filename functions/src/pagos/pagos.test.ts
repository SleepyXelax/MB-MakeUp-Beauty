import { describe, expect, it, vi } from 'vitest';
import { centimos } from '@kit/nucleo';
import { conceptoBloqueado, desdeEuros, estadoDesdeSumup, puedePasar } from './libro';
import { crearSumup, ErrorPasarela } from './sumup';

describe('libro de pagos', () => {
  it('solo permite las transiciones previstas', () => {
    expect(puedePasar('pendiente', 'pagado')).toBe(true);
    expect(puedePasar('pagado', 'reembolsado')).toBe(true);
    expect(puedePasar('pagado', 'pendiente')).toBe(false);
    expect(puedePasar('fallido', 'pagado')).toBe(false);
    expect(puedePasar('caducado', 'pagado')).toBe(false);
  });
  it('traduce los estados de SumUp', () => {
    expect(estadoDesdeSumup('PAID')).toBe('pagado');
    expect(estadoDesdeSumup('FAILED')).toBe('fallido');
    expect(estadoDesdeSumup('EXPIRED')).toBe('caducado');
    expect(estadoDesdeSumup('PENDING')).toBeNull();
    expect(estadoDesdeSumup('INVENTADO')).toBeNull();
  });
  it('bloquea el doble cobro de un mismo concepto', () => {
    expect(conceptoBloqueado([])).toBe(false);
    expect(conceptoBloqueado(['fallido', 'caducado'])).toBe(false);
    expect(conceptoBloqueado(['fallido', 'pendiente'])).toBe(true);
    expect(conceptoBloqueado(['pagado'])).toBe(true);
  });
  it('convierte euros con decimales sin errores de coma flotante', () => {
    expect(desdeEuros(3.35)).toBe(335);
    expect(desdeEuros(0.1 + 0.2)).toBe(30);
  });
});

describe('adaptador de SumUp', () => {
  const respuesta = (cuerpo: unknown, status = 200) =>
    new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

  it('crea un checkout alojado con el importe en euros y la clave en la cabecera', async () => {
    const f = vi.fn(async () => respuesta({ id: 'chk_1', hosted_checkout_url: 'https://checkout.sumup.com/pay/x' }));
    const sumup = crearSumup({ apiKey: 'clave-de-prueba', merchantCode: 'MTEST', fetch: f });
    const r = await sumup.crearCobro({ referencia: 'pago1', importe: centimos(335), descripcion: 'Señal', urlAviso: 'https://f/aviso', urlVuelta: 'https://w/pago/' });
    expect(r).toEqual({ idExterno: 'chk_1', url: 'https://checkout.sumup.com/pay/x' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.sumup.com/v0.1/checkouts');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer clave-de-prueba');
    expect(JSON.parse(String(init.body))).toEqual({
      checkout_reference: 'pago1',
      amount: 3.35,
      currency: 'EUR',
      merchant_code: 'MTEST',
      description: 'Señal',
      return_url: 'https://f/aviso',
      redirect_url: 'https://w/pago/',
      hosted_checkout: { enabled: true },
    });
  });
  it('falla si SumUp no devuelve la página de pago', async () => {
    const sumup = crearSumup({ apiKey: 'k', merchantCode: 'M', fetch: async () => respuesta({ id: 'chk_1' }) });
    await expect(sumup.crearCobro({ referencia: 'p', importe: centimos(100), descripcion: '', urlAviso: '', urlVuelta: '' })).rejects.toBeInstanceOf(ErrorPasarela);
  });
  it('propaga los errores HTTP sin exponer el cuerpo', async () => {
    const sumup = crearSumup({ apiKey: 'k', merchantCode: 'M', fetch: async () => respuesta({ error: 'datos' }, 409) });
    await expect(sumup.consultar('x')).rejects.toMatchObject({ estadoHttp: 409, message: 'SumUp respondió 409 en /v0.1/checkouts/x' });
  });
  it('consulta el estado real y lo devuelve en céntimos', async () => {
    const f = vi.fn(async () => respuesta({ id: 'chk/1', checkout_reference: 'pago1', status: 'PAID', amount: 3.35, currency: 'EUR' }));
    const sumup = crearSumup({ apiKey: 'k', merchantCode: 'M', fetch: f });
    expect(await sumup.consultar('chk/1')).toEqual({ idExterno: 'chk/1', referencia: 'pago1', estado: 'PAID', importe: 335, moneda: 'EUR' });
    expect(f.mock.calls[0]?.[0]).toBe('https://api.sumup.com/v0.1/checkouts/chk%2F1');
  });
});
