/**
 * Utilidades de zona horaria seguras para SaaS multi-tenant (por defecto America/Guayaquil, GMT-5).
 * Corrige los dos bugs históricos del sistema origen:
 *   1. `new Date("YYYY-MM-DD")` desplazado 1 día atrás en GMT-5 al formatear.
 *   2. `busy.start.substring(11, 16)` desfasado 5 horas cuando Google Calendar devuelve UTC ("Z").
 */

const DEFAULT_TZ = "America/Guayaquil";

export function hhmmToMinutes(timeStr: string): number {
  const clean = timeStr.includes("T") ? timeStr.split("T")[1] : timeStr;
  const [hStr, mStr] = clean.split(":");
  const h = Number.parseInt(hStr ?? "0", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function addMinutesToHHMM(startTime: string, durationMinutes: number): string {
  return minutesToHHMM(hhmmToMinutes(startTime) + durationMinutes);
}

/**
 * Calcula el día de la semana (0 = Domingo ... 6 = Sábado) de una fecha calendario `YYYY-MM-DD`
 * sin depender de la zona horaria del servidor.
 */
export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

/**
 * Formatea una fecha calendario `YYYY-MM-DD` en español sin desfase de día en GMT-5.
 */
export function formatDateLongEs(dateStr: string, timeZone = DEFAULT_TZ): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  // Usar mediodía UTC garantiza que en cualquier huso horario (-11 a +12) siga siendo el mismo día
  const safeDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(safeDate);
}

/**
 * Convierte un timestamp ISO (UTC "Z" o con offset) a partes de fecha/hora en la zona horaria del negocio.
 */
function getDatePartsInTz(date: Date, timeZone: string): {
  dateStr: string;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number.parseInt(map.hour ?? "0", 10) % 24;
  const minute = Number.parseInt(map.minute ?? "0", 10);

  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    hour,
    minute,
  };
}

/**
 * Convierte un intervalo ISO externo (ej. Google Calendar freebusy en UTC o con offset)
 * en un rango de minutos locales `[startMin, endMin]` respecto a `targetDateStr` en `timeZone`.
 * Retorna `null` si el intervalo no intersecta `targetDateStr`.
 */
export function isoIntervalToLocalMinuteRange(
  startIso: string,
  endIso: string,
  targetDateStr: string,
  timeZone = DEFAULT_TZ
): { startMin: number; endMin: number } | null {
  const startDate = new Date(startIso);
  const endDate = new Date(endIso);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return null;
  }

  const startLocal = getDatePartsInTz(startDate, timeZone);
  const endLocal = getDatePartsInTz(endDate, timeZone);

  if (endLocal.dateStr < targetDateStr || startLocal.dateStr > targetDateStr) {
    return null;
  }

  const startMin =
    startLocal.dateStr < targetDateStr
      ? 0
      : startLocal.hour * 60 + startLocal.minute;

  const endMin =
    endLocal.dateStr > targetDateStr
      ? 24 * 60
      : endLocal.hour * 60 + endLocal.minute;

  if (endMin <= startMin) return null;
  return { startMin, endMin };
}

/**
 * Devuelve la fecha y hora actual en la zona horaria del negocio (para ocultar slots ya pasados hoy).
 */
export function getNowInTimezone(timeZone = DEFAULT_TZ): {
  dateStr: string;
  minutesSinceMidnight: number;
} {
  const local = getDatePartsInTz(new Date(), timeZone);
  return {
    dateStr: local.dateStr,
    minutesSinceMidnight: local.hour * 60 + local.minute,
  };
}

/**
 * Construye un string ISO con el offset correcto para un instante local en la zona horaria dada.
 */
export function getTimezoneOffsetString(timeZone = DEFAULT_TZ): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT-5";
    const match = tzPart.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
    if (!match) return "-05:00";
    const [, sign, h, m] = match;
    return `${sign}${h.padStart(2, "0")}:${(m ?? "00").padStart(2, "0")}`;
  } catch {
    return "-05:00";
  }
}
