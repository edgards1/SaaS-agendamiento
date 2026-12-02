import {
  calculateAvailability,
  isTimeSlotAvailable,
} from "@/lib/engine/availability.engine";
import {
  createAppointmentWithClient,
  findAppointmentByIdForTenant,
  findTenantById,
  findTenantBySlug,
  getBlockingAppointmentsForDate,
  getPaymentMethods,
  getScheduleBlocksForDate,
  getServiceForTenant,
  getWorkingHours,
  updateAppointmentStatusForTenant,
} from "@/lib/database/store";
import {
  createGoogleCalendarEvent,
  getGoogleBusySlots,
  storeReceiptFile,
} from "./google.service";
import {
  sendBookingCreatedNotifications,
  sendBookingReviewedNotification,
} from "./email.service";
import { addMinutesToHHMM, formatDateLongEs } from "@/lib/utils/timezone";
import { generateIcsContent } from "@/lib/utils/ics";
import type { CreateBookingInput } from "@/lib/validations/booking.validation";
import type { AppointmentDTO, AvailabilitySlot } from "@/lib/types/domain";

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export async function computeTenantAvailability(params: {
  slug: string;
  date: string;
  serviceId: string;
  addonIds?: string[];
  ignorePastSlots?: boolean;
}): Promise<{
  date: string;
  serviceId: string;
  totalDurationMinutes: number;
  timeZone: string;
  slots: AvailabilitySlot[];
}> {
  const tenant = await findTenantBySlug(params.slug);
  if (!tenant) {
    throw new DomainError("Negocio no encontrado", 404);
  }

  const service = await getServiceForTenant(tenant.id, params.serviceId);
  if (!service) {
    throw new DomainError("Servicio no encontrado para este negocio", 404);
  }

  let extraMinutes = 0;
  for (const addonId of params.addonIds ?? []) {
    if (addonId === service.id) continue;
    const addon = await getServiceForTenant(tenant.id, addonId);
    if (addon) {
      extraMinutes += addon.duracionMinutos;
    }
  }

  const totalDurationMinutes = service.duracionMinutos + extraMinutes;

  const [workingHours, blocks, existingAppointments, googleBusyIso] = await Promise.all([
    getWorkingHours(tenant.id),
    getScheduleBlocksForDate(tenant.id, params.date),
    getBlockingAppointmentsForDate(tenant.id, params.date),
    getGoogleBusySlots(tenant.id, params.date, tenant.zonaHoraria),
  ]);

  const slots = calculateAvailability({
    date: params.date,
    timeZone: tenant.zonaHoraria,
    serviceDurationMinutes: totalDurationMinutes,
    workingHours,
    existingAppointments,
    scheduleBlocks: blocks,
    googleBusyIso,
    bufferMinutes: tenant.tiempoBuffer,
    ignorePastSlots: params.ignorePastSlots,
  });

  return {
    date: params.date,
    serviceId: service.id,
    totalDurationMinutes,
    timeZone: tenant.zonaHoraria,
    slots,
  };
}

export async function createTenantBooking(params: {
  slug: string;
  input: CreateBookingInput;
  ignorePastSlots?: boolean;
}): Promise<{
  appointment: AppointmentDTO;
  icsContent: string;
  whatsappUrl: string;
  notifications: { adminNotified: boolean; clientNotified: boolean; mode: "resend" | "fallback" };
}> {
  const tenant = await findTenantBySlug(params.slug);
  if (!tenant) {
    throw new DomainError("Negocio no encontrado", 404);
  }

  const service = await getServiceForTenant(tenant.id, params.input.serviceId);
  if (!service) {
    throw new DomainError("Servicio no encontrado", 404);
  }

  if (params.input.locationType === "home" && !service.disponibleDomicilio) {
    throw new DomainError("Este servicio no está disponible a domicilio", 400);
  }

  // Resolver complementos opcionales
  const addonNames: string[] = [];
  let extraPrice = 0;
  let extraMinutes = 0;
  for (const addonId of params.input.addonIds ?? []) {
    if (addonId === service.id) continue;
    const addon = await getServiceForTenant(tenant.id, addonId);
    if (addon) {
      addonNames.push(addon.nombre);
      extraPrice += addon.precioTotal;
      extraMinutes += addon.duracionMinutos;
    }
  }

  const totalPrice = Number((service.precioTotal + extraPrice).toFixed(2));
  const totalDuration = service.duracionMinutos + extraMinutes;
  const amountPaid = Number(
    (params.input.percentage === 50 ? totalPrice * 0.5 : totalPrice).toFixed(2)
  );

  // Validación atómica de disponibilidad (bloquea también citas en pendiente_de_revision)
  const availability = await computeTenantAvailability({
    slug: tenant.slug,
    date: params.input.date,
    serviceId: service.id,
    addonIds: params.input.addonIds,
    ignorePastSlots: params.ignorePastSlots,
  });

  if (!isTimeSlotAvailable(availability.slots, params.input.timeSlot)) {
    throw new DomainError(
      "Lo sentimos, este horario acaba de ser reservado. Por favor elige otro horario disponible.",
      409
    );
  }

  // Guardar comprobante (Google Drive si conectado, o fallback local)
  const storedReceipt = await storeReceiptFile({
    negocioId: tenant.id,
    negocioSlug: tenant.slug,
    trackingCode: params.input.trackingCode,
    base64Content: params.input.receiptBase64,
    originalFileName: params.input.receiptFileName,
  });

  const endTime = addMinutesToHHMM(params.input.timeSlot, totalDuration);
  const fullServiceName =
    addonNames.length > 0 ? `${service.nombre} + ${addonNames.join(" + ")}` : service.nombre;

  const appointment = await createAppointmentWithClient({
    negocioId: tenant.id,
    client: {
      nombre: params.input.name,
      email: params.input.email,
      telefono: params.input.phone,
      documentoId: params.input.documentId,
    },
    servicioId: service.id,
    servicioNombre: fullServiceName,
    servicioPrecio: totalPrice,
    servicioCategoria: service.categoriaId,
    servicioDuracionMinutos: totalDuration,
    complementos: addonNames,
    tipoUbicacion: params.input.locationType,
    direccion: params.input.address || null,
    referencia: params.input.reference || null,
    latitud: params.input.lat ?? null,
    longitud: params.input.lng ?? null,
    fecha: params.input.date,
    horaInicio: params.input.timeSlot,
    horaFin: endTime,
    montoPagado: amountPaid,
    porcentaje: params.input.percentage,
    codigoSeguimiento: params.input.trackingCode.toUpperCase(),
    comprobanteArchivo: storedReceipt.url,
    notas: params.input.notes || null,
  });

  const paymentMethods = await getPaymentMethods(tenant.id);

  // Notificación dual (negocio + acuse a clienta)
  const notifications = await sendBookingCreatedNotifications({
    tenant,
    appointment,
    paymentMethods,
    receiptBase64: params.input.receiptBase64,
    receiptFileName: params.input.receiptFileName,
  });

  const locationText =
    params.input.locationType === "studio"
      ? `Estudio ${tenant.nombre} (${tenant.ubicacionEstudio})`
      : `${params.input.address}${params.input.reference ? ` (${params.input.reference})` : ""}`;

  const icsContent = generateIcsContent({
    uid: appointment.codigoSeguimiento,
    title: `${appointment.servicioNombre} — ${tenant.nombre}`,
    description: `Código de seguimiento: ${appointment.codigoSeguimiento}\\nAbono: $${amountPaid} USD (${params.input.percentage}%)\\nWhatsApp: +${tenant.telefonoWhatsapp}`,
    location: locationText,
    date: appointment.fecha,
    startTime: appointment.horaInicio,
    endTime: appointment.horaFin,
    timeZone: tenant.zonaHoraria,
  });

  const waMessage = encodeURIComponent(
    `Hola ${tenant.nombre}, acabo de agendar mi cita:\n` +
      `• Servicio: ${appointment.servicioNombre}\n` +
      `• Fecha: ${formatDateLongEs(appointment.fecha, tenant.zonaHoraria)} a las ${appointment.horaInicio}\n` +
      `• Abono: $${amountPaid} USD (${params.input.percentage}%)\n` +
      `• Código: ${appointment.codigoSeguimiento}\n` +
      `Adjunté el comprobante en la plataforma.`
  );
  const whatsappUrl = `https://wa.me/${tenant.telefonoWhatsapp.replace(/\D/g, "")}?text=${waMessage}`;

  return { appointment, icsContent, whatsappUrl, notifications };
}

export async function reviewTenantBooking(params: {
  negocioId: string;
  citaId: string;
  action: "approve" | "reject";
}): Promise<{
  appointment: AppointmentDTO;
  emailSent: boolean;
  calendarSynced: boolean;
  clientWhatsappUrl: string | null;
}> {
  const tenant = await findTenantById(params.negocioId);
  if (!tenant) {
    throw new DomainError("Negocio no encontrado", 404);
  }

  // Aislamiento estricto multi-tenant: solo busca dentro de `params.negocioId`
  const appointment = await findAppointmentByIdForTenant(params.negocioId, params.citaId);
  if (!appointment) {
    throw new DomainError("Cita no encontrada para este negocio", 404);
  }

  if (appointment.estado !== "pendiente_de_revision") {
    throw new DomainError(
      `La cita está en estado "${appointment.estado}" y no puede volver a revisarse`,
      400
    );
  }

  if (params.action === "reject") {
    const updated = await updateAppointmentStatusForTenant(params.negocioId, params.citaId, {
      estado: "cancelada",
    });
    const emailSent = await sendBookingReviewedNotification({
      tenant,
      appointment: updated!,
      decision: "rejected",
    });
    return {
      appointment: updated!,
      emailSent,
      calendarSynced: false,
      clientWhatsappUrl: null,
    };
  }

  // Aprobar: intentar sincronizar con Google Calendar del negocio
  const locationText =
    appointment.tipoUbicacion === "studio"
      ? `Estudio ${tenant.nombre} (${tenant.ubicacionEstudio})`
      : `${appointment.direccion ?? ""}${appointment.referencia ? ` (${appointment.referencia})` : ""}`;

  const eventId = await createGoogleCalendarEvent(tenant.id, {
    summary: `${appointment.servicioNombre} — ${appointment.cliente?.nombre ?? "Clienta"}`,
    description: [
      `Clienta: ${appointment.cliente?.nombre ?? ""}`,
      `Email: ${appointment.cliente?.email ?? ""}`,
      `Teléfono: ${appointment.cliente?.telefono ?? ""}`,
      `Servicio: ${appointment.servicioNombre} ($${appointment.servicioPrecio})`,
      `Ubicación: ${locationText}`,
      `Abono: $${appointment.montoPagado} (${appointment.porcentaje}%)`,
      `Código: ${appointment.codigoSeguimiento}`,
      appointment.notas ? `Notas: ${appointment.notas}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    location: locationText,
    date: appointment.fecha,
    startTime: appointment.horaInicio,
    endTime: appointment.horaFin,
    timeZone: tenant.zonaHoraria,
  });

  const updated = await updateAppointmentStatusForTenant(params.negocioId, params.citaId, {
    estado: "confirmada",
    eventoGoogleId: eventId,
    cargaCalendar: Boolean(eventId),
  });

  const emailSent = await sendBookingReviewedNotification({
    tenant,
    appointment: updated!,
    decision: "approved",
  });

  const clientPhoneClean = appointment.cliente?.telefono.replace(/\D/g, "") ?? "";
  const clientWhatsappUrl = clientPhoneClean
    ? `https://wa.me/${clientPhoneClean}?text=${encodeURIComponent(
        `Hola ${appointment.cliente?.nombre ?? ""}, ¡tu cita en ${tenant.nombre} ha sido CONFIRMADA!\n\n` +
          `• Servicio: ${appointment.servicioNombre}\n` +
          `• Fecha: ${formatDateLongEs(appointment.fecha, tenant.zonaHoraria)}\n` +
          `• Horario: ${appointment.horaInicio} – ${appointment.horaFin}\n` +
          `¡Te esperamos!`
      )}`
    : null;

  return {
    appointment: updated!,
    emailSent,
    calendarSynced: Boolean(eventId),
    clientWhatsappUrl,
  };
}
