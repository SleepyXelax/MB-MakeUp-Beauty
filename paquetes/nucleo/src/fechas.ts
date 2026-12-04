/**
 * Fechas siempre interpretadas en la zona del negocio (Europe/Madrid), no en la del servidor
 * (lección de la web del club: las Cloud Functions corren en UTC).
 */
export const ZONA_NEGOCIO = 'Europe/Madrid';

export interface PartesFecha {
  anio: number;
  mes: number; // 1-12
  dia: number;
  hora: number;
  minuto: number;
  diaSemana: number; // 1 = lunes … 7 = domingo
}

const DIAS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export function partesEnZona(instante: Date, zona = ZONA_NEGOCIO): PartesFecha {
  const formato = new Intl.DateTimeFormat('en-GB', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const p = Object.fromEntries(formato.formatToParts(instante).map((x) => [x.type, x.value]));
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour),
    minuto: Number(p.minute),
    diaSemana: DIAS[p.weekday ?? ''] ?? 0,
  };
}

/** Diferencia en minutos entre la hora local de la zona y UTC para ese instante. */
function desfaseMinutos(instante: Date, zona: string): number {
  const p = partesEnZona(instante, zona);
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto);
  const sinSegundos = Math.floor(instante.getTime() / 60000) * 60000;
  return (comoUtc - sinSegundos) / 60000;
}

/**
 * Convierte una hora "de reloj" del negocio (p. ej. 2027-03-28 10:00 en Madrid) en un instante real.
 * Tiene en cuenta los cambios de hora de marzo y octubre.
 */
export function instanteEnZona(
  anio: number,
  mes: number,
  dia: number,
  hora = 0,
  minuto = 0,
  zona = ZONA_NEGOCIO,
): Date {
  const aproximado = Date.UTC(anio, mes - 1, dia, hora, minuto);
  let instante = new Date(aproximado - desfaseMinutos(new Date(aproximado), zona) * 60000);
  // Segunda pasada por si el primer cálculo cayó al otro lado de un cambio de hora.
  instante = new Date(aproximado - desfaseMinutos(instante, zona) * 60000);
  return instante;
}

/** ¿Faltan al menos `horas` horas desde `ahora` hasta `inicio`? (regla de cancelación con devolución). */
export function conAntelacion(inicio: Date, ahora: Date, horas: number): boolean {
  return inicio.getTime() - ahora.getTime() >= horas * 3600_000;
}
