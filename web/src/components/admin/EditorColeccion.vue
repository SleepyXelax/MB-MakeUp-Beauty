<script setup lang="ts">
/**
 * Editor genérico de una colección (formaciones, productos, ofertas, anuncios): lista + formulario.
 * Los campos se describen con `campos`; los importes se editan en euros y se guardan en céntimos.
 */
import { onMounted, reactive, ref } from 'vue';
import { euros, formatearDinero, type Centimos } from '@kit/nucleo';
import { borrar, guardar, listar, type Doc } from '../../lib/almacenAdmin';

export interface Campo {
  clave: string;
  etiqueta: string;
  tipo: 'texto' | 'areatexto' | 'numero' | 'euros' | 'lista' | 'booleano' | 'seleccion' | 'fecha';
  opciones?: readonly string[];
  ayuda?: string;
}

const props = defineProps<{
  coleccion: string;
  titulo: string;
  campos: Campo[];
  nuevo: () => Record<string, unknown>;
  /** Texto de cada elemento en la lista. */
  resumen: (d: Doc) => string;
}>();
const emit = defineEmits<{ cambio: [Doc[]] }>();

const elementos = ref<Doc[]>([]);
const editando = ref<string | null | 'nuevo'>(null);
const f = reactive<Record<string, unknown>>({});
const error = ref('');

async function cargar() {
  elementos.value = await listar(props.coleccion);
  emit('cambio', elementos.value);
}
onMounted(cargar);

function abrir(d: Doc | null) {
  error.value = '';
  const base = d ?? { id: '', ...props.nuevo() };
  for (const k of Object.keys(f)) delete f[k];
  for (const c of props.campos) {
    const v = base[c.clave];
    f[c.clave] = c.tipo === 'euros' ? (Number(v ?? 0) / 100).toFixed(2) : c.tipo === 'lista' ? ((v as string[] | undefined) ?? []).join('\n') : v;
  }
  editando.value = d ? d.id : 'nuevo';
}

async function enviar() {
  error.value = '';
  const datos: Record<string, unknown> = {};
  try {
    for (const c of props.campos) {
      const v = f[c.clave];
      if (c.tipo === 'euros') datos[c.clave] = euros(Number(String(v).replace(',', '.')));
      else if (c.tipo === 'numero') datos[c.clave] = Number(v);
      else if (c.tipo === 'lista') datos[c.clave] = String(v ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
      else if (c.tipo === 'booleano') datos[c.clave] = Boolean(v);
      else datos[c.clave] = String(v ?? '').trim();
    }
  } catch {
    error.value = 'Revisa los importes (por ejemplo: 25 o 12,50).';
    return;
  }
  const original = elementos.value.find((e) => e.id === editando.value);
  await guardar(props.coleccion, editando.value === 'nuevo' ? null : editando.value, { ...props.nuevo(), ...stripId(original), ...datos });
  editando.value = null;
  await cargar();
}
const stripId = (d?: Doc) => {
  if (!d) return {};
  const { id: _id, ...resto } = d;
  return resto;
};

async function quitar(d: Doc) {
  if (!window.confirm(`¿Borrar «${props.resumen(d)}»? No se puede deshacer.`)) return;
  await borrar(props.coleccion, d.id);
  await cargar();
}
defineExpose({ cargar });
const dinero = (c: unknown) => formatearDinero(c as Centimos);
</script>

<template>
  <section>
    <div class="cabeza">
      <h2>{{ titulo }}</h2>
      <button type="button" class="boton" @click="abrir(null)">+ Nuevo</button>
    </div>

    <form v-if="editando" class="tarjeta-sitio formulario" @submit.prevent="enviar">
      <h3>{{ editando === 'nuevo' ? 'Nuevo' : 'Editar' }}</h3>
      <template v-for="c in campos" :key="c.clave">
        <label v-if="c.tipo === 'booleano'" class="casilla"><input v-model="f[c.clave]" type="checkbox" /><span>{{ c.etiqueta }}</span></label>
        <div v-else class="campo">
          <label :for="`ed-${c.clave}`">{{ c.etiqueta }}</label>
          <textarea v-if="c.tipo === 'areatexto' || c.tipo === 'lista'" :id="`ed-${c.clave}`" v-model="f[c.clave] as string"></textarea>
          <select v-else-if="c.tipo === 'seleccion'" :id="`ed-${c.clave}`" v-model="f[c.clave]">
            <option v-for="o in c.opciones" :key="o" :value="o">{{ o }}</option>
          </select>
          <input v-else :id="`ed-${c.clave}`" v-model="f[c.clave] as string" :type="c.tipo === 'fecha' ? 'date' : 'text'" :inputmode="c.tipo === 'euros' ? 'decimal' : c.tipo === 'numero' ? 'numeric' : undefined" />
          <p v-if="c.ayuda || c.tipo === 'lista'" class="ayuda">{{ c.ayuda ?? 'Un punto por línea.' }}</p>
        </div>
      </template>
      <p v-if="error" class="aviso aviso--error" role="alert">{{ error }}</p>
      <div class="acciones">
        <button class="boton">Guardar</button>
        <button type="button" class="boton boton--suave" @click="editando = null">Cancelar</button>
      </div>
    </form>

    <p v-if="!elementos.length" class="vacio">Todavía no hay nada aquí.</p>
    <ul class="lista">
      <li v-for="d in elementos" :key="d.id" class="tarjeta-sitio fila">
        <div>
          <strong>{{ resumen(d) }}</strong>
          <span v-if="typeof d.precio === 'number'" class="meta"> · {{ dinero(d.precio) }}</span>
          <slot name="extra" :doc="d" />
        </div>
        <div class="acciones">
          <button type="button" class="boton boton--suave" @click="abrir(d)">Editar</button>
          <button type="button" class="boton boton--suave" @click="quitar(d)">Borrar</button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cabeza { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 0.8rem; }
.cabeza h2 { margin: 0; }
.formulario { margin-bottom: 1rem; }
.lista { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
.fila { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.6rem; }
.acciones { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.meta { color: var(--taupe-oscuro); }
.ayuda { font-size: 0.82rem; color: var(--taupe); margin: 0; }
.vacio { color: var(--taupe); }
</style>
