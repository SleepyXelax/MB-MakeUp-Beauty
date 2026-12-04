/**
 * Enlaces de WhatsApp «click to chat» (https://wa.me/<número>?text=<mensaje>).
 * El enlace solo abre la conversación con el mensaje escrito: nunca envía nada por sí mismo.
 * Quien envía es la persona, pulsando «Enviar» en WhatsApp (requisito del negocio y de WhatsApp).
 */

/**
 * Convierte un teléfono escrito a mano («611 82 98 65», «+34 611-829-865», «0034611829865»)
 * al formato internacional sin «+» ni espacios que pide wa.me («34611829865»).
 * Devuelve null si no parece un número válido.
 */
export function telefonoInternacional(telefono: string, prefijoPais = '34'): string | null {
  const limpio = telefono.trim().replace(/[\s().-]/g, '');
  let digitos: string;
  if (limpio.startsWith('+')) digitos = limpio.slice(1);
  else if (limpio.startsWith('00')) digitos = limpio.slice(2);
  else digitos = `${prefijoPais}${limpio}`;
  if (!/^\d{8,15}$/.test(digitos)) return null;
  // España: 9 cifras después del 34 y empezando por 6, 7, 8 o 9.
  if (digitos.startsWith('34') && !/^34[6-9]\d{8}$/.test(digitos)) return null;
  return digitos;
}

/** Sustituye {nombre}, {servicio}… en una plantilla. Las claves que falten se dejan tal cual. */
export function rellenarPlantilla(plantilla: string, valores: Record<string, string | number>): string {
  return plantilla.replace(/\{(\w+)\}/g, (todo, clave: string) => (clave in valores ? String(valores[clave]) : todo));
}

/** Enlace que abre WhatsApp con el chat de ese número y el mensaje ya escrito (sin enviarlo). */
export function enlaceWhatsApp(telefono: string, mensaje: string, prefijoPais = '34'): string | null {
  const numero = telefonoInternacional(telefono, prefijoPais);
  if (!numero) return null;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
