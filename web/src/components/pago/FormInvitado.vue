<script setup lang="ts">
/**
 * Modalidad «Invitada»: datos que se piden antes de pagar a quien no tiene cuenta.
 * Obligatorios: nombre, apellido, teléfono y alergias conocidas. Opcionales: email e indicaciones.
 * Al final, qué ganaría creando una cuenta.
 */
import { computed, reactive } from 'vue';
import { LIMITES, validarInvitado, type DatosInvitado, type Errores } from '@mb/modelo';

const props = withDefaults(defineProps<{ pedirAlergias?: boolean; pedirIndicaciones?: boolean }>(), {
  pedirAlergias: true,
  pedirIndicaciones: true,
});

const datos = reactive({ nombre: '', apellido: '', telefono: '', alergias: '', consentimientoSalud: false, email: '', indicaciones: '' });
const errores = reactive<Errores<DatosInvitado>>({});
const intentado = reactive({ valor: false });

/** Valida y devuelve los datos limpios, o null (y muestra los errores). La función la llama el panel de pago. */
function validar(): DatosInvitado | null {
  intentado.valor = true;
  const entrada = props.pedirAlergias ? datos : { ...datos, alergias: '-', consentimientoSalud: true };
  const r = validarInvitado(entrada);
  for (const k of Object.keys(errores) as (keyof DatosInvitado)[]) delete errores[k];
  if (!r.ok) {
    Object.assign(errores, r.errores);
    return null;
  }
  return r.datos;
}
defineExpose({ validar });

const invalido = (campo: keyof DatosInvitado) => (intentado.valor && errores[campo] ? 'true' : undefined);
const hayErrores = computed(() => intentado.valor && Object.keys(errores).length > 0);
</script>

<template>
  <fieldset class="invitada">
    <legend>Tus datos</legend>
    <p v-if="hayErrores" class="aviso aviso--error" role="alert">Revisa los campos marcados.</p>

    <div class="dos">
      <div class="campo">
        <label for="inv-nombre">Nombre</label>
        <input id="inv-nombre" v-model="datos.nombre" autocomplete="given-name" :maxlength="LIMITES.nombre" required :aria-invalid="invalido('nombre')" aria-describedby="inv-nombre-e" />
        <p v-if="invalido('nombre')" id="inv-nombre-e" class="error">{{ errores.nombre }}</p>
      </div>
      <div class="campo">
        <label for="inv-apellido">Apellido</label>
        <input id="inv-apellido" v-model="datos.apellido" autocomplete="family-name" :maxlength="LIMITES.apellido" required :aria-invalid="invalido('apellido')" aria-describedby="inv-apellido-e" />
        <p v-if="invalido('apellido')" id="inv-apellido-e" class="error">{{ errores.apellido }}</p>
      </div>
    </div>

    <div class="campo">
      <label for="inv-tel">Teléfono</label>
      <input id="inv-tel" v-model="datos.telefono" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required :aria-invalid="invalido('telefono')" aria-describedby="inv-tel-e" />
      <p v-if="invalido('telefono')" id="inv-tel-e" class="error">{{ errores.telefono }}</p>
    </div>

    <template v-if="pedirAlergias">
      <div class="campo">
        <label for="inv-alergias">Alergias conocidas</label>
        <textarea id="inv-alergias" v-model="datos.alergias" :maxlength="LIMITES.alergias" required placeholder="Por ejemplo: látex, níquel… o «Ninguna»" :aria-invalid="invalido('alergias')" aria-describedby="inv-alergias-e"></textarea>
        <p v-if="invalido('alergias')" id="inv-alergias-e" class="error">{{ errores.alergias }}</p>
      </div>
      <label class="casilla">
        <input v-model="datos.consentimientoSalud" type="checkbox" :aria-invalid="invalido('consentimientoSalud')" aria-describedby="inv-consent-e" />
        <span>Acepto que se guarden mis alergias para atenderme con seguridad. Solo las verá la profesional. <a href="/privacidad/" target="_blank">Más información</a></span>
      </label>
      <p v-if="invalido('consentimientoSalud')" id="inv-consent-e" class="error">{{ errores.consentimientoSalud }}</p>
    </template>

    <div class="campo">
      <label for="inv-email">Email <span class="opcional">(opcional)</span></label>
      <input id="inv-email" v-model="datos.email" type="email" inputmode="email" autocomplete="email" :maxlength="LIMITES.email" :aria-invalid="invalido('email')" aria-describedby="inv-email-e" />
      <p v-if="invalido('email')" id="inv-email-e" class="error">{{ errores.email }}</p>
    </div>

    <div v-if="pedirIndicaciones" class="campo">
      <label for="inv-ind">Indicación previa al servicio <span class="opcional">(opcional)</span></label>
      <textarea id="inv-ind" v-model="datos.indicaciones" :maxlength="LIMITES.indicaciones" placeholder="Algo que debamos saber antes de tu cita"></textarea>
    </div>

    <aside class="ventajas" aria-label="Ventajas de tener cuenta">
      <p><strong>¿Y si te creas una cuenta?</strong> Con ella:</p>
      <ul>
        <li>Reservas en un toque, sin rellenar tus datos cada vez.</li>
        <li>Ves tus tratamientos anteriores y sus fotos.</li>
        <li>Recibes sugerencias y ofertas pensadas para ti.</li>
        <li>Consultas y actualizas tus datos cuando quieras.</li>
      </ul>
      <a href="/cuenta/?registro=1">Crear mi cuenta</a>
    </aside>
  </fieldset>
</template>

<style scoped>
.invitada { border: 0; padding: 0; margin: 0; min-width: 0; }
legend { font-family: var(--serif); font-size: 1.35rem; font-weight: 600; margin-bottom: 0.6rem; padding: 0; }
.dos { display: grid; gap: 0 0.75rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); }
.ventajas { margin-top: 0.5rem; padding: 0.9rem 1rem; border-radius: 0.7rem; background: var(--crema); font-size: 0.92rem; }
.ventajas p { margin: 0 0 0.3rem; }
.ventajas ul { margin: 0 0 0.5rem; padding-left: 1.1rem; }
.ventajas a { display: inline-flex; min-height: 44px; align-items: center; color: var(--oliva); font-weight: 600; }
</style>
