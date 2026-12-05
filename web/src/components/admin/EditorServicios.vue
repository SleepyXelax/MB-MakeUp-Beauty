<script setup lang="ts">
/**
 * Edición de la carta de servicios (documento catalogo/servicios, misma forma que servicios.json).
 * Se guarda la carta entera de una vez: el libro de servicios la lee tal cual y se repagina solo.
 */
import { onMounted, ref } from 'vue';
import type { CatalogoServicios, Servicio } from '@mb/modelo';
import { guardar, leer } from '../../lib/almacenAdmin';

const props = defineProps<{ semilla: CatalogoServicios }>();
const carta = ref<CatalogoServicios>(structuredClone(props.semilla));
const estado = ref('');

onMounted(async () => {
  const guardada = await leer<CatalogoServicios>('catalogo/servicios');
  if (guardada) carta.value = guardada;
});

const idLibre = (nombre: string) => {
  const base = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'servicio';
  const usados = new Set(carta.value.bloques.flatMap((b) => b.secciones.flatMap((s) => s.servicios.map((x) => x.id))));
  let id = base;
  for (let n = 2; usados.has(id); n++) id = `${base}-${n}`;
  return id;
};
function anadir(servicios: Servicio[]) {
  servicios.push({ id: idLibre('nuevo servicio'), nombre: 'Nuevo servicio', precio: 0, precioDesde: false, duracion: '1h', imagen: null });
  estado.value = '';
}
function quitar(servicios: Servicio[], i: number) {
  if (window.confirm(`¿Quitar «${servicios[i]?.nombre}» de la carta?`)) servicios.splice(i, 1);
}

async function enviar() {
  // Validación mínima: un precio ausente no es 0 (lección del libro: precio siempre explícito).
  for (const b of carta.value.bloques)
    for (const s of b.secciones)
      for (const x of s.servicios) {
        x.precio = Number(String(x.precio).replace(',', '.'));
        if (!x.nombre.trim() || !Number.isFinite(x.precio) || x.precio < 0) {
          estado.value = `Revisa «${x.nombre || 'sin nombre'}» en ${b.nombre}: nombre y precio son obligatorios.`;
          return;
        }
      }
  estado.value = 'Guardando…';
  await guardar('catalogo', 'servicios', JSON.parse(JSON.stringify(carta.value)) as Record<string, unknown>);
  estado.value = 'Carta guardada. La web ya muestra los cambios.';
}
</script>

<template>
  <section>
    <h2>Servicios</h2>
    <p class="nota">Edita nombres, precios y duraciones. Los cambios se ven en el libro de servicios al guardar.</p>
    <details v-for="b in carta.bloques" :key="b.id" class="tarjeta-sitio bloque">
      <summary>{{ b.nombre }} <span class="n">({{ b.secciones.reduce((n, s) => n + s.servicios.length, 0) }})</span></summary>
      <div v-for="s in b.secciones" :key="s.nombre" class="seccion">
        <h3 v-if="b.secciones.length > 1">{{ s.nombre }}</h3>
        <fieldset v-for="(x, i) in s.servicios" :key="x.id" class="servicio">
          <legend class="sr">{{ x.nombre }}</legend>
          <div class="campo"><label :for="`n-${x.id}`">Nombre</label><input :id="`n-${x.id}`" v-model="x.nombre" /></div>
          <div class="fila">
            <div class="campo"><label :for="`p-${x.id}`">Precio (€)</label><input :id="`p-${x.id}`" v-model="x.precio" inputmode="decimal" /></div>
            <div class="campo"><label :for="`d-${x.id}`">Duración</label><input :id="`d-${x.id}`" v-model="x.duracion" placeholder="1h 30min" /></div>
          </div>
          <label class="casilla"><input v-model="x.precioDesde" type="checkbox" /><span>Precio «desde»</span></label>
          <button type="button" class="boton boton--suave" @click="quitar(s.servicios, i)">Quitar</button>
        </fieldset>
        <button type="button" class="boton boton--suave" @click="anadir(s.servicios)">+ Añadir en {{ s.nombre }}</button>
      </div>
    </details>
    <div class="guardar">
      <p v-if="estado" class="aviso" role="status">{{ estado }}</p>
      <button type="button" class="boton boton--oliva boton--ancho" @click="enviar">Guardar la carta</button>
    </div>
  </section>
</template>

<style scoped>
.nota { color: var(--taupe-oscuro); }
.bloque { margin-bottom: 0.6rem; padding: 0; }
.bloque summary { min-height: 44px; padding: 0.8rem 1rem; cursor: pointer; font-weight: 600; }
.n { color: var(--taupe); font-weight: 400; }
.seccion { padding: 0 1rem 1rem; }
.servicio { border: 0; border-top: 1px solid var(--linea); padding: 0.8rem 0; margin: 0; }
.fila { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.guardar { position: sticky; bottom: calc(var(--alto-redes) + var(--seguro-abajo)); background: var(--crema); padding-block: 0.6rem; }
</style>
