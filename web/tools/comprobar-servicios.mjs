// Comprueba los datos del libro de servicios y la paginación.
// Uso: npm run check:datos
import { readFileSync } from 'node:fs';
import { paginar, paginasDeServicios, crearIndice, buscar, formatoPrecio } from '../src/lib/libro.js';

const datos = JSON.parse(readFileSync(new URL('../src/data/servicios.json', import.meta.url), 'utf8'));
const ICONOS = ['pintalabios', 'esmalte', 'flor', 'ojo', 'rostro', 'labios', 'hoja', 'destello', 'regalo'];
const DURACION = /^(\d+h)?( ?\d+min)?$/;
const errores = [];
const fallo = (m) => errores.push(m);

// 1. Esquema de los datos
const idsBloque = new Set();
const idsServicio = new Set();
let total = 0;
for (const b of datos.bloques) {
  if (!b.id || idsBloque.has(b.id)) fallo(`Bloque sin id o repetido: ${b.id}`);
  idsBloque.add(b.id);
  if (!b.nombre || !b.marcapaginas) fallo(`Bloque ${b.id} sin nombre o sin texto de marcapáginas`);
  if (!ICONOS.includes(b.icono)) fallo(`Bloque ${b.id}: icono desconocido "${b.icono}"`);
  if (!b.secciones?.length) fallo(`Bloque ${b.id} sin secciones`);
  for (const s of b.secciones ?? []) {
    if (!s.nombre) fallo(`Sección sin nombre en ${b.id}`);
    if (s.diseno && s.diseno !== 'lista') fallo(`Sección ${s.nombre}: diseño desconocido "${s.diseno}"`);
    for (const v of s.servicios ?? []) {
      total++;
      if (!v.id || idsServicio.has(v.id)) fallo(`Servicio sin id o repetido: ${v.id}`);
      idsServicio.add(v.id);
      if (!v.nombre) fallo(`Servicio ${v.id} sin nombre`);
      // Un precio ausente no es 0: debe ser un número explícito.
      if (typeof v.precio !== 'number' || !Number.isFinite(v.precio) || v.precio < 0) fallo(`Servicio ${v.id}: precio no válido (${v.precio})`);
      if (typeof v.precioDesde !== 'boolean') fallo(`Servicio ${v.id}: precioDesde debe ser true/false`);
      if (!v.duracion || !DURACION.test(v.duracion)) fallo(`Servicio ${v.id}: duración no válida (${v.duracion})`);
      if (v.imagen !== null && !(typeof v.imagen === 'string' && /^\/img\/servicios\/[\w-]+\.(webp|jpe?g|png|avif)$/.test(v.imagen)))
        fallo(`Servicio ${v.id}: imagen debe ser null o /img/servicios/<nombre>.<webp|jpg|png|avif>`);
    }
  }
}

// 2. Paginación en las dos vistas
for (const doble of [true, false]) {
  const vista = doble ? 'doble' : 'simple';
  const paginas = paginar(datos, { doble });
  const vistos = new Map();
  paginas.forEach((p, i) => {
    for (const e of p.entradas ?? []) if (e.servicio) vistos.set(e.servicio.id, (vistos.get(e.servicio.id) ?? 0) + 1);
    if (p.tipo === 'servicios' && !p.entradas.some((e) => e.servicio)) fallo(`[${vista}] página ${i + 1} sin servicios`);
    if (p.entradas?.at(-1)?.tipo === 'seccion') fallo(`[${vista}] página ${i + 1} termina en un título de sección`);
  });
  if (doble && paginas.length % 2 !== 0) fallo(`[${vista}] número impar de páginas (${paginas.length})`);
  for (const id of idsServicio) if (vistos.get(id) !== 1) fallo(`[${vista}] el servicio ${id} aparece ${vistos.get(id) ?? 0} veces`);
  if (new Set(paginas.map((p) => p.clave)).size !== paginas.length) fallo(`[${vista}] claves de página repetidas`);
  if (Object.keys(paginasDeServicios(paginas)).length !== total) fallo(`[${vista}] mapa de servicios incompleto`);
  console.log(`Vista ${vista}: ${paginas.length} páginas`);
}

// 3. Búsqueda
const indice = crearIndice(datos);
const casos = [
  ['pestanas', 'lifting-pestanas-coreano'], // sin tilde encuentra "pestañas"
  ['SEMIPERMANENTE', 'manicura-semipermanente'],
  ['gel extension', 'unas-gel-extension'], // palabras en cualquier orden
  ['hollywood', 'laser-mujer-bikini-hollywood'],
  ['maquillaje', 'maquillaje'],
];
for (const [q, id] of casos) if (!buscar(indice, q).some((r) => r.servicio.id === id)) fallo(`Búsqueda "${q}" no encuentra ${id}`);
if (buscar(indice, '').length !== 0) fallo('Búsqueda vacía debería devolver 0 resultados');
if (buscar(indice, 'zzzz').length !== 0) fallo('Búsqueda sin coincidencias debería devolver 0 resultados');

// 4. Formato de precio (0 es un precio válido, no "Consultar")
if (!formatoPrecio({ precio: 0, precioDesde: false }).startsWith('0')) fallo('Un precio 0 se formatea mal');
if (formatoPrecio({ precioDesde: false }) !== 'Consultar') fallo('Un precio ausente debería mostrar "Consultar"');
if (!formatoPrecio({ precio: 50, precioDesde: true }).startsWith('desde')) fallo('Falta "desde" en precios con +');

console.log(`${datos.bloques.length} bloques, ${total} servicios`);
if (errores.length) {
  console.error(`\n${errores.length} problema(s):\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
console.log('Todo correcto.');
