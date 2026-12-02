import {
  getDayOfWeekFromDateStr,
  getNowInTimezone,
  hhmmToMinutes,
  isoIntervalToLocalMinuteRange,
  minutesToHHMM,
} from "@/lib/utils/timezone";
import type { AvailabilitySlot } from "@/lib/types/domain";

export interface MinuteInterval {
  startMin: number;
  endMin: number;
}

export interface WorkingHourWindow {
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
}

export interface ExternalBusyIso {
  start: string;
  end: string;
}

export interface AvailabilityInput {
  date: string; // YYYY-MM-DD
  timeZone: string;
  serviceDurationMinutes: number;
  workingHours: WorkingHourWindow[];
  /** Citas locales ya convertidas a minutos del día (incluye pendiente_de_revision, pendiente, confirmada) */
  existingAppointments: MinuteInterval[];
  /** Bloqueos de agenda ya convertidos a minutos del día */
  scheduleBlocks: MinuteInterval[];
  /** Eventos externos (ej. Google Calendar freebusy en UTC o con offset) */
  googleBusyIso?: ExternalBusyIso[];
  bufferMinutes: number;
  slotIntervalMinutes?: number;
  /** Permite desactivar filtrado de horas pasadas en tests deterministas */
  ignorePastSlots?: boolean;
}

function intervalsOverlap(a: MinuteInterval, b: MinuteInterval): boolean {
  return a.startMin < b.endMin && a.endMin > b.startMin;
}

/**
 * Motor de disponibilidad multi-tenant:
 * - Usa duración real del servicio (+ complementos) + buffer del negocio.
 * - Convierte bloques de Google Calendar (UTC o con offset) a minutos locales del huso del negocio.
 * - Bloquea slots ocupados por citas en `pendiente_de_revision` para evitar reservas duplicadas.
 * - Oculta horarios que ya pasaron si `date` es hoy en la zona horaria del negocio.
 */
export function calculateAvailability(input: AvailabilityInput): AvailabilitySlot[] {
  const dayOfWeek = getDayOfWeekFromDateStr(input.date);
  const dayHours = input.workingHours.find((h) => h.diaSemana === dayOfWeek);
  if (!dayHours) return [];

  const openMin = hhmmToMinutes(dayHours.horaApertura);
  const closeMin = hhmmToMinutes(dayHours.horaCierre);
  const duration = Math.max(15, Math.round(input.serviceDurationMinutes));
  const buffer = Math.max(0, Math.round(input.bufferMinutes));
  const interval = input.slotIntervalMinutes ?? 30;

  if (closeMin <= openMin || openMin + duration > closeMin) {
    return [];
  }

  const googleBusyMinutes: MinuteInterval[] = (input.googleBusyIso ?? [])
    .map((b) => isoIntervalToLocalMinuteRange(b.start, b.end, input.date, input.timeZone))
    .filter((r): r is MinuteInterval => r !== null);

  // Las citas locales ocupan [startMin, endMin + buffer] para dar margen entre clientas
  const allBusy: MinuteInterval[] = [
    ...input.existingAppointments.map((a) => ({
      startMin: Math.max(0, a.startMin - buffer),
      endMin: a.endMin + buffer,
    })),
    ...input.scheduleBlocks,
    ...googleBusyMinutes,
  ];

  const now = input.ignorePastSlots ? null : getNowInTimezone(input.timeZone);
  const isToday = now !== null && now.dateStr === input.date;
  const isPastDay = now !== null && input.date < now.dateStr;
  if (isPastDay) return [];

  const slots: AvailabilitySlot[] = [];

  for (let startMin = openMin; startMin + duration <= closeMin; startMin += interval) {
    const endMin = startMin + duration;
    const candidate: MinuteInterval = { startMin, endMin };

    const isPastSlot = isToday && now !== null && startMin <= now.minutesSinceMidnight + 30;
    const isBusy = isPastSlot || allBusy.some((b) => intervalsOverlap(candidate, b));

    slots.push({
      time: minutesToHHMM(startMin),
      endTime: minutesToHHMM(endMin),
      available: !isBusy,
    });
  }

  return slots;
}

export function isTimeSlotAvailable(
  slots: AvailabilitySlot[],
  requestedTime: string
): boolean {
  const match = slots.find((s) => s.time === requestedTime);
  return Boolean(match?.available);
}
