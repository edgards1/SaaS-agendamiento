import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  computeTenantAvailability,
  createTenantBooking,
  DomainError,
  reviewTenantBooking,
} from "@/lib/services/booking.service";
import { getTenantPublicBootstrap } from "@/lib/database/store";
import { TENANT_IDS } from "@/lib/database/seed-data";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agendamiento-test-"));
const tempStoreFile = path.join(tempDir, "store.json");

beforeAll(() => {
  process.env.DB_MODE = "local";
  process.env.LOCAL_STORE_PATH = tempStoreFile;
  delete process.env.RESEND_API_KEY;
});

afterAll(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("Multi-tenant SaaS booking flow (Fer Herrera vs Lesley García)", () => {
  const testDate = "2027-05-10"; // Lunes futuro

  it("carga seeds aislados con temas y correos propios para ambos negocios", async () => {
    const fer = await getTenantPublicBootstrap("ferherrera");
    const lesley = await getTenantPublicBootstrap("lesleygarciabeauty");

    expect(fer?.tenant.tema).toBe("dark-luxury");
    expect(fer?.tenant.emailNotificaciones).toBe("edgar_delgado_scott@hotmail.com");
    expect(fer?.addons.some((a) => a.id === "hair-styling")).toBe(true);

    expect(lesley?.tenant.tema).toBe("editorial-light");
    expect(lesley?.tenant.emailNotificaciones).toBe("lesleygarciabeauty@gmail.com");
  });

  it("calcula precio y duración con complemento, bloquea doble reserva (409) y mantiene aislamiento entre tenants", async () => {
    const created = await createTenantBooking({
      slug: "ferherrera",
      ignorePastSlots: true,
      input: {
        name: "Carolina Mendoza",
        email: "carolina@ejemplo.com",
        phone: "+593991234567",
        documentId: "0912345678",
        notes: "Boda en la tarde, piel blindada",
        serviceId: "bridal-glam", // $200, 150 min
        addonIds: ["hair-styling"], // +$35, +60 min => $235, 210 min (3.5h)
        locationType: "studio",
        address: "",
        reference: "",
        date: testDate,
        timeSlot: "09:00",
        percentage: 50,
        trackingCode: "FH-TEST1",
        receiptBase64: Buffer.from("fake-image").toString("base64"),
        receiptFileName: "comprobante.png",
        acceptedPolicies: true,
      },
    });

    expect(created.appointment.servicioPrecio).toBe(235);
    expect(created.appointment.montoPagado).toBe(117.5);
    expect(created.appointment.horaInicio).toBe("09:00");
    expect(created.appointment.horaFin).toBe("12:30");
    expect(created.appointment.estado).toBe("pendiente_de_revision");
    expect(created.icsContent).toContain("BEGIN:VEVENT");

    // 1. Intentar reservar a las 10:00 en Fer Herrera debe fallar con 409 Conflict
    await expect(
      createTenantBooking({
        slug: "ferherrera",
        ignorePastSlots: true,
        input: {
          name: "Otra Clienta",
          email: "otra@ejemplo.com",
          phone: "+593990001111",
          documentId: "0987654321",
          notes: "",
          serviceId: "social-glam",
          addonIds: [],
          locationType: "studio",
          address: "",
          reference: "",
          date: testDate,
          timeSlot: "10:00",
          percentage: 50,
          trackingCode: "FH-TEST2",
          receiptBase64: Buffer.from("fake-image").toString("base64"),
          receiptFileName: "comprobante.png",
          acceptedPolicies: true,
        },
      })
    ).rejects.toMatchObject({ statusCode: 409 } satisfies Partial<DomainError>);

    // 2. El mismo horario en Lesley García sigue DISPONIBLE (aislamiento entre tenants)
    const lesleyAvail = await computeTenantAvailability({
      slug: "lesleygarciabeauty",
      date: testDate,
      serviceId: "social-maquillaje",
      ignorePastSlots: true,
    });
    expect(lesleyAvail.slots.find((s) => s.time === "09:00")?.available).toBe(true);

    // 3. El admin de Lesley NO puede aprobar una cita de Fer Herrera (aislamiento admin)
    await expect(
      reviewTenantBooking({
        negocioId: TENANT_IDS.LESLEY_GARCIA,
        citaId: created.appointment.id,
        action: "approve",
      })
    ).rejects.toMatchObject({ statusCode: 404 } satisfies Partial<DomainError>);

    // 4. El admin de Fer Herrera SÍ puede aprobar y el mensaje lleva su marca (no Lesley)
    const approved = await reviewTenantBooking({
      negocioId: TENANT_IDS.FER_HERRERA,
      citaId: created.appointment.id,
      action: "approve",
    });
    expect(approved.appointment.estado).toBe("confirmada");
    expect(approved.clientWhatsappUrl).toContain("Fer%20Herrera");
    expect(approved.clientWhatsappUrl).not.toContain("Lesley");
  });
});
