/**
 * Contrato de datos de MB Makeup&Beauty: lo que se guarda en Firestore y lo que viaja entre la web
 * y las Cloud Functions. Si cambias algo aquí, revisa firestore.rules y las pruebas de reglas.
 */
import type { Centimos } from '@kit/nucleo';

// ---------- Catálogo de servicios (documento catalogo/servicios; misma forma que web/src/data/servicios.json) ----------

export interface Servicio {
  id: string;
  nombre: string;
  /** Euros, tal como se muestran en la carta. El servidor lo pasa a céntimos al cobrar. */
  precio: number;
  /** true = «desde X €» (el precio final lo confirma la profesional). */
  precioDesde: boolean;
  duracion: string;
  descripcion?: string;
  imagen: string | null;
}
export interface SeccionCatalogo {
  nombre: string;
  diseno?: 'lista';
  servicios: Servicio[];
}
export interface BloqueCatalogo {
  id: string;
  nombre: string;
  marcapaginas: string;
  subtitulo: string;
  icono: string;
  secciones: SeccionCatalogo[];
}
export interface CatalogoServicios {
  fuente?: { nombre: string; url: string; consultado: string; nota?: string };
  bloques: BloqueCatalogo[];
}

// ---------- Formaciones (colección cursos) ----------

export const MODALIDADES = ['presencial', 'online', 'personalizada'] as const;
export type Modalidad = (typeof MODALIDADES)[number];

export interface Curso {
  id: string;
  nombre: string;
  modalidad: Modalidad;
  /** Texto libre: «3 h», «2 días (12 h)». */
  duracion: string;
  precio: Centimos;
  /** Qué incluye, en puntos cortos (se muestra como lista). */
  incluye: string[];
  descripcion?: string;
  activo: boolean;
  orden: number;
}

// ---------- Tienda de merch (colección productos) ----------

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  precio: Centimos;
  imagen: string | null;
  /** null = sin control de existencias. */
  existencias: number | null;
  activo: boolean;
  orden: number;
}

// ---------- Ofertas (colección ofertas) ----------

export interface Oferta {
  id: string;
  titulo: string;
  descripcion: string;
  /** Servicios a los que se aplica (vacío = oferta general). */
  servicioIds: string[];
  /** Fechas ISO (AAAA-MM-DD) en hora de Madrid, ambas incluidas. */
  desde: string;
  hasta: string;
  activa: boolean;
}

// ---------- Cuentas de clienta (colección clientas/{uid}) ----------

export interface PerfilClienta {
  nombre: string;
  apellidos: string;
  telefono: string;
  email: string;
  /** Dato de salud (RGPD art. 9): solo con consentimiento expreso; ver docs/decisiones/0005. */
  alergias: string;
  /** Fecha ISO en la que aceptó guardar las alergias. */
  consentimientoSalud: string;
  /** Acepta recibir recordatorios y anuncios por WhatsApp. */
  aceptaWhatsApp: boolean;
  creadoEn: string;
}

/** Tratamiento ya realizado (subcolección clientas/{uid}/tratamientos; solo lo escribe la administración). */
export interface TratamientoRealizado {
  id: string;
  servicioId: string;
  nombre: string;
  /** Fecha ISO del tratamiento. */
  fecha: string;
  /** Rutas de Cloud Storage (tratamientos/{uid}/...). */
  fotos: string[];
  notas?: string;
}

// ---------- Reservas, pedidos y pagos ----------

/**
 * Métodos de pago activos. Solo tarjeta (SumUp) por decisión de Sleepy del 4/12/2026: SumUp online no
 * ofrece Bizum ni transferencia en España. Añadir uno aquí obliga a darle soporte en functions/src/pagos.
 */
export const METODOS_PAGO = ['tarjeta'] as const;
export type MetodoPago = (typeof METODOS_PAGO)[number];

/** Estados del libro de pagos (ver .claude/agents/pagos.md del Kit). Solo los cambia el servidor. */
export const ESTADOS_PAGO = ['pendiente', 'pagado', 'fallido', 'caducado', 'reembolsado'] as const;
export type EstadoPago = (typeof ESTADOS_PAGO)[number];

export interface DatosInvitado {
  nombre: string;
  apellido: string;
  telefono: string;
  alergias: string;
  consentimientoSalud: boolean;
  email?: string;
  indicaciones?: string;
}

export interface SolicitudReserva {
  servicioId: string;
  metodoPago: MetodoPago;
  /** Solo si no hay sesión iniciada (modalidad invitada). */
  invitado?: DatosInvitado;
}

export interface SolicitudPedido {
  productoId: string;
  cantidad: number;
  metodoPago: MetodoPago;
  invitado?: DatosInvitado;
}

/** Lo que devuelve el servidor tras crear una reserva o pedido: la página de pago de SumUp. */
export interface RespuestaCobro {
  tipo: 'redireccion';
  url: string;
  referencia: string;
}

// ---------- Anuncios (colección anuncios) ----------

export interface Anuncio {
  id: string;
  titulo: string;
  /** Plantilla con {nombre}; se rellena por clienta al abrir WhatsApp. */
  mensaje: string;
  /** Visible también en la cuenta de las clientas. */
  publico: boolean;
  creadoEn: string;
}
