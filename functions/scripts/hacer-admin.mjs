#!/usr/bin/env node
/**
 * Da (o quita) el rol de administración a una cuenta. Lo ejecuta Sleepy en su equipo, con una cuenta
 * de servicio del proyecto (GOOGLE_APPLICATION_CREDENTIALS) y nunca desde la web.
 *   node functions/scripts/hacer-admin.mjs correo@ejemplo.com          → da el rol
 *   node functions/scripts/hacer-admin.mjs correo@ejemplo.com --quitar → lo quita
 * La persona tiene que cerrar sesión y volver a entrar para que el cambio se aplique.
 */
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const [correo, opcion] = process.argv.slice(2);
if (!correo) {
  console.error('Uso: node functions/scripts/hacer-admin.mjs <correo> [--quitar]');
  process.exit(1);
}
initializeApp({ credential: applicationDefault() });
const usuario = await getAuth().getUserByEmail(correo);
const admin = opcion !== '--quitar';
await getAuth().setCustomUserClaims(usuario.uid, { ...usuario.customClaims, admin });
console.log(admin ? `✓ ${correo} ya es administradora.` : `✓ ${correo} ya no es administradora.`);
