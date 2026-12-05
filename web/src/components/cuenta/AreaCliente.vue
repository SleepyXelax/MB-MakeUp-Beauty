<script setup lang="ts">
/**
 * Cuenta de la clienta. Selector de secciones en el lateral DERECHO (requisito de Sleepy):
 *  - Inicio: tratamientos anteriores (con fotos si las hay), sugerencias y avisos.
 *  - Mis datos: lo que dio al registrarse, editable.
 * La sección activa va en la URL (#inicio, #datos) para que el botón «atrás» del móvil funcione.
 */
import { collection, doc, getDocs, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { getDownloadURL, ref as refStorage } from 'firebase/storage';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { sugerirTratamientos, type Anuncio, type CatalogoServicios, type Oferta, type PerfilClienta, type TratamientoRealizado } from '@mb/modelo';
import { rellenarPlantilla } from '@kit/nucleo';
import { firebase, firebaseActivo } from '../../lib/firebase';
import { cargandoSesion, cerrarSesion, iniciarSesion, usuario } from '../../lib/sesion';
import { usarDocumento } from '../../lib/datos';
import { fechaCorta, hoyMadrid } from '../../lib/formato';
import Acceso from './Acceso.vue';
import MisDatos from './MisDatos.vue';
import { anunciosDemo, perfilDemo, tratamientosDemo } from './demo';

const props = defineProps<{ catalogo: CatalogoServicios }>();
const SECCIONES = [
  { id: 'inicio', texto: 'Inicio', icono: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { id: 'datos', texto: 'Mis datos', icono: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6' },
] as const;
type Seccion = (typeof SECCIONES)[number]['id'];

const seccion = ref<Seccion>('inicio');
const leerHash = () => {
  const h = window.location.hash.slice(1);
  seccion.value = SECCIONES.some((s) => s.id === h) ? (h as Seccion) : 'inicio';
};
function ir(id: Seccion) {
  if (seccion.value !== id) history.pushState(null, '', `#${id}`);
  seccion.value = id;
  window.scrollTo({ top: 0 });
}

const demo = !firebaseActivo;
const registro = ref(false);
const perfil = shallowRef<PerfilClienta | null>(demo ? perfilDemo : null);
const tratamientos = shallowRef<TratamientoRealizado[]>(demo ? tratamientosDemo : []);
const fotos = shallowRef<Record<string, string[]>>({});
const anuncios = shallowRef<Anuncio[]>(demo ? anunciosDemo : []);
const ofertas = shallowRef<Oferta[]>([]);
const catalogo = usarDocumento<CatalogoServicios>('catalogo/servicios', props.catalogo);
let dejarDeEscuchar: (() => void) | null = null;

onMounted(() => {
  registro.value = new URLSearchParams(window.location.search).has('registro');
  leerHash();
  window.addEventListener('popstate', leerHash);
  iniciarSesion();
});
onBeforeUnmount(() => {
  window.removeEventListener('popstate', leerHash);
  dejarDeEscuchar?.();
});

watch(usuario, async (u) => {
  dejarDeEscuchar?.();
  perfil.value = null;
  if (!u) return;
  const { db, storage } = await firebase();
  // onSnapshot: al registrarse, el perfil se crea justo después de la cuenta.
  dejarDeEscuchar = onSnapshot(doc(db, 'clientas', u.uid), (d) => (perfil.value = d.exists() ? (d.data() as PerfilClienta) : null));
  const [t, a, o] = await Promise.all([
    getDocs(query(collection(db, 'clientas', u.uid, 'tratamientos'), orderBy('fecha', 'desc'))),
    getDocs(query(collection(db, 'anuncios'), where('publico', '==', true))),
    getDocs(query(collection(db, 'ofertas'), where('activa', '==', true))),
  ]);
  tratamientos.value = t.docs.map((d) => ({ ...(d.data() as Omit<TratamientoRealizado, 'id'>), id: d.id }));
  anuncios.value = a.docs.map((d) => ({ ...(d.data() as Omit<Anuncio, 'id'>), id: d.id })).sort((x, y) => y.creadoEn.localeCompare(x.creadoEn));
  ofertas.value = o.docs.map((d) => ({ ...(d.data() as Omit<Oferta, 'id'>), id: d.id }));
  const urls: Record<string, string[]> = {};
  await Promise.all(
    tratamientos.value.map(async (tr) => {
      urls[tr.id] = await Promise.all(tr.fotos.slice(0, 6).map((ruta) => getDownloadURL(refStorage(storage, ruta)).catch(() => '')));
    }),
  );
  fotos.value = urls;
});

const sugerencias = computed(() => sugerirTratamientos(catalogo.value, tratamientos.value, ofertas.value, hoyMadrid()));
const MOTIVO = { oferta: 'En oferta', relacionado: 'Te puede gustar', repetir: 'Para repetir' } as const;
const conectada = computed(() => demo || (usuario.value && perfil.value));
const salir = () => (demo ? undefined : cerrarSesion());
</script>

<template>
  <p v-if="demo" class="aviso demo">Modo demostración: datos ficticios. Las cuentas reales funcionarán al conectar Firebase.</p>
  <p v-if="!demo && cargandoSesion" class="aviso">Cargando…</p>
  <Acceso v-else-if="!demo && !usuario" :registro-inicial="registro" />
  <p v-else-if="!conectada" class="aviso">Preparando tu cuenta…</p>

  <div v-else class="cuenta">
    <div class="cuenta__contenido">
      <section v-if="seccion === 'inicio'" aria-labelledby="t-inicio">
        <h1 id="t-inicio">Hola, {{ perfil?.nombre }}</h1>

        <section v-if="anuncios.length" class="bloque" aria-labelledby="t-avisos">
          <h2 id="t-avisos">Avisos</h2>
          <article v-for="a in anuncios" :key="a.id" class="aviso">
            <strong>{{ a.titulo }}</strong>
            <p>{{ rellenarPlantilla(a.mensaje, { nombre: perfil?.nombre ?? '' }) }}</p>
          </article>
        </section>

        <section class="bloque" aria-labelledby="t-trat">
          <h2 id="t-trat">Mis tratamientos</h2>
          <p v-if="!tratamientos.length" class="vacio">Aún no hay tratamientos. Aparecerán aquí después de cada visita.</p>
          <ol v-else class="linea-tiempo">
            <li v-for="t in tratamientos" :key="t.id" class="tarjeta-sitio">
              <time :datetime="t.fecha">{{ fechaCorta(t.fecha) }}</time>
              <h3>{{ t.nombre }}</h3>
              <p v-if="t.notas" class="notas">{{ t.notas }}</p>
              <ul v-if="fotos[t.id]?.length" class="fotos">
                <li v-for="(u, i) in fotos[t.id]" :key="i"><img v-if="u" :src="u" :alt="`${t.nombre}, foto ${i + 1}`" loading="lazy" width="160" height="160" /></li>
              </ul>
            </li>
          </ol>
        </section>

        <section class="bloque" aria-labelledby="t-sug">
          <h2 id="t-sug">Sugerencias para ti</h2>
          <p v-if="!sugerencias.length" class="vacio">Cuando tengas tratamientos o haya ofertas, te sugeriremos aquí.</p>
          <ul v-else class="sugerencias">
            <li v-for="s in sugerencias" :key="s.servicio.id" class="tarjeta-sitio">
              <span class="etiqueta-modalidad">{{ MOTIVO[s.motivo] }}</span>
              <h3>{{ s.servicio.nombre }}</h3>
              <p v-if="s.oferta">{{ s.oferta.titulo }}</p>
              <a class="boton boton--suave" :href="`/servicios/?reservar=${encodeURIComponent(s.servicio.id)}`">Reservar</a>
            </li>
          </ul>
        </section>
      </section>

      <MisDatos v-else-if="seccion === 'datos' && perfil" :perfil="perfil" :demo="demo" />
    </div>

    <!-- Selector lateral derecho: carril vertical en móvil, columna en escritorio -->
    <nav class="selector" aria-label="Secciones de mi cuenta">
      <button v-for="s in SECCIONES" :key="s.id" type="button" :aria-current="seccion === s.id ? 'page' : undefined" @click="ir(s.id)">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path :d="s.icono" /></svg>
        <span>{{ s.texto }}</span>
      </button>
      <button type="button" class="salir" @click="salir">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>
        <span>Salir</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.demo { margin-bottom: 1rem; }
.cuenta { display: grid; grid-template-columns: minmax(0, 1fr) 4.6rem; gap: 0.75rem; align-items: start; }
.cuenta__contenido { min-width: 0; }
.selector {
  position: sticky; top: calc(var(--alto-cabecera) + var(--seguro-arriba) + 0.75rem);
  display: flex; flex-direction: column; gap: 0.4rem; padding: 0.4rem;
  background: var(--papel); border: 1px solid var(--linea); border-radius: 1rem; box-shadow: var(--sombra);
}
.selector button {
  display: flex; flex-direction: column; align-items: center; gap: 0.2rem; min-height: 56px; padding: 0.4rem 0.2rem;
  border: 0; border-radius: 0.7rem; background: none; color: var(--taupe-oscuro); font: 600 0.7rem var(--sans); cursor: pointer; text-align: center;
}
.selector button[aria-current='page'] { background: var(--oliva); color: #fff; }
.selector .salir { margin-top: 0.6rem; border-top: 1px solid var(--linea); border-radius: 0 0 0.7rem 0.7rem; }
.selector svg { fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
@media (min-width: 48rem) {
  .cuenta { grid-template-columns: minmax(0, 1fr) 12rem; gap: 2rem; }
  .selector button { flex-direction: row; justify-content: flex-start; gap: 0.6rem; padding: 0.6rem 0.9rem; font-size: 0.95rem; }
}
.bloque { margin-top: 1.6rem; }
.vacio { color: var(--taupe); }
.linea-tiempo, .sugerencias, .fotos { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
.linea-tiempo time { font-size: 0.85rem; color: var(--taupe); }
.linea-tiempo h3, .sugerencias h3 { margin: 0.1rem 0 0.3rem; }
.fotos { grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr)); gap: 0.4rem; margin-top: 0.5rem; }
.fotos img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 0.5rem; }
.sugerencias { grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); }
.sugerencias p { margin: 0 0 0.5rem; font-size: 0.92rem; }
.notas { margin: 0; font-size: 0.92rem; }
article.aviso p { margin: 0.2rem 0 0; }
</style>
