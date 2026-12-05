/**
 * Formaciones de ejemplo. Las reales las crea la administración desde el panel (colección cursos);
 * en cuanto haya alguna en Firestore, la web muestra esas en lugar de estas.
 */
import { euros } from '@kit/nucleo';
import type { Curso } from '@mb/modelo';

export const cursosEjemplo: Curso[] = [
  {
    id: 'automaquillaje',
    nombre: 'Curso de automaquillaje',
    modalidad: 'personalizada',
    duracion: '3 h',
    precio: euros(120),
    incluye: ['Clase individual en el salón', 'Análisis de tu piel y tu rostro', 'Lista de productos recomendados', 'Fotos del resultado'],
    descripcion: 'Aprende a maquillarte para el día a día y para ocasiones especiales.',
    activo: true,
    orden: 1,
  },
  {
    id: 'ejemplo-maquillaje-profesional',
    nombre: 'Maquillaje profesional (ejemplo)',
    modalidad: 'presencial',
    duracion: '2 días · 12 h',
    precio: euros(250),
    incluye: ['Teoría de color y visagismo', 'Prácticas con modelo', 'Material durante el curso', 'Diploma de asistencia'],
    activo: true,
    orden: 2,
  },
  {
    id: 'ejemplo-cejas-online',
    nombre: 'Diseño de cejas (ejemplo)',
    modalidad: 'online',
    duracion: '4 h en vídeo',
    precio: euros(60),
    incluye: ['Acceso a las clases durante 6 meses', 'Plantillas descargables', 'Resolución de dudas por WhatsApp'],
    activo: true,
    orden: 3,
  },
];
