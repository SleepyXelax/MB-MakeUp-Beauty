// Lógica pura del libro de servicios: paginación, búsqueda y formato.
// Sin dependencias del navegador, para poder comprobarla con Node (tools/comprobar-servicios.mjs).

/** Capacidad de una página en "unidades": una tarjeta con imagen ocupa 1. */
export const CAPACIDAD_PAGINA = 4;
const PESO = { seccion: 0.45, tarjeta: 1, fila: 0.5, filaConDescripcion: 0.66 };

const pesoServicio = (diseno, s) =>
  diseno === 'lista' ? (s.descripcion ? PESO.filaConDescripcion : PESO.fila) : PESO.tarjeta;

/**
 * Convierte los datos en una lista plana de páginas.
 * @param {{bloques: any[]}} datos
 * @param {{doble: boolean}} opciones doble = vista de doble página (escritorio).
 *   En vista doble el total de páginas es par (se añade una página de adorno si hace falta).
 */
export function paginar(datos, { doble }) {
  const paginas = [];
  const add = (p) => paginas.push({ ...p, numero: paginas.length + 1 });
  let adornos = 0;
  const adorno = () => add({ tipo: 'adorno', clave: `adorno-${++adornos}` });

  add({ tipo: 'portada', clave: 'portada' });
  add({ tipo: 'indice', clave: 'indice' });

  for (const bloque of datos.bloques) {
    add({ tipo: 'apertura', clave: `apertura-${bloque.id}`, bloqueId: bloque.id });

    const unicaSeccion = bloque.secciones.length === 1;
    let actual = null;
    let ocupado = 0;
    let parte = 0;
    const nueva = () => {
      actual = { tipo: 'servicios', clave: `${bloque.id}-${++parte}`, bloqueId: bloque.id, entradas: [] };
      ocupado = 0;
      add(actual);
    };

    for (const seccion of bloque.secciones) {
      const diseno = seccion.diseno === 'lista' ? 'lista' : 'tarjetas';
      const conTitulo = !unicaSeccion;
      // El título de sección nunca se queda solo al final de una página.
      const primero = seccion.servicios[0];
      const necesita = (conTitulo ? PESO.seccion : 0) + (primero ? pesoServicio(diseno, primero) : 0);
      if (!actual || ocupado + necesita > CAPACIDAD_PAGINA) nueva();
      if (conTitulo) {
        actual.entradas.push({ tipo: 'seccion', nombre: seccion.nombre });
        ocupado += PESO.seccion;
      }
      for (const servicio of seccion.servicios) {
        const peso = pesoServicio(diseno, servicio);
        if (ocupado + peso > CAPACIDAD_PAGINA) {
          nueva();
          if (conTitulo) {
            actual.entradas.push({ tipo: 'seccion', nombre: seccion.nombre, continuacion: true });
            ocupado += PESO.seccion;
          }
        }
        actual.entradas.push({ tipo: diseno === 'lista' ? 'fila' : 'tarjeta', servicio, seccion: seccion.nombre });
        ocupado += peso;
      }
    }
  }

  if (doble && paginas.length % 2 === 0) adorno();
  add({ tipo: 'contraportada', clave: 'contraportada' });
  return paginas;
}

/** Primera página de cada bloque (la apertura), por id de bloque. */
export function paginasDeBloques(paginas) {
  const mapa = {};
  paginas.forEach((p, i) => {
    if (p.tipo === 'apertura') mapa[p.bloqueId] = i;
  });
  return mapa;
}

/** Página en la que aparece cada servicio, por id de servicio. */
export function paginasDeServicios(paginas) {
  const mapa = {};
  paginas.forEach((p, i) => {
    for (const e of p.entradas ?? []) if (e.servicio) mapa[e.servicio.id] = i;
  });
  return mapa;
}

/** Minúsculas y sin tildes: "Pestañas" → "pestanas". */
export const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Índice de búsqueda: una entrada por servicio con el texto ya normalizado. */
export function crearIndice(datos) {
  const indice = [];
  for (const bloque of datos.bloques) {
    for (const seccion of bloque.secciones) {
      for (const servicio of seccion.servicios) {
        indice.push({
          servicio,
          bloque,
          seccion: seccion.nombre,
          texto: normalizar([servicio.nombre, servicio.descripcion, seccion.nombre, bloque.nombre, bloque.subtitulo].join(' ')),
          nombre: normalizar(servicio.nombre),
        });
      }
    }
  }
  return indice;
}

/**
 * Busca servicios. Cada palabra de la consulta debe aparecer (en cualquier orden).
 * Primero los que empiezan por la consulta, luego los que la contienen en el nombre.
 */
export function buscar(indice, consulta, limite = 8) {
  const q = normalizar(consulta);
  if (!q) return [];
  const palabras = q.split(/\s+/).filter(Boolean);
  return indice
    .filter((e) => palabras.every((p) => e.texto.includes(p)))
    .map((e) => ({ e, nota: e.nombre.startsWith(q) ? 0 : e.nombre.includes(q) ? 1 : 2 }))
    .sort((a, b) => a.nota - b.nota)
    .slice(0, limite)
    .map(({ e }) => e);
}

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** 25 → "25 €"; con precioDesde → "desde 25 €". */
export function formatoPrecio(servicio) {
  if (typeof servicio.precio !== 'number') return 'Consultar';
  const p = euros.format(servicio.precio);
  return servicio.precioDesde ? `desde ${p}` : p;
}
