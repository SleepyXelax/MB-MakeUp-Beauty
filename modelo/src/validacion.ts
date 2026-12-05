/**
 * Validaciones compartidas: la web las usa para avisar antes de enviar y el servidor las repite
 * siempre (el navegador no es de fiar).
 */
import { telefonoInternacional } from '@kit/nucleo';
import { METODOS_PAGO, type DatosInvitado, type MetodoPago } from './tipos';

export const LIMITES = { nombre: 60, apellido: 80, alergias: 300, email: 120, indicaciones: 500 } as const;

export type Errores<T> = Partial<Record<keyof T, string>>;
export type Resultado<T> = { ok: true; datos: T } | { ok: false; errores: Errores<T> };

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function esMetodoPago(v: unknown): v is MetodoPago {
  return typeof v === 'string' && (METODOS_PAGO as readonly string[]).includes(v);
}

/** Valida y limpia los datos del formulario de la modalidad invitada. */
export function validarInvitado(entrada: unknown): Resultado<DatosInvitado> {
  const e = (typeof entrada === 'object' && entrada !== null ? entrada : {}) as Record<string, unknown>;
  const errores: Errores<DatosInvitado> = {};
  const nombre = texto(e.nombre);
  const apellido = texto(e.apellido);
  const telefono = texto(e.telefono);
  const alergias = texto(e.alergias);
  const email = texto(e.email);
  const indicaciones = texto(e.indicaciones);

  if (!nombre) errores.nombre = 'Escribe tu nombre.';
  else if (nombre.length > LIMITES.nombre) errores.nombre = `Máximo ${LIMITES.nombre} caracteres.`;
  if (!apellido) errores.apellido = 'Escribe tu apellido.';
  else if (apellido.length > LIMITES.apellido) errores.apellido = `Máximo ${LIMITES.apellido} caracteres.`;
  if (!telefono) errores.telefono = 'Escribe tu teléfono.';
  else if (!telefonoInternacional(telefono)) errores.telefono = 'Revisa el teléfono (9 cifras, o con prefijo +XX).';
  if (!alergias) errores.alergias = 'Indica tus alergias conocidas o escribe «Ninguna».';
  else if (alergias.length > LIMITES.alergias) errores.alergias = `Máximo ${LIMITES.alergias} caracteres.`;
  if (e.consentimientoSalud !== true) errores.consentimientoSalud = 'Necesitamos tu permiso para guardar las alergias.';
  if (email && (email.length > LIMITES.email || !EMAIL.test(email))) errores.email = 'Revisa el correo electrónico.';
  if (indicaciones.length > LIMITES.indicaciones) errores.indicaciones = `Máximo ${LIMITES.indicaciones} caracteres.`;

  if (Object.keys(errores).length) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      nombre,
      apellido,
      telefono,
      alergias,
      consentimientoSalud: true,
      ...(email ? { email } : {}),
      ...(indicaciones ? { indicaciones } : {}),
    },
  };
}
