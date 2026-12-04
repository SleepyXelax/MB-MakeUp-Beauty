<script setup lang="ts">
/**
 * Anuncios y notificaciones para las clientas.
 * - «Visible en la cuenta»: aparece en el Inicio de la cuenta de todas las clientas.
 * - Envío por WhatsApp: una a una, con el mensaje ya escrito. WhatsApp no permite (ni queremos)
 *   envíos automáticos desde la web: la dueña pulsa «Enviar» en cada chat.
 */
import { computed, onMounted, ref } from 'vue';
import { enlaceWhatsApp, rellenarPlantilla } from '@kit/nucleo';
import type { PerfilClienta } from '@mb/modelo';
import { listar, sembrarDemo, type Doc } from '../../lib/almacenAdmin';
import { anunciosDemo, perfilDemo } from '../cuenta/demo';
import EditorColeccion, { type Campo } from './EditorColeccion.vue';

const campos: Campo[] = [
  { clave: 'titulo', etiqueta: 'Título', tipo: 'texto' },
  { clave: 'mensaje', etiqueta: 'Mensaje', tipo: 'areatexto', ayuda: 'Escribe {nombre} donde quieras el nombre de cada clienta.' },
  { clave: 'publico', etiqueta: 'Visible en la cuenta de las clientas', tipo: 'booleano' },
];
const nuevo = () => ({ titulo: '', mensaje: 'Hola {nombre}, ', publico: true, creadoEn: new Date().toISOString() });

type Clienta = PerfilClienta & { id: string };
const anuncios = ref<Doc[]>([]);
const clientas = ref<Clienta[]>([]);
const elegido = ref('');
const enviados = ref(new Set<string>());

onMounted(async () => {
  sembrarDemo('anuncios', anunciosDemo as unknown as Doc[]);
  sembrarDemo('clientas', [{ ...perfilDemo, id: 'demo-lucia' }]);
  clientas.value = ((await listar('clientas')) as unknown as Clienta[]).filter((c) => c.aceptaWhatsApp);
});
const anuncio = computed(() => anuncios.value.find((a) => a.id === elegido.value));
const enlace = (c: Clienta) => (anuncio.value ? enlaceWhatsApp(c.telefono, rellenarPlantilla(String(anuncio.value.mensaje), { nombre: c.nombre })) : null);
function marcar(id: string) {
  enviados.value = new Set(enviados.value).add(id);
}
</script>

<template>
  <EditorColeccion coleccion="anuncios" titulo="Anuncios" :campos="campos" :nuevo="nuevo" :resumen="(d) => String(d.titulo)" @cambio="(l) => (anuncios = l)" />

  <section class="envio">
    <h2>Enviar por WhatsApp</h2>
    <div class="campo">
      <label for="anuncio">Anuncio</label>
      <select id="anuncio" v-model="elegido">
        <option value="" disabled>Elige un anuncio</option>
        <option v-for="a in anuncios" :key="a.id" :value="a.id">{{ a.titulo }}</option>
      </select>
    </div>
    <p class="nota">Solo aparecen las clientas que aceptaron mensajes ({{ clientas.length }}). Cada botón abre su chat con el mensaje escrito; tú pulsas «Enviar».</p>
    <ul v-if="anuncio" class="lista">
      <li v-for="c in clientas" :key="c.id" class="tarjeta-sitio fila">
        <span>{{ c.nombre }} {{ c.apellidos }}</span>
        <a v-if="enlace(c)" class="boton" :class="enviados.has(c.id) ? 'boton--suave' : 'boton--oliva'" :href="enlace(c)!" target="_blank" rel="noopener noreferrer" @click="marcar(c.id)">
          {{ enviados.has(c.id) ? 'Abierto ✓' : 'Abrir WhatsApp' }}<span class="sr"> para {{ c.nombre }}</span>
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.envio { margin-top: 2rem; }
.nota { font-size: 0.88rem; color: var(--taupe-oscuro); }
.lista { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
.fila { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
</style>
