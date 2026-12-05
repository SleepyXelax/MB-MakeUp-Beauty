<script setup lang="ts">
/** Formaciones agrupadas por modalidad, con duración, precio y qué incluye (en lista esquemática). */
import { computed, ref } from 'vue';
import { MODALIDADES, type Curso, type Modalidad } from '@mb/modelo';
import { usarColeccion } from '../../lib/datos';
import { dinero } from '../../lib/formato';
import { enlaceWhatsApp } from '@kit/nucleo';
import { negocio } from '../../data/negocio';

const props = defineProps<{ semilla: Curso[] }>();
const cursos = usarColeccion<Curso>('cursos', 'activo', props.semilla);

const NOMBRES: Record<Modalidad, string> = { presencial: 'Presencial en grupo', online: 'Online', personalizada: 'Personalizada (1 a 1)' };
const grupos = computed(() =>
  MODALIDADES.map((m) => ({ modalidad: m, nombre: NOMBRES[m], cursos: cursos.value.filter((c) => c.modalidad === m).sort((a, b) => a.orden - b.orden) })).filter(
    (g) => g.cursos.length,
  ),
);
const filtro = ref<Modalidad | 'todas'>('todas');
const visibles = computed(() => (filtro.value === 'todas' ? grupos.value : grupos.value.filter((g) => g.modalidad === filtro.value)));

// Inscripción: de momento por WhatsApp (mensaje escrito, la clienta pulsa Enviar).
// Pendiente de decidir si se paga online entero o con señal.
const interesa = (c: Curso) => enlaceWhatsApp(negocio.telefono, `Hola, me interesa la formación «${c.nombre}» (${NOMBRES[c.modalidad]}). ¿Me dais más información?`) ?? negocio.whatsapp;
</script>

<template>
  <div class="filtros" role="group" aria-label="Filtrar por modalidad">
    <button type="button" class="chip" :aria-pressed="filtro === 'todas'" @click="filtro = 'todas'">Todas</button>
    <button v-for="g in grupos" :key="g.modalidad" type="button" class="chip" :aria-pressed="filtro === g.modalidad" @click="filtro = g.modalidad">
      {{ g.nombre }}
    </button>
  </div>

  <section v-for="g in visibles" :key="g.modalidad" class="grupo" :aria-labelledby="`mod-${g.modalidad}`">
    <h2 :id="`mod-${g.modalidad}`">{{ g.nombre }}</h2>
    <ul class="rejilla">
      <li v-for="c in g.cursos" :key="c.id" class="tarjeta-sitio curso">
        <span class="etiqueta-modalidad">{{ g.nombre }}</span>
        <h3>{{ c.nombre }}</h3>
        <p v-if="c.descripcion" class="desc">{{ c.descripcion }}</p>
        <dl class="datos">
          <div><dt>Duración</dt><dd>{{ c.duracion }}</dd></div>
          <div><dt>Precio</dt><dd class="precio-grande">{{ dinero(c.precio) }}</dd></div>
        </dl>
        <p class="incluye-t">Incluye</p>
        <ul class="incluye">
          <li v-for="i in c.incluye" :key="i">{{ i }}</li>
        </ul>
        <a class="boton boton--ancho" :href="interesa(c)" target="_blank" rel="noopener noreferrer">Me interesa<span class="sr"> (abre WhatsApp)</span></a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.filtros { display: flex; gap: 0.5rem; overflow-x: auto; padding-bottom: 0.5rem; margin-bottom: 1rem; scrollbar-width: none; }
.chip { flex: none; min-height: 44px; padding: 0 1rem; border-radius: 99em; border: 1px solid var(--taupe-suave); background: var(--papel); font: 600 0.9rem var(--sans); color: var(--tinta); cursor: pointer; }
.chip[aria-pressed='true'] { background: var(--oliva); border-color: var(--oliva); color: #fff; }
.grupo { margin-bottom: 2rem; }
.curso { display: flex; flex-direction: column; gap: 0.4rem; }
.curso h3 { margin: 0; }
.desc { margin: 0; color: var(--taupe-oscuro); }
.datos { display: flex; justify-content: space-between; align-items: end; margin: 0.4rem 0; padding-block: 0.6rem; border-block: 1px solid var(--linea); }
.datos dt { font-size: 0.8rem; color: var(--taupe); text-transform: uppercase; letter-spacing: 0.1em; }
.datos dd { margin: 0; font-weight: 600; }
.incluye-t { margin: 0; font-weight: 600; }
.incluye { list-style: none; padding: 0; margin: 0 0 0.8rem; flex: 1; }
.incluye li { padding-left: 1.6rem; position: relative; margin-bottom: 0.3rem; }
.incluye li::before { content: '✓'; position: absolute; left: 0.2rem; color: var(--oliva); font-weight: 600; }
</style>
