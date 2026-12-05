/**
 * Diccionarios tipados. El idioma principal define las claves; los demás DEBEN tener las mismas
 * (si falta una, TypeScript da error al compilar: lección de los «huecos de traducción» del club).
 */
export type Diccionario = { readonly [clave: string]: string | Diccionario };

/** Mismas claves que el diccionario base, con textos libres. */
export type Traduccion<T> = { readonly [K in keyof T]: T[K] extends string ? string : Traduccion<T[K]> };

type Rutas<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Rutas<T[K], `${P}${K}.`>;
}[keyof T & string];

export interface ConfigIdiomas<I extends string> {
  principal: I;
  idiomas: readonly I[];
}

export function crearTraductor<I extends string, T extends Diccionario>(
  config: ConfigIdiomas<I>,
  diccionarios: { [K in I]: Traduccion<T> },
) {
  function t(idioma: I, clave: Rutas<T>, valores?: Record<string, string | number>): string {
    const texto = buscar(diccionarios[idioma], clave) ?? buscar(diccionarios[config.principal], clave);
    if (texto === undefined) return clave;
    return valores ? texto.replace(/\{(\w+)\}/g, (_, k: string) => String(valores[k] ?? `{${k}}`)) : texto;
  }
  function esIdioma(valor: string | undefined): valor is I {
    return valor !== undefined && (config.idiomas as readonly string[]).includes(valor);
  }
  return { t, esIdioma, ...config };
}

function buscar(dic: Diccionario | undefined, clave: string): string | undefined {
  let actual: string | Diccionario | undefined = dic;
  for (const parte of clave.split('.')) {
    if (actual === undefined || typeof actual === 'string') return undefined;
    actual = actual[parte];
  }
  return typeof actual === 'string' ? actual : undefined;
}

/** Lista las claves que faltan o sobran en `otro` respecto a `base` (para pruebas automáticas). */
export function diferenciasDeClaves(base: Diccionario, otro: Diccionario, prefijo = ''): string[] {
  const errores: string[] = [];
  for (const [k, v] of Object.entries(base)) {
    const o = otro[k];
    if (o === undefined) errores.push(`falta ${prefijo}${k}`);
    else if (typeof v !== typeof o) errores.push(`tipo distinto en ${prefijo}${k}`);
    else if (typeof v !== 'string' && typeof o !== 'string') errores.push(...diferenciasDeClaves(v, o, `${prefijo}${k}.`));
    else if (typeof o === 'string' && o.trim() === '') errores.push(`vacío ${prefijo}${k}`);
  }
  for (const k of Object.keys(otro)) if (!(k in base)) errores.push(`sobra ${prefijo}${k}`);
  return errores;
}
