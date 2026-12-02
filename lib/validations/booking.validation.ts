import { z } from "zod";

export const personalInfoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(120, "El nombre no puede exceder 120 caracteres"),
  email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido")
    .max(255, "El email no puede exceder 255 caracteres"),
  phone: z
    .string()
    .trim()
    .min(7, "El teléfono debe tener al menos 7 dígitos")
    .max(25, "El teléfono no puede exceder 25 caracteres")
    .regex(/^\+?[\d\s\-()]+$/, "Formato de teléfono inválido"),
  documentId: z
    .string()
    .trim()
    .min(6, "La cédula o RUC es requerida (mínimo 6 caracteres)")
    .max(20, "El documento no puede exceder 20 caracteres"),
  notes: z.string().trim().max(500, "Las notas no deben superar 500 caracteres").optional().default(""),
});

export const createBookingSchema = z
  .object({
    name: personalInfoSchema.shape.name,
    email: personalInfoSchema.shape.email,
    phone: personalInfoSchema.shape.phone,
    documentId: personalInfoSchema.shape.documentId,
    notes: z.string().trim().max(500).optional().default(""),
    serviceId: z.string().min(1, "Debes seleccionar un servicio"),
    addonIds: z.array(z.string()).optional().default([]),
    locationType: z.enum(["studio", "home", "outOfCity"]),
    address: z.string().trim().max(500).optional().default(""),
    reference: z.string().trim().max(255).optional().default(""),
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
    timeSlot: z.string().regex(/^\d{2}:\d{2}$/, "Horario inválido (HH:mm)"),
    percentage: z.union([z.literal(50), z.literal(100)]),
    trackingCode: z.string().trim().min(4).max(32),
    receiptBase64: z.string().min(1, "Debes adjuntar el comprobante de pago"),
    receiptFileName: z.string().min(1, "Nombre de archivo requerido").max(200),
    acceptedPolicies: z.literal(true, {
      errorMap: () => ({ message: "Debes aceptar las políticas de reservación" }),
    }),
  })
  .refine(
    (data) => data.locationType === "studio" || data.address.trim().length >= 3,
    {
      message: "Ingresa la dirección para el servicio a domicilio o fuera de ciudad",
      path: ["address"],
    }
  );

export type PersonalInfoInput = z.infer<typeof personalInfoSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
