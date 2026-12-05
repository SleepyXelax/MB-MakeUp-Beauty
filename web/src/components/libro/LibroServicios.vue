<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import Pagina from './Pagina.vue';
import Buscador from './Buscador.vue';
import Marcapaginas from './Marcapaginas.vue';
import { crearIndice, paginar, paginasDeBloques, paginasDeServicios } from '../../lib/libro.js';

const props = defineProps({ datos: { type: Object, required: true } });

const DURACION_GIRO = 950; // ms
const bloques = props.datos.bloques;
const emit = defineEmits(['reservar']);
const indice = crearIndice(props.datos);

// ---- Vista: doble página (escritorio) o página única (móvil) ----
const doble = ref(true); // en el servidor se pinta la doble; al montar se ajusta al ancho real
const listo = ref(false);
const paginas = computed(() => paginar(props.datos, { doble: doble.value }));
const porVista = computed(() => (doble.value ? 2 : 1));
const totalVistas = computed(() => Math.ceil(paginas.value.length / porVista.value));
const mapaBloques = computed(() => paginasDeBloques(paginas.value));
const mapaServicios = computed(() => paginasDeServicios(paginas.value));

const vista = ref(0); // índice de la doble página (o de la página, en móvil)
const vistaDePagina = (i) => Math.floor(i / porVista.value);
const P = (i) => paginas.value[i] ?? null;

// ---- Estado del giro de hoja ----
const giro = shallowRef(null); // { lado, frente, dorso, fijaIzq, fijaDer, fija, hacia }
const hoja = ref(null);
const sombraFrente = ref(null);
const sombraDorso = ref(null);
let pendiente = null;
const resaltado = ref(null);

const reducirMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Páginas visibles bajo la hoja que gira (o en reposo)
const fijaIzq = computed(() => (giro.value ? giro.value.fijaIzq : P(vista.value * 2)));
const fijaDer = computed(() => (giro.value ? giro.value.fijaDer : P(vista.value * 2 + 1)));
const fija = computed(() => (giro.value ? giro.value.fija : P(vista.value)));

async function irAVista(destino) {
  destino = Math.max(0, Math.min(totalVistas.value - 1, destino));
  if (giro.value) { pendiente = destino; return; }
  if (destino === vista.value) return;
  const origen = vista.value;
  const adelante = destino > origen;

  if (reducirMovimiento()) {
    vista.value = destino;
    return;
  }

  if (doble.value) {
    giro.value = adelante
      ? { lado: 'der', hacia: -180, frente: P(origen * 2 + 1), dorso: P(destino * 2), fijaIzq: P(origen * 2), fijaDer: P(destino * 2 + 1) }
      : { lado: 'izq', hacia: 180, frente: P(origen * 2), dorso: P(destino * 2 + 1), fijaIzq: P(destino * 2), fijaDer: P(origen * 2 + 1) };
  } else {
    // En móvil la hoja actual se levanta hacia la izquierda (adelante) o la anterior vuelve a caer (atrás).
    giro.value = adelante
      ? { lado: 'unica', hacia: -180, frente: P(origen), dorso: null, fija: P(destino) }
      : { lado: 'unica', desde: -180, hacia: 0, frente: P(destino), dorso: null, fija: P(origen) };
  }

  await nextTick();
  const g = giro.value;
  const desde = g.desde ?? 0;
  const opciones = { duration: DURACION_GIRO, easing: 'cubic-bezier(0.42, 0.02, 0.22, 1)', fill: 'forwards' };
  const fotogramas = [
    { transform: `rotateY(${desde}deg)` },
    { transform: `rotateY(${(desde + g.hacia) / 2}deg) translateZ(1px)`, offset: 0.5 },
    { transform: `rotateY(${g.hacia}deg)` },
  ];
  if (g.lado === 'unica') {
    // Sin página al otro lado del lomo: la hoja se desvanece al pasar de canto.
    const visible = adelante ? [1, 1, 0] : [0, 1, 1];
    fotogramas.forEach((f, i) => (f.opacity = visible[i]));
  }
  const animaciones = [hoja.value.animate(fotogramas, opciones)];
  const sombra = adelante || g.lado !== 'unica' ? [0, 0.45, 0.1] : [0.1, 0.45, 0];
  if (sombraFrente.value) animaciones.push(sombraFrente.value.animate(sombra.map((o) => ({ opacity: o })), opciones));
  if (sombraDorso.value) animaciones.push(sombraDorso.value.animate([...sombra].reverse().map((o) => ({ opacity: o })), opciones));

  try {
    await Promise.all(animaciones.map((a) => a.finished));
  } catch {
    /* animación cancelada (p. ej. cambio de vista): seguimos igual */
  }
  vista.value = destino;
  giro.value = null;
  if (pendiente !== null) {
    const siguiente = pendiente;
    pendiente = null;
    irAVista(siguiente);
  }
}

const irAPagina = (i) => irAVista(vistaDePagina(i));
const siguiente = () => irAVista(vista.value + 1);
const anterior = () => irAVista(vista.value - 1);

// ---- Marcapáginas activo: el último bloque que empieza en o antes de lo visible ----
const bloqueActivo = computed(() => {
  const ultima = Math.min(paginas.value.length - 1, vista.value * porVista.value + porVista.value - 1);
  for (let i = ultima; i >= 0; i--) {
    const p = paginas.value[i];
    if (p.tipo === 'contraportada' || p.tipo === 'portada' || p.tipo === 'indice') return null;
    if (p.bloqueId) return p.bloqueId;
  }
  return null;
});

// ---- Búsqueda: ir a la página del tratamiento y resaltarlo ----
let temporizador;
async function irAServicio(id) {
  const i = mapaServicios.value[id];
  if (i === undefined) return;
  resaltado.value = id;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => (resaltado.value = null), 3200);
  await irAPagina(i);
  await nextTick();
  libro.value?.querySelector(`.hoja-fija [data-servicio="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}

// ---- Texto para lectores de pantalla y contador ----
const rotulo = computed(() => {
  const total = paginas.value.length;
  if (!doble.value) return `Página ${vista.value + 1} de ${total}`;
  const a = vista.value * 2 + 1;
  return `Páginas ${a}–${Math.min(a + 1, total)} de ${total}`;
});

// ---- Teclado y gestos ----
const libro = ref(null);
function teclado(ev) {
  if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const t = ev.target;
  if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
  if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { ev.preventDefault(); siguiente(); }
  else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { ev.preventDefault(); anterior(); }
  else if (ev.key === 'Home') { ev.preventDefault(); irAVista(0); }
  else if (ev.key === 'End') { ev.preventDefault(); irAVista(totalVistas.value - 1); }
}
let toque = null;
const inicioToque = (ev) => { if (ev.pointerType !== 'mouse') toque = { x: ev.clientX, y: ev.clientY }; };
function finToque(ev) {
  if (!toque) return;
  const dx = ev.clientX - toque.x;
  const dy = ev.clientY - toque.y;
  toque = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? siguiente : anterior)();
}

// ---- Cambio de ancho: conservar la página que se estaba leyendo ----
let consulta;
function ajustarVista() {
  const nuevo = consulta.matches;
  if (nuevo === doble.value) return;
  const visible = paginas.value[vista.value * porVista.value];
  const clave = visible?.tipo === 'adorno' ? paginas.value[vista.value * porVista.value + 1]?.clave : visible?.clave;
  giro.value = null;
  pendiente = null;
  doble.value = nuevo;
  const i = paginas.value.findIndex((p) => p.clave === clave);
  vista.value = vistaDePagina(Math.max(0, i));
}

onMounted(() => {
  consulta = window.matchMedia('(min-width: 900px)');
  ajustarVista();
  consulta.addEventListener('change', ajustarVista);
  window.addEventListener('keydown', teclado);
  requestAnimationFrame(() => (listo.value = true));
});
onBeforeUnmount(() => {
  consulta?.removeEventListener('change', ajustarVista);
  window.removeEventListener('keydown', teclado);
  clearTimeout(temporizador);
});
watch(totalVistas, (n) => { if (vista.value > n - 1) vista.value = n - 1; });

const comunes = computed(() => ({ bloques, paginasBloque: mapaBloques.value, total: paginas.value.length, resaltado: resaltado.value }));
</script>

<template>
  <div class="contenedor" :class="{ listo, doble, simple: !doble }">
    <Buscador :indice="indice" @elegir="irAServicio" />
    <Marcapaginas :bloques="bloques" :activo="bloqueActivo" @elegir="(id) => irAPagina(mapaBloques[id])" />

    <section
      ref="libro"
      class="libro"
      aria-roledescription="libro"
      aria-label="Carta de servicios"
      @pointerdown="inicioToque"
      @pointerup="finToque"
      @pointercancel="toque = null"
    >
      <template v-if="doble">
        <div class="hoja-fija izq"><Pagina :pagina="fijaIzq" lado="izq" v-bind="comunes" @ir-pagina="irAPagina" @reservar="(s) => emit('reservar', s)" /></div>
        <div class="hoja-fija der"><Pagina :pagina="fijaDer" lado="der" v-bind="comunes" @ir-pagina="irAPagina" @reservar="(s) => emit('reservar', s)" /></div>
        <div class="lomo" aria-hidden="true"></div>
      </template>
      <div v-else class="hoja-fija unica"><Pagina :pagina="fija" lado="unica" v-bind="comunes" @ir-pagina="irAPagina" @reservar="(s) => emit('reservar', s)" /></div>

      <div v-if="giro" ref="hoja" class="hoja-giro" :class="giro.lado" aria-hidden="true" inert>
        <div class="cara frente">
          <Pagina :pagina="giro.frente" :lado="giro.lado === 'unica' ? 'unica' : giro.lado" v-bind="comunes" />
          <div ref="sombraFrente" class="sombra"></div>
        </div>
        <div class="cara dorso">
          <Pagina :pagina="giro.dorso" :lado="giro.lado === 'der' ? 'izq' : giro.lado === 'izq' ? 'der' : 'unica'" v-bind="comunes" />
          <div ref="sombraDorso" class="sombra"></div>
        </div>
      </div>

      <button v-if="vista > 0" type="button" class="esquina izq" aria-label="Página anterior" @click="anterior"></button>
      <button v-if="vista < totalVistas - 1" type="button" class="esquina der" aria-label="Página siguiente" @click="siguiente"></button>
    </section>

    <div class="controles">
      <button type="button" class="flecha" :disabled="vista === 0" aria-label="Página anterior" @click="anterior">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <p class="contador" aria-live="polite">{{ rotulo }}</p>
      <button type="button" class="flecha" :disabled="vista >= totalVistas - 1" aria-label="Página siguiente" @click="siguiente">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.contenedor {
  /* Ancho de UNA página: cabe en ancho y en alto de la ventana */
  --ratio: 1.4167;
  --pw: min(520px, calc((100vw - 64px) / 2), calc((100svh - 250px) / var(--ratio)));
  width: 100%; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 0.4rem;
  opacity: 0; transition: opacity 0.5s ease;
}
.contenedor.simple { --pw: min(460px, calc(100vw - 32px), calc((100svh - 230px) / var(--ratio))); }
.contenedor.listo { opacity: 1; }
@media (scripting: none) { .contenedor { opacity: 1; } }

.libro {
  position: relative;
  width: calc(var(--pw) * 2);
  height: calc(var(--pw) * var(--ratio));
  perspective: calc(var(--pw) * 4.5);
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  /* Grosor de las hojas por debajo */
  filter: drop-shadow(0 22px 28px rgb(74 61 52 / 0.28));
}
.simple .libro { width: var(--pw); }
.libro::before, .libro::after {
  content: ''; position: absolute; top: 4px; bottom: -5px; width: 50%; background: #e6dcd2; border-radius: 3px;
  box-shadow: 0 1px 0 #d8ccc0, 0 3px 0 #e9e0d7;
}
.libro::before { left: -4px; }
.libro::after { right: -4px; }
.simple .libro::before { display: none; }
.simple .libro::after { width: 100%; }

.hoja-fija { position: absolute; top: 0; bottom: 0; width: var(--pw); z-index: 1; }
.hoja-fija.izq { left: 0; border-radius: 4px 0 0 4px; overflow: hidden; }
.hoja-fija.der { right: 0; border-radius: 0 4px 4px 0; overflow: hidden; }
.hoja-fija.unica { left: 0; width: 100%; border-radius: 2px 4px 4px 2px; overflow: hidden; }
.lomo { position: absolute; z-index: 3; left: 50%; top: 0; bottom: 0; width: 2px; translate: -1px 0; background: linear-gradient(to right, rgb(74 61 52 / 0.25), rgb(74 61 52 / 0.05)); pointer-events: none; }

.hoja-giro { position: absolute; top: 0; bottom: 0; width: var(--pw); z-index: 5; transform-style: preserve-3d; will-change: transform; }
.hoja-giro.der { left: 50%; transform-origin: left center; }
.hoja-giro.izq { left: 0; transform-origin: right center; }
.hoja-giro.unica { left: 0; width: 100%; transform-origin: left center; }
.cara { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
.dorso { transform: rotateY(180deg); }
.sombra { position: absolute; inset: 0; opacity: 0; pointer-events: none; z-index: 4; }
.der .frente .sombra, .unica .frente .sombra, .izq .dorso .sombra { background: linear-gradient(to left, rgb(60 45 35 / 0.55), rgb(60 45 35 / 0.1) 60%, transparent); }
.izq .frente .sombra, .der .dorso .sombra, .unica .dorso .sombra { background: linear-gradient(to right, rgb(60 45 35 / 0.55), rgb(60 45 35 / 0.1) 60%, transparent); }

/* Esquinas para pasar página con el ratón */
.esquina {
  all: unset; position: absolute; bottom: 0; z-index: 6; width: 54px; height: 54px; cursor: pointer;
  transition: width 0.25s, height 0.25s;
}
.esquina.der { right: 0; background: linear-gradient(315deg, transparent 50%, rgb(255 255 255 / 0.0) 50%); }
.esquina.izq { left: 0; }
.esquina::after {
  content: ''; position: absolute; bottom: 0; width: 0; height: 0; transition: width 0.25s, height 0.25s;
  box-shadow: -3px -3px 6px rgb(74 61 52 / 0.18);
}
.esquina.der::after { right: 0; background: linear-gradient(315deg, var(--libro-fondo) 50%, #e9e0d6 50%, #f8f4ef); border-top-left-radius: 6px; }
.esquina.izq::after { left: 0; background: linear-gradient(45deg, var(--libro-fondo) 50%, #e9e0d6 50%, #f8f4ef); border-top-right-radius: 6px; box-shadow: 3px -3px 6px rgb(74 61 52 / 0.18); }
.esquina:hover::after, .esquina:focus-visible::after { width: 34px; height: 34px; }
.esquina:focus-visible { outline: 2px solid var(--oliva); outline-offset: -2px; }
@media (hover: none) { .esquina { display: none; } }

.controles { display: flex; align-items: center; gap: 1rem; margin-top: 1.1rem; }
.contador { margin: 0; min-width: 11rem; text-align: center; font-size: 0.85rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--taupe-oscuro); }
.flecha {
  all: unset; box-sizing: border-box; cursor: pointer; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%;
  border: 1px solid var(--taupe-suave); color: var(--taupe-oscuro); transition: background 0.2s, color 0.2s;
}
.flecha:hover:not(:disabled) { background: var(--taupe); color: var(--crema-claro); border-color: var(--taupe); }
.flecha:disabled { opacity: 0.35; cursor: default; }
.flecha:focus-visible { outline: 2px solid var(--oliva); outline-offset: 2px; }
.flecha svg { width: 1.2rem; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
