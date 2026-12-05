<script setup lang="ts">
/**
 * Panel de administración. Solo cuentas con el rol «admin» (custom claim). Las reglas de Firestore y las
 * Cloud Functions lo vuelven a comprobar todo: ocultar el panel no es la protección, es comodidad.
 */
import { onMounted, ref } from 'vue';
import { MODALIDADES, type CatalogoServicios, type Curso, type Producto } from '@mb/modelo';
import { firebaseActivo } from '../../lib/firebase';
import { cargandoSesion, cerrarSesion, esAdmin, iniciarSesion, usuario } from '../../lib/sesion';
import { guardar, leer, sembrarDemo, type Doc } from '../../lib/almacenAdmin';
import Acceso from '../cuenta/Acceso.vue';
import EditorColeccion, { type Campo } from './EditorColeccion.vue';
import EditorServicios from './EditorServicios.vue';
import Clientas from './Clientas.vue';
import Reservas from './Reservas.vue';
import Anuncios from './Anuncios.vue';

const props = defineProps<{ servicios: CatalogoServicios; cursos: Curso[]; productos: Producto[] }>();
const demo = !firebaseActivo;

const PESTANAS = [
  { id: 'reservas', texto: 'Reservas' },
  { id: 'clientas', texto: 'Clientas' },
  { id: 'anuncios', texto: 'Anuncios' },
  { id: 'servicios', texto: 'Servicios' },
  { id: 'formaciones', texto: 'Formaciones' },
  { id: 'tienda', texto: 'Tienda' },
  { id: 'ofertas', texto: 'Ofertas' },
  { id: 'ajustes', texto: 'Ajustes' },
] as const;
const pestana = ref<(typeof PESTANAS)[number]['id']>('reservas');

const camposCurso: Campo[] = [
  { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
  { clave: 'modalidad', etiqueta: 'Modalidad', tipo: 'seleccion', opciones: MODALIDADES },
  { clave: 'duracion', etiqueta: 'Duración', tipo: 'texto', ayuda: 'Por ejemplo: 3 h, o 2 días · 12 h' },
  { clave: 'precio', etiqueta: 'Precio (€)', tipo: 'euros' },
  { clave: 'incluye', etiqueta: 'Qué incluye', tipo: 'lista' },
  { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'areatexto' },
  { clave: 'orden', etiqueta: 'Orden', tipo: 'numero' },
  { clave: 'activo', etiqueta: 'Visible en la web', tipo: 'booleano' },
];
const camposProducto: Campo[] = [
  { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
  { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'areatexto' },
  { clave: 'precio', etiqueta: 'Precio (€)', tipo: 'euros' },
  { clave: 'orden', etiqueta: 'Orden', tipo: 'numero' },
  { clave: 'activo', etiqueta: 'Visible en la tienda', tipo: 'booleano' },
];
const camposOferta: Campo[] = [
  { clave: 'titulo', etiqueta: 'Título', tipo: 'texto' },
  { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'areatexto' },
  { clave: 'servicioIds', etiqueta: 'Servicios (identificadores)', tipo: 'lista', ayuda: 'Un identificador por línea, p. ej. manicura-semipermanente.' },
  { clave: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
  { clave: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
  { clave: 'activa', etiqueta: 'Activa', tipo: 'booleano' },
];

const senal = ref(10);
const estadoAjustes = ref('');
onMounted(async () => {
  iniciarSesion();
  sembrarDemo('cursos', props.cursos as unknown as Doc[]);
  sembrarDemo('productos', props.productos as unknown as Doc[]);
  const a = await leer<{ senalPorcentaje?: number }>('ajustes/negocio').catch(() => null);
  if (typeof a?.senalPorcentaje === 'number') senal.value = a.senalPorcentaje;
});
async function guardarAjustes() {
  const v = Number(senal.value);
  if (!Number.isFinite(v) || v < 0 || v > 100) {
    estadoAjustes.value = 'La señal debe estar entre 0 y 100 %.';
    return;
  }
  await guardar('ajustes', 'negocio', { senalPorcentaje: v });
  estadoAjustes.value = 'Ajustes guardados.';
}
</script>

<template>
  <p v-if="demo" class="aviso demo">Modo demostración: datos ficticios y nada se guarda. El panel real necesita Firebase y una cuenta con rol de administración.</p>
  <p v-if="!demo && cargandoSesion" class="aviso">Cargando…</p>
  <Acceso v-else-if="!demo && !usuario" />
  <div v-else-if="!demo && !esAdmin" class="aviso aviso--error">
    <p>Esta cuenta no tiene permisos de administración.</p>
    <button type="button" class="boton boton--suave" @click="cerrarSesion">Salir</button>
  </div>

  <div v-else class="panel">
    <nav class="pestanas" aria-label="Secciones del panel">
      <button v-for="p in PESTANAS" :key="p.id" type="button" class="chip" :aria-current="pestana === p.id ? 'page' : undefined" @click="pestana = p.id">{{ p.texto }}</button>
    </nav>

    <Reservas v-if="pestana === 'reservas'" />
    <Clientas v-else-if="pestana === 'clientas'" />
    <Anuncios v-else-if="pestana === 'anuncios'" />
    <EditorServicios v-else-if="pestana === 'servicios'" :semilla="servicios" />
    <EditorColeccion
      v-else-if="pestana === 'formaciones'"
      coleccion="cursos"
      titulo="Formaciones"
      :campos="camposCurso"
      :nuevo="() => ({ nombre: '', modalidad: 'presencial', duracion: '', precio: 0, incluye: [], descripcion: '', orden: 99, activo: true })"
      :resumen="(d) => `${d.nombre} (${d.modalidad})`"
    />
    <EditorColeccion
      v-else-if="pestana === 'tienda'"
      coleccion="productos"
      titulo="Tienda de merch"
      :campos="camposProducto"
      :nuevo="() => ({ nombre: '', descripcion: '', precio: 0, imagen: null, existencias: null, orden: 99, activo: true })"
      :resumen="(d) => String(d.nombre)"
    />
    <EditorColeccion
      v-else-if="pestana === 'ofertas'"
      coleccion="ofertas"
      titulo="Ofertas"
      :campos="camposOferta"
      :nuevo="() => ({ titulo: '', descripcion: '', servicioIds: [], desde: '', hasta: '', activa: true })"
      :resumen="(d) => `${d.titulo} (${d.desde} → ${d.hasta})`"
    />
    <section v-else-if="pestana === 'ajustes'">
      <h2>Ajustes</h2>
      <form class="tarjeta-sitio" @submit.prevent="guardarAjustes">
        <div class="campo">
          <label for="senal">Señal al reservar (%)</label>
          <input id="senal" v-model.number="senal" type="number" inputmode="numeric" min="0" max="100" />
        </div>
        <p v-if="estadoAjustes" class="aviso" role="status">{{ estadoAjustes }}</p>
        <button class="boton">Guardar</button>
      </form>
    </section>
  </div>
</template>

<style scoped>
.demo { margin-bottom: 1rem; }
.pestanas {
  display: flex; gap: 0.4rem; overflow-x: auto; scrollbar-width: none; margin: 0 -1rem 1.2rem; padding: 0 1rem 0.3rem;
  position: sticky; top: calc(var(--alto-cabecera) + var(--seguro-arriba)); z-index: 5; background: var(--crema);
}
.chip { flex: none; min-height: 44px; padding: 0 1rem; border-radius: 99em; border: 1px solid var(--taupe-suave); background: var(--papel); font: 600 0.9rem var(--sans); color: var(--tinta); cursor: pointer; }
.chip[aria-current='page'] { background: var(--tinta); border-color: var(--tinta); color: var(--crema); }
</style>
