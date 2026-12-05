// Empaqueta las functions en lib/index.js. El contrato (@mb/modelo) y el Kit (@kit/nucleo) se incluyen
// dentro del paquete: así Firebase solo instala firebase-admin y firebase-functions al desplegar,
// sin necesitar el monorepo.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const raiz = (ruta) => fileURLToPath(new URL(ruta, import.meta.url));

await build({
  entryPoints: [raiz('./src/index.ts')],
  outfile: raiz('./lib/index.js'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  packages: 'external',
  alias: {
    '@mb/modelo': raiz('../modelo/src/index.ts'),
    '@kit/nucleo': raiz('../paquetes/nucleo/src/index.ts'),
  },
  logLevel: 'info',
});
