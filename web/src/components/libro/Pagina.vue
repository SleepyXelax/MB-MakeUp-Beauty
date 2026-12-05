<script setup>
import { computed } from 'vue';
import Ilustracion from './Ilustracion.vue';
import { formatoPrecio } from '../../lib/libro.js';

const props = defineProps({
  pagina: { type: Object, default: null }, // null = dorso en blanco
  bloques: { type: Array, required: true },
  paginasBloque: { type: Object, required: true },
  total: { type: Number, required: true },
  lado: { type: String, default: 'der' }, // izq | der | unica
  resaltado: { type: String, default: null },
});
// «reservar» sube hasta CartaServicios, que abre el panel de reserva y pago.
const emit = defineEmits(['ir-pagina', 'reservar']);

const bloque = computed(() => props.bloques.find((b) => b.id === props.pagina?.bloqueId));
const nBloque = computed(() => String(props.bloques.indexOf(bloque.value) + 1).padStart(2, '0'));
const contar = (b) => b.secciones.reduce((n, s) => n + s.servicios.length, 0);
</script>

<template>
  <article class="pagina" :class="[`lado-${lado}`, pagina ? `tipo-${pagina.tipo}` : 'tipo-blanco']">
    <template v-if="pagina">
      <!-- Portada -->
      <div v-if="pagina.tipo === 'portada'" class="portada">
        <img src="/img/logo-mb.webp" alt="MB Makeup & Beauty by Mirian Barrios" width="640" height="640" />
        <p class="portada-titulo">Carta de servicios</p>
        <p class="portada-lugar">Pueblo Nuevo · San Roque</p>
      </div>

      <!-- Índice -->
      <div v-else-if="pagina.tipo === 'indice'" class="indice">
        <p class="guion">nuestros servicios</p>
        <h2>Índice</h2>
        <ol>
          <li v-for="(b, i) in bloques" :key="b.id">
            <button type="button" @click="emit('ir-pagina', paginasBloque[b.id])">
              <span class="indice-num">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="indice-nombre">{{ b.nombre }}</span>
              <span class="indice-puntos" aria-hidden="true"></span>
              <span class="indice-pag"><span class="sr">página </span>{{ paginasBloque[b.id] + 1 }}</span>
            </button>
          </li>
        </ol>
      </div>

      <!-- Apertura de bloque -->
      <div v-else-if="pagina.tipo === 'apertura'" class="apertura">
        <Ilustracion class="apertura-img" :icono="bloque.icono" :tono="bloques.indexOf(bloque)" />
        <p class="apertura-num">{{ nBloque }}</p>
        <h2>{{ bloque.nombre }}</h2>
        <p class="guion">{{ bloque.subtitulo }}</p>
        <ul class="apertura-secciones">
          <li v-for="s in bloque.secciones" :key="s.nombre">
            {{ s.nombre }} <span>· {{ s.servicios.length }}</span>
          </li>
        </ul>
        <p class="apertura-total">{{ contar(bloque) }} tratamientos</p>
      </div>

      <!-- Página de tratamientos -->
      <div v-else-if="pagina.tipo === 'servicios'" class="servicios">
        <header class="cabecera">{{ bloque.nombre }}</header>
        <template v-for="(e, i) in pagina.entradas" :key="e.servicio?.id ?? `s-${i}`">
          <h3 v-if="e.tipo === 'seccion'" class="seccion">
            {{ e.nombre }}<span v-if="e.continuacion" class="cont"> (cont.)</span>
          </h3>

          <section
            v-else-if="e.tipo === 'tarjeta'"
            class="tarjeta"
            :class="{ resaltado: resaltado === e.servicio.id }"
            :data-servicio="e.servicio.id"
            tabindex="-1"
          >
            <Ilustracion
              class="tarjeta-img"
              :icono="bloque.icono"
              :imagen="e.servicio.imagen"
              :alt="e.servicio.nombre"
              :tono="i"
            />
            <div class="tarjeta-texto">
              <h4>{{ e.servicio.nombre }}</h4>
              <p v-if="e.servicio.descripcion" class="desc">{{ e.servicio.descripcion }}</p>
              <p class="meta">
                <span class="precio">{{ formatoPrecio(e.servicio) }}</span>
                <span class="duracion">{{ e.servicio.duracion }}</span>
                <button type="button" class="reservar" @click="emit('reservar', e.servicio)">
                  Reservar<span class="sr"> {{ e.servicio.nombre }}</span>
                </button>
              </p>
            </div>
          </section>

          <section
            v-else
            class="fila"
            :class="{ resaltado: resaltado === e.servicio.id }"
            :data-servicio="e.servicio.id"
            tabindex="-1"
          >
            <h4>{{ e.servicio.nombre }}</h4>
            <span class="puntos" aria-hidden="true"></span>
            <span class="precio">{{ formatoPrecio(e.servicio) }}</span>
            <p class="fila-meta">
              <span v-if="e.servicio.descripcion">{{ e.servicio.descripcion }} · </span>{{ e.servicio.duracion }}
              <button type="button" class="reservar" @click="emit('reservar', e.servicio)">
                Reservar<span class="sr"> {{ e.servicio.nombre }}</span>
              </button>
            </p>
          </section>
        </template>
      </div>

      <!-- Página de adorno (para que cada bloque empiece en página izquierda) -->
      <div v-else-if="pagina.tipo === 'adorno'" class="adorno" aria-hidden="true">
        <span class="monograma">MB</span>
        <svg viewBox="0 0 120 20"><path d="M2 10h44M74 10h44M60 3c-6 7-6 7 0 14 6-7 6-7 0-14z" /></svg>
      </div>

      <!-- Contraportada -->
      <div v-else-if="pagina.tipo === 'contraportada'" class="contraportada">
        <p class="guion">te esperamos</p>
        <h2>Reserva tu cita</h2>
        <p class="nota">Elige un tratamiento y pulsa «Reservar».</p>
        <a class="boton" href="tel:+34611829865">Llamar al 611 829 865</a>
        <address>
          C. Manuel Gavilán Oncala, 19<br />
          11360 Pueblo Nuevo (San Roque)
        </address>
        <p class="nota">Fuera de horario, cita previa por mensaje al 611&nbsp;829&nbsp;865.</p>
      </div>

      <footer v-if="!['portada', 'contraportada'].includes(pagina.tipo)" class="folio" aria-hidden="true">
        {{ pagina.numero }}
      </footer>
    </template>
  </article>
</template>

<style scoped>
/* Todo se mide en cqw (ancho de la página) para que el contenido escale con el libro y nunca se desborde. */
.pagina {
  container-type: inline-size;
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--papel);
  color: var(--tinta);
  font-size: 3.7cqw;
  line-height: 1.3;
}
/* Curvatura del papel hacia el lomo */
.pagina::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}
.lado-izq::before { background: linear-gradient(to left, rgb(74 61 52 / 0.16), transparent 9%), linear-gradient(to right, rgb(255 255 255 / 0.4), transparent 4%); }
.lado-der::before { background: linear-gradient(to right, rgb(74 61 52 / 0.16), transparent 9%), linear-gradient(to left, rgb(255 255 255 / 0.4), transparent 4%); }
.lado-unica::before { background: linear-gradient(to right, rgb(74 61 52 / 0.12), transparent 5%); }

h2, h3, h4 { font-family: var(--serif); font-weight: 500; margin: 0; color: var(--tinta); }
.guion { font-family: var(--script); color: var(--taupe); font-size: 7.5cqw; margin: 0; line-height: 1; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Portada */
.tipo-portada, .tipo-contraportada { background: var(--taupe-logo); color: var(--crema); }
.portada { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.portada img { width: 92%; height: auto; margin-top: -8%; }
.portada-titulo { font-family: var(--serif); font-size: 6cqw; letter-spacing: 0.25em; text-transform: uppercase; margin: -4% 0 1.5%; }
.portada-lugar { font-size: 3.4cqw; letter-spacing: 0.18em; text-transform: uppercase; opacity: 0.85; margin: 0; }

/* Índice */
.indice { padding: 10% 11% 12%; height: 100%; box-sizing: border-box; display: flex; flex-direction: column; }
.indice h2 { font-size: 11cqw; margin-bottom: 6%; letter-spacing: 0.04em; }
.indice ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.6cqw; }
.indice button {
  all: unset; box-sizing: border-box; cursor: pointer; width: 100%;
  display: flex; align-items: baseline; gap: 2cqw; padding: 1.4cqw 0;
  font-size: 4.4cqw; border-radius: 0.3em;
}
.indice button:hover .indice-nombre { color: var(--oliva); }
.indice button:focus-visible { outline: 2px solid var(--oliva); outline-offset: 2px; }
.indice-num { font-family: var(--serif); color: var(--taupe); font-size: 3.6cqw; }
.indice-nombre { font-family: var(--serif); font-size: 5.2cqw; transition: color 0.2s; }
.indice-puntos { flex: 1; border-bottom: 1px dotted var(--taupe-suave); transform: translateY(-0.3em); }
.indice-pag { font-variant-numeric: tabular-nums; color: var(--taupe-oscuro); }

/* Apertura */
.apertura { height: 100%; padding: 9% 10% 10%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; text-align: center; }
.apertura-img { width: 52%; border-radius: 50% 50% 0.6em 0.6em; aspect-ratio: 4 / 4.4; }
.apertura-num { font-family: var(--serif); color: var(--taupe); font-size: 4.5cqw; letter-spacing: 0.3em; margin: 6% 0 0; }
.apertura h2 { font-size: 10cqw; line-height: 1.05; margin-top: 1%; }
.apertura .guion { margin-top: 1.5%; }
.apertura-secciones { list-style: none; padding: 0; margin: 6% 0 0; font-size: 3.8cqw; letter-spacing: 0.08em; text-transform: uppercase; color: var(--taupe-oscuro); display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6em 1.4em; }
.apertura-secciones span { color: var(--taupe); }
.apertura-total { margin-top: auto; padding-top: 3cqw; font-size: 3.4cqw; color: var(--taupe); letter-spacing: 0.12em; text-transform: uppercase; }

/* Tratamientos */
.servicios { height: 100%; padding: 7% 8% 13%; box-sizing: border-box; display: flex; flex-direction: column; gap: 3.2cqw; }
.cabecera { font-size: 3cqw; letter-spacing: 0.3em; text-transform: uppercase; color: var(--taupe); text-align: center; border-bottom: 1px solid var(--linea); padding-bottom: 2cqw; }
.seccion { font-size: 6cqw; color: var(--oliva); margin-top: 1cqw; }
.cont { font-size: 0.6em; color: var(--taupe); }

.tarjeta { display: grid; grid-template-columns: 24% 1fr; gap: 4.5cqw; align-items: center; border-radius: 0.5em; padding: 1.2cqw; margin: -1.2cqw; transition: background-color 0.6s, box-shadow 0.6s; }
.tarjeta-img { width: 100%; }
.tarjeta h4 { font-size: 5.4cqw; line-height: 1.1; font-weight: 600; }
.desc { margin: 1cqw 0 0; font-size: 3.4cqw; color: var(--taupe-oscuro); }
.meta { margin: 1.4cqw 0 0; display: flex; gap: 3cqw; align-items: baseline; }
.precio { font-family: var(--serif); font-size: 5cqw; font-weight: 600; color: var(--tinta); white-space: nowrap; }
.duracion { font-size: 3.3cqw; color: var(--taupe); letter-spacing: 0.06em; }
.reservar { margin-left: auto; background: none; border: 0; border-bottom: 1px solid currentColor; padding: 0; font: inherit; cursor: pointer; font-size: 3.1cqw; letter-spacing: 0.16em; text-transform: uppercase; color: var(--oliva); text-decoration: none; }
/* Zona táctil de 44 px sin cambiar el aspecto del libro */
.reservar { position: relative; }
.reservar::after { content: ''; position: absolute; inset: -14px -10px; }
.fila-meta .reservar { font-size: 2.8cqw; margin-left: 2cqw; }
.reservar:hover { color: var(--tinta); }

.fila { display: grid; grid-template-columns: auto 1fr auto; column-gap: 2cqw; align-items: baseline; border-radius: 0.4em; padding: 0.8cqw 1.2cqw; margin: -0.8cqw -1.2cqw; transition: background-color 0.6s, box-shadow 0.6s; }
.fila h4 { font-size: 4.8cqw; font-weight: 500; }
.fila .puntos { border-bottom: 1px dotted var(--taupe-suave); transform: translateY(-0.3em); }
.fila .precio { font-size: 4.6cqw; }
.fila-meta { grid-column: 1 / -1; margin: 0.2cqw 0 0; font-size: 3.2cqw; color: var(--taupe); }

.resaltado { background: rgb(106 117 81 / 0.12); box-shadow: 0 0 0 1.5px var(--oliva); }
[data-servicio]:focus { outline: none; }

/* Adorno */
.adorno { height: 100%; display: grid; place-content: center; justify-items: center; gap: 4cqw; color: var(--taupe-suave); }
.monograma { font-family: var(--serif); font-size: 22cqw; letter-spacing: -0.04em; color: var(--crema-oscuro); }
.adorno svg { width: 40cqw; fill: none; stroke: var(--taupe-suave); stroke-width: 1; }

/* Contraportada */
.contraportada { height: 100%; padding: 14% 10%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 4cqw; }
.contraportada .guion { color: var(--crema); }
.contraportada h2 { color: var(--crema); font-size: 10cqw; letter-spacing: 0.04em; }
.boton { margin-top: 3cqw; padding: 3cqw 7cqw; border-radius: 99em; background: var(--crema); color: var(--tinta); text-decoration: none; font-size: 3.6cqw; letter-spacing: 0.2em; text-transform: uppercase; transition: background 0.2s; }
.boton:hover { background: #fff; }
.boton:focus-visible, .reservar:focus-visible { outline: 2px solid var(--oliva); outline-offset: 3px; }
address { font-style: normal; font-size: 3.6cqw; line-height: 1.6; margin-top: 4cqw; }
.nota { font-size: 3.1cqw; opacity: 0.85; margin: 0; max-width: 80%; }

/* Folio */
.folio { position: absolute; bottom: 4.5%; font-family: var(--serif); font-size: 3.6cqw; color: var(--taupe); }
.lado-izq .folio { left: 8%; }
.lado-der .folio, .lado-unica .folio { right: 8%; }
</style>
