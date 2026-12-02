import { describe, expect, it } from "vitest";
import { calculateAvailability } from "@/lib/engine/availability.engine";
import {
  formatDateLongEs,
  isoIntervalToLocalMinuteRange,
} from "@/lib/utils/timezone";

describe("Timezone safety (America/Guayaquil GMT-5)", () => {
  it("formatea YYYY-MM-DD sin retroceder al día anterior en GMT-5", () => {
    const formatted = formatDateLongEs("2026-11-15", "America/Guayaquil");
    expect(formatted).toContain("15");
    expect(formatted.toLowerCase()).toContain("noviembre");
    expect(formatted).toContain("2026");
  });

  it("convierte eventos UTC de Google Calendar a hora local GMT-5 sin desfase de 5 horas", () => {
    // 15:00Z - 16:30Z equivale a 10:00 - 11:30 hora Ecuador (GMT-5)
    const range = isoIntervalToLocalMinuteRange(
      "2026-11-16T15:00:00.000Z",
      "2026-11-16T16:30:00.000Z",
      "2026-11-16",
      "America/Guayaquil"
    );
    expect(range).toEqual({ startMin: 10 * 60, endMin: 11 * 60 + 30 });
  });
});

describe("Availability engine (duración dinámica, buffer y Google UTC)", () => {
  const workingHours = [
    { diaSemana: 1, horaApertura: "08:00", horaCierre: "18:00" }, // Lunes
  ];

  it("respeta la duración real del servicio (Novias 150 min no ofrece 16:00 si cierra a 18:00)", () => {
    // 2026-11-16 es Lunes
    const slots = calculateAvailability({
      date: "2026-11-16",
      timeZone: "America/Guayaquil",
      serviceDurationMinutes: 150,
      workingHours,
      existingAppointments: [],
      scheduleBlocks: [],
      bufferMinutes: 15,
      ignorePastSlots: true,
    });

    const times = slots.map((s) => s.time);
    expect(times).toContain("08:00");
    expect(times).toContain("15:30"); // 15:30 + 2h30 = 18:00 (entra justo)
    expect(times).not.toContain("16:00"); // 16:00 + 2h30 = 18:30 (excede cierre)
  });

  it("bloquea el horario local correcto cuando Google Calendar responde en UTC", () => {
    const slots = calculateAvailability({
      date: "2026-11-16",
      timeZone: "America/Guayaquil",
      serviceDurationMinutes: 60,
      workingHours,
      existingAppointments: [],
      scheduleBlocks: [],
      googleBusyIso: [
        // 15:00Z - 16:00Z => 10:00 - 11:00 en Ecuador
        { start: "2026-11-16T15:00:00Z", end: "2026-11-16T16:00:00Z" },
      ],
      bufferMinutes: 0,
      ignorePastSlots: true,
    });

    const slot10 = slots.find((s) => s.time === "10:00");
    const slot15 = slots.find((s) => s.time === "15:00");
    expect(slot10?.available).toBe(false);
    expect(slot15?.available).toBe(true);
  });

  it("aplica buffer entre citas existentes y nuevas reservas", () => {
    const slots = calculateAvailability({
      date: "2026-11-16",
      timeZone: "America/Guayaquil",
      serviceDurationMinutes: 60,
      workingHours,
      existingAppointments: [{ startMin: 10 * 60, endMin: 11 * 60 }], // 10:00-11:00
      scheduleBlocks: [],
      bufferMinutes: 15,
      ignorePastSlots: true,
    });

    // 11:00 choca con el buffer de 15 min (11:00-11:15)
    expect(slots.find((s) => s.time === "11:00")?.available).toBe(false);
    // 11:30 sí debe estar disponible
    expect(slots.find((s) => s.time === "11:30")?.available).toBe(true);
  });
});
