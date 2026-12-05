/**
 * Reglas de Firestore contra el emulador: para cada colección, el caso legítimo Y el ataque (regla 2 del Kit).
 * Ejecutar con: pnpm test:reglas
 */
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let entorno: RulesTestEnvironment;
const perfil = {
  nombre: 'Ana',
  apellidos: 'Prueba Ficticia',
  telefono: '600 11 22 33',
  email: 'ana@ejemplo.com',
  alergias: 'Ninguna',
  consentimientoSalud: '2026-12-04T10:00:00.000Z',
  aceptaWhatsApp: true,
  creadoEn: '2026-12-04T10:00:00.000Z',
};

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-mb',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => entorno.cleanup());
beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'clientas/ana'), perfil);
    await setDoc(doc(db, 'clientas/ana/tratamientos/t1'), { servicioId: 'x', nombre: 'x', fecha: '2026-11-01', fotos: [] });
    await setDoc(doc(db, 'reservas/r1'), { clientaUid: 'ana', estado: 'solicitada' });
    await setDoc(doc(db, 'pagos/p1'), { estado: 'pendiente', importe: 100 });
    await setDoc(doc(db, 'cursos/visible'), { activo: true });
    await setDoc(doc(db, 'cursos/oculto'), { activo: false });
  });
});

const ana = () => entorno.authenticatedContext('ana', { email: 'ana@ejemplo.com' }).firestore();
const eva = () => entorno.authenticatedContext('eva', { email: 'eva@ejemplo.com' }).firestore();
const admin = () => entorno.authenticatedContext('jefa', { email: 'jefa@ejemplo.com', admin: true }).firestore();
const anonima = () => entorno.unauthenticatedContext().firestore();

describe('catálogo público', () => {
  it('cualquiera lee la carta y los cursos activos', async () => {
    await assertSucceeds(getDoc(doc(anonima(), 'catalogo/servicios')));
    await assertSucceeds(getDoc(doc(anonima(), 'cursos/visible')));
  });
  it('nadie salvo admin lee cursos ocultos ni escribe el catálogo', async () => {
    await assertFails(getDoc(doc(anonima(), 'cursos/oculto')));
    await assertFails(setDoc(doc(ana(), 'catalogo/servicios'), { bloques: [] }));
    await assertFails(setDoc(doc(ana(), 'ajustes/negocio'), { senalPorcentaje: 0 }));
    await assertSucceeds(getDoc(doc(admin(), 'cursos/oculto')));
    await assertSucceeds(setDoc(doc(admin(), 'catalogo/servicios'), { bloques: [] }));
  });
});

describe('cuentas de clientas', () => {
  it('cada clienta lee lo suyo; otra clienta no', async () => {
    await assertSucceeds(getDoc(doc(ana(), 'clientas/ana')));
    await assertSucceeds(getDoc(doc(ana(), 'clientas/ana/tratamientos/t1')));
    await assertFails(getDoc(doc(eva(), 'clientas/ana')));
    await assertFails(getDoc(doc(eva(), 'clientas/ana/tratamientos/t1')));
    await assertSucceeds(getDoc(doc(admin(), 'clientas/ana')));
  });
  it('se registra con su propio uid y correo', async () => {
    await assertSucceeds(setDoc(doc(eva(), 'clientas/eva'), { ...perfil, email: 'eva@ejemplo.com' }));
  });
  it('ataque: crear el perfil de otra, con otro correo o con campos extra (rol)', async () => {
    await assertFails(setDoc(doc(eva(), 'clientas/otra'), { ...perfil, email: 'eva@ejemplo.com' }));
    await assertFails(setDoc(doc(eva(), 'clientas/eva'), perfil));
    await assertFails(setDoc(doc(eva(), 'clientas/eva'), { ...perfil, email: 'eva@ejemplo.com', admin: true }));
  });
  it('ataque: alergias sin consentimiento o teléfono inventado', async () => {
    await assertFails(setDoc(doc(eva(), 'clientas/eva'), { ...perfil, email: 'eva@ejemplo.com', consentimientoSalud: '' }));
    await assertFails(setDoc(doc(eva(), 'clientas/eva'), { ...perfil, email: 'eva@ejemplo.com', telefono: '<script>' }));
  });
  it('edita sus datos pero no el correo ni la fecha de alta', async () => {
    await assertSucceeds(updateDoc(doc(ana(), 'clientas/ana'), { telefono: '611 22 33 44' }));
    await assertFails(updateDoc(doc(ana(), 'clientas/ana'), { email: 'otro@ejemplo.com' }));
    await assertFails(updateDoc(doc(ana(), 'clientas/ana'), { creadoEn: '2020-01-01' }));
  });
  it('ataque: escribir sus propios tratamientos o borrar su cuenta directamente', async () => {
    await assertFails(setDoc(doc(ana(), 'clientas/ana/tratamientos/t2'), { servicioId: 'x' }));
    await assertFails(deleteDoc(doc(ana(), 'clientas/ana')));
    await assertSucceeds(setDoc(doc(admin(), 'clientas/ana/tratamientos/t2'), { servicioId: 'x' }));
  });
});

describe('reservas y pagos (solo el servidor escribe)', () => {
  it('la clienta ve su reserva; otra no', async () => {
    await assertSucceeds(getDoc(doc(ana(), 'reservas/r1')));
    await assertFails(getDoc(doc(eva(), 'reservas/r1')));
  });
  it('ataque: confirmar la reserva o marcar el pago como pagado desde el navegador', async () => {
    await assertFails(updateDoc(doc(ana(), 'reservas/r1'), { estado: 'confirmada' }));
    await assertFails(updateDoc(doc(admin(), 'pagos/p1'), { estado: 'pagado' }));
    await assertFails(setDoc(doc(anonima(), 'reservas/r2'), { clientaUid: null, senal: 0 }));
    await assertFails(getDoc(doc(ana(), 'pagos/p1')));
  });
  it('colecciones no previstas, cerradas', async () => {
    await assertFails(getDoc(doc(admin(), 'avisosPasarela/x')));
    await assertFails(setDoc(doc(ana(), 'cualquier/cosa'), { a: 1 }));
  });
});
