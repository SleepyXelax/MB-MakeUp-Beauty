<script setup lang="ts">
/**
 * Datos de las cuentas creadas en la web, con búsqueda y botón de WhatsApp.
 * El botón abre WhatsApp con el chat de la clienta y el mensaje escrito; NO lo envía:
 * la dueña lo revisa y pulsa «Enviar» en WhatsApp.
 */
import { computed, onMounted, ref } from 'vue';
import { enlaceWhatsApp, rellenarPlantilla } from '@kit/nucleo';
import type { PerfilClienta } from '@mb/modelo';
import { listar, sembrarDemo } from '../../lib/almacenAdmin';
import { perfilDemo } from '../cuenta/demo';

type Fila = PerfilClienta & { id: string };
const clientas = ref<Fila[]>([]);
const busca = ref('');
const plantilla = ref('Hola {nombre}, te recordamos tu cita en MB Makeup&Beauty. Si no puedes venir, avísanos con 24 h de antelación. ¡Gracias!');
const abierta = ref<string | null>(null);

onMounted(async () => {
  sembrarDemo('clientas', [{ ...perfilDemo, id: 'demo-lucia' }, { ...perfilDemo, id: 'demo-marta', nombre: 'Marta', apellidos: 'Prueba Inventada', telefono: '611 11 11 11', email: 'marta@ejemplo.com', aceptaWhatsApp: false }]);
  clientas.value = (await listar('clientas', 'creadoEn')) as unknown as Fila[];
});

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const filtradas = computed(() => {
  const q = norm(busca.value.trim());
  return q ? clientas.value.filter((c) => norm(`${c.nombre} ${c.apellidos} ${c.telefono} ${c.email}`).includes(q)) : clientas.value;
});
const enlace = (c: Fila) => enlaceWhatsApp(c.telefono, rellenarPlantilla(plantilla.value, { nombre: c.nombre }));
</script>

<template>
  <section>
    <h2>Clientas <span class="n">({{ clientas.length }})</span></h2>
    <div class="campo"><label for="busca">Buscar</label><input id="busca" v-model="busca" type="search" placeholder="Nombre, teléfono o correo" /></div>
    <details class="tarjeta-sitio plantilla">
      <summary>Mensaje de WhatsApp</summary>
      <div class="campo">
        <label for="plantilla">Texto ({nombre} se cambia por el de cada clienta)</label>
        <textarea id="plantilla" v-model="plantilla"></textarea>
      </div>
    </details>

    <ul class="lista">
      <li v-for="c in filtradas" :key="c.id" class="tarjeta-sitio">
        <button type="button" class="cabeza" :aria-expanded="abierta === c.id" @click="abierta = abierta === c.id ? null : c.id">
          <strong>{{ c.nombre }} {{ c.apellidos }}</strong><span>{{ c.telefono }}</span>
        </button>
        <dl v-if="abierta === c.id" class="ficha">
          <div><dt>Correo</dt><dd>{{ c.email }}</dd></div>
          <div><dt>Alergias</dt><dd>{{ c.alergias }}</dd></div>
          <div><dt>WhatsApp</dt><dd>{{ c.aceptaWhatsApp ? 'Acepta mensajes' : 'No quiere mensajes' }}</dd></div>
        </dl>
        <a
          v-if="enlace(c) && c.aceptaWhatsApp"
          class="boton boton--oliva boton--ancho"
          :href="enlace(c)!"
          target="_blank"
          rel="noopener noreferrer"
        >Abrir WhatsApp con el mensaje<span class="sr"> para {{ c.nombre }}</span></a>
        <p v-else class="nota">{{ c.aceptaWhatsApp ? 'Teléfono no válido para WhatsApp.' : 'No ha aceptado mensajes por WhatsApp.' }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.n { color: var(--taupe); font-weight: 400; }
.plantilla { margin-bottom: 1rem; }
.plantilla summary { min-height: 44px; cursor: pointer; font-weight: 600; display: flex; align-items: center; }
.lista { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
.cabeza { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.4rem; width: 100%; min-height: 44px; background: none; border: 0; font: inherit; color: inherit; text-align: left; cursor: pointer; padding: 0 0 0.5rem; }
.ficha { margin: 0 0 0.8rem; display: grid; gap: 0.3rem; font-size: 0.95rem; }
.ficha dt { font-size: 0.78rem; color: var(--taupe); text-transform: uppercase; letter-spacing: 0.08em; }
.ficha dd { margin: 0; }
.nota { font-size: 0.85rem; color: var(--taupe); margin: 0; }
</style>
