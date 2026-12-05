#!/usr/bin/env node
/**
 * Copiado del Kit (herramientas/comprobar-dist.mjs). Comprueba que la carpeta publicada (web/dist/) solo contiene lo que debe ver el público.
 * Lección de la web del club: database.rules.json, CLAUDE.md y datos privados llegaron a estar publicables.
 * Uso: node herramientas/comprobar-dist.mjs   (sale con código 1 si encuentra algo prohibido)
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PERMITIDAS = new Set(['.html', '.woff', '.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.ico', '.woff2', '.txt', '.xml', '.webmanifest']);
const NOMBRES_PROHIBIDOS = [/^\./, /\.md$/i, /rules/i, /\.env/i, /secret/i, /datos-privados/i, /\.map$/i, /\.json$/i];
const CONTENIDO_PROHIBIDO = [
  [/sk_(live|test)_[0-9a-zA-Z]{10,}/, 'clave secreta de Stripe'],
  [/whsec_[0-9a-zA-Z]{10,}/, 'secreto de webhook'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clave privada'],
  [/"private_key_id"\s*:/, 'cuenta de servicio de Google'],
];

// fileURLToPath y no .pathname: en Windows .pathname da «/F:/Proyectos%20desarrollo…» (barra inicial y
// espacios codificados) y la carpeta parece no existir.
const raiz = fileURLToPath(new URL('..', import.meta.url));
let fallos = 0;
function recorrer(dir, base) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    const rel = relative(base, ruta);
    if (statSync(ruta).isDirectory()) {
      if (NOMBRES_PROHIBIDOS.some((r) => r.test(nombre))) {
        console.error(`✗ carpeta no permitida: ${rel}`);
        fallos++;
      }
      recorrer(ruta, base);
      continue;
    }
    const ext = nombre.includes('.') ? nombre.slice(nombre.lastIndexOf('.')).toLowerCase() : '';
    if (!PERMITIDAS.has(ext) || NOMBRES_PROHIBIDOS.some((r) => r.test(nombre))) {
      console.error(`✗ archivo no permitido: ${rel}`);
      fallos++;
      continue;
    }
    if (['.html', '.js', '.css', '.txt', '.xml', '.svg'].includes(ext)) {
      const texto = readFileSync(ruta, 'utf8');
      for (const [patron, que] of CONTENIDO_PROHIBIDO) {
        if (patron.test(texto)) {
          console.error(`✗ posible ${que} en ${rel}`);
          fallos++;
        }
      }
    }
  }
}

// Solo se publica web/dist (firebase.json → hosting.public).
const dist = join(raiz, 'web', 'dist');
if (!existsSync(dist)) {
  console.error('✗ no existe web/dist/ (ejecuta antes pnpm build)');
  fallos++;
} else {
  recorrer(dist, dist);
  console.log('web/dist: revisado');
}

if (fallos) {
  console.error(`\n${fallos} problema(s). No publiques hasta resolverlos.`);
  process.exit(1);
}
console.log('✓ Nada indebido en las carpetas publicables.');
