export interface IcsEventInput {
  uid: string;
  title: string;
  description: string;
  location: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timeZone: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsLocalStamp(date: string, hhmm: string): string {
  const d = date.replace(/-/g, "");
  const [h, m] = hhmm.split(":");
  return `${d}T${(h ?? "00").padStart(2, "0")}${(m ?? "00").padStart(2, "0")}00`;
}

export function generateIcsContent(input: IcsEventInput): string {
  const nowUtc = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const dtStart = toIcsLocalStamp(input.date, input.startTime);
  const dtEnd = toIcsLocalStamp(input.date, input.endTime);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AgendaBeauty SaaS//Booking//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(input.uid)}@agendabeauty`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART;TZID=${input.timeZone}:${dtStart}`,
    `DTEND;TZID=${input.timeZone}:${dtEnd}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    `DESCRIPTION:${escapeIcsText(input.description)}`,
    `LOCATION:${escapeIcsText(input.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
