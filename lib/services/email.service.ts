import { Resend } from "resend";
import { formatDateLongEs } from "@/lib/utils/timezone";
import type { AppointmentDTO, PaymentMethodDTO, TenantConfig } from "@/lib/types/domain";

const LOCATION_LABELS: Record<string, string> = {
  studio: "En estudio",
  home: "A domicilio",
  outOfCity: "Fuera de la ciudad",
};

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getFromAddress(tenant: TenantConfig): string {
  const fromEmail = process.env.EMAIL_FROM?.trim() || "onboarding@resend.dev";
  return `${tenant.nombre} <${fromEmail}>`;
}

function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAdminNotificationHtml(
  tenant: TenantConfig,
  appointment: AppointmentDTO,
  appUrl: string
): string {
  const clientName = appointment.cliente?.nombre ?? "Cliente";
  const clientEmail = appointment.cliente?.email ?? "";
  const clientPhone = appointment.cliente?.telefono ?? "";
  const locationLabel = LOCATION_LABELS[appointment.tipoUbicacion] ?? appointment.tipoUbicacion;
  const fullAddress = appointment.direccion
    ? `${appointment.direccion}${appointment.referencia ? ` (${appointment.referencia})` : ""}`
    : tenant.ubicacionEstudio;

  const clientWa = sanitizePhone(clientPhone);
  const waConfirmMsg = encodeURIComponent(
    `Hola ${clientName}, recibimos tu solicitud de cita en ${tenant.nombre} (${appointment.servicioNombre} el ${formatDateLongEs(appointment.fecha, tenant.zonaHoraria)} a las ${appointment.horaInicio}). Código: ${appointment.codigoSeguimiento}.`
  );

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; background: #0A0807; color: #F6F0EA; padding: 32px 24px; border-radius: 16px;">
      <p style="font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: #E89B75; margin: 0 0 8px;">
        Nueva Reserva Pendiente de Revisión
      </p>
      <h1 style="font-size: 24px; margin: 0 0 18px; color: #F6F0EA;">
        ${escapeHtml(appointment.servicioNombre)} — ${escapeHtml(clientName)}
      </h1>

      <div style="background: #14100E; border: 1px solid rgba(246,240,234,0.14); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #F6F0EA;">
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Clienta</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${escapeHtml(clientName)}</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Email</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(clientEmail)}</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">WhatsApp</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(clientPhone)}</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Fecha</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${escapeHtml(formatDateLongEs(appointment.fecha, tenant.zonaHoraria))}</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Horario</td><td style="padding: 6px 0; text-align: right; font-family: monospace;">${appointment.horaInicio} – ${appointment.horaFin} (${appointment.servicioDuracionMinutos} min)</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Modalidad</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(locationLabel)} · ${escapeHtml(fullAddress)}</td></tr>
          ${
            appointment.complementos.length > 0
              ? `<tr><td style="padding: 6px 0; color: #E7D4C7;">Complementos</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(appointment.complementos.join(", "))}</td></tr>`
              : ""
          }
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Total / Abonado</td><td style="padding: 6px 0; text-align: right; color: #E89B75; font-weight: 600;">$${appointment.montoPagado} USD (${appointment.porcentaje}% de $${appointment.servicioPrecio})</td></tr>
          <tr><td style="padding: 6px 0; color: #E7D4C7;">Código</td><td style="padding: 6px 0; text-align: right; font-family: monospace; letter-spacing: 1px;">${escapeHtml(appointment.codigoSeguimiento)}</td></tr>
          ${
            appointment.notas
              ? `<tr><td style="padding: 6px 0; color: #E7D4C7;">Notas</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(appointment.notas)}</td></tr>`
              : ""
          }
        </table>
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="${appUrl}/admin/revision" style="display: inline-block; background: #F6F0EA; color: #0A0807; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 999px; margin-right: 10px;">
          Revisar y aprobar en Panel
        </a>
        ${
          clientWa
            ? `<a href="https://wa.me/${clientWa}?text=${waConfirmMsg}" style="display: inline-block; border: 1px solid #E89B75; color: #E89B75; text-decoration: none; font-weight: 500; font-size: 14px; padding: 12px 20px; border-radius: 999px;">
                Escribir a la clienta
              </a>`
            : ""
        }
      </div>
    </div>
  `;
}

function buildClientReceiptHtml(
  tenant: TenantConfig,
  appointment: AppointmentDTO,
  status: "received" | "approved" | "rejected",
  paymentMethods: PaymentMethodDTO[]
): string {
  const clientName = appointment.cliente?.nombre ?? "Clienta";
  const balance = Math.max(0, appointment.servicioPrecio - appointment.montoPagado);
  const locationLabel = LOCATION_LABELS[appointment.tipoUbicacion] ?? appointment.tipoUbicacion;
  const fullAddress = appointment.direccion
    ? `${appointment.direccion}${appointment.referencia ? ` (${appointment.referencia})` : ""}`
    : tenant.ubicacionEstudio;

  const headline =
    status === "approved"
      ? "Tu cita está confirmada"
      : status === "rejected"
        ? "No pudimos validar tu comprobante"
        : "Recibimos tu solicitud de cita";

  const subtitle =
    status === "approved"
      ? `¡Gracias ${escapeHtml(clientName)}! Validamos tu comprobante y tu horario quedó reservado en nuestra agenda.`
      : status === "rejected"
        ? `Hola ${escapeHtml(clientName)}, hubo un inconveniente al verificar tu comprobante. Por favor contáctanos por WhatsApp con tu código para resolverlo de inmediato.`
        : `Hola ${escapeHtml(clientName)}, recibimos tu comprobante y bloqueamos temporalmente tu horario mientras lo validamos.`;

  const isDark = tenant.tema === "dark-luxury";
  const bg = isDark ? "#0A0807" : "#FFFFFF";
  const cardBg = isDark ? "#14100E" : "#F7F6F3";
  const text = isDark ? "#F6F0EA" : "#111111";
  const muted = isDark ? "#E7D4C7" : "#57534E";
  const accent = tenant.colorSecundario || "#E89B75";

  const bankInfo =
    paymentMethods.length > 0 && status === "received"
      ? `<div style="background: ${cardBg}; border-radius: 10px; padding: 14px; margin-top: 16px; font-size: 12px; color: ${muted};">
          <strong style="color: ${text};">Cuentas oficiales:</strong><br/>
          ${paymentMethods
            .map((b) => `${escapeHtml(b.banco ?? "")} · ${escapeHtml(b.tipoCuenta ?? "")}: ${escapeHtml(b.numeroCuenta ?? "")} (${escapeHtml(b.titular ?? "")})`)
            .join("<br/>")}
        </div>`
      : "";

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: ${bg}; color: ${text}; padding: 32px 24px; border: 1px solid rgba(128,128,128,0.2); border-radius: 16px;">
      <p style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: ${accent}; margin: 0 0 8px;">
        ${escapeHtml(tenant.nombre)}
      </p>
      <h1 style="font-size: 24px; margin: 0 0 10px; color: ${text};">${headline}</h1>
      <p style="font-size: 14px; line-height: 1.6; color: ${muted}; margin: 0 0 22px;">${subtitle}</p>

      <div style="background: ${cardBg}; border-radius: 12px; padding: 18px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: ${text};">
          <tr><td style="padding: 6px 0; color: ${muted};">Servicio</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${escapeHtml(appointment.servicioNombre)}</td></tr>
          <tr><td style="padding: 6px 0; color: ${muted};">Fecha</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${escapeHtml(formatDateLongEs(appointment.fecha, tenant.zonaHoraria))}</td></tr>
          <tr><td style="padding: 6px 0; color: ${muted};">Horario</td><td style="padding: 6px 0; text-align: right; font-family: monospace;">${appointment.horaInicio} – ${appointment.horaFin}</td></tr>
          <tr><td style="padding: 6px 0; color: ${muted};">Modalidad</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(locationLabel)} · ${escapeHtml(fullAddress)}</td></tr>
          <tr><td style="padding: 6px 0; color: ${muted};">Abono (${appointment.porcentaje}%)</td><td style="padding: 6px 0; text-align: right; font-weight: 600; color: ${accent};">$${appointment.montoPagado} USD</td></tr>
          ${
            balance > 0
              ? `<tr><td style="padding: 6px 0; color: ${muted};">Saldo el día de tu cita</td><td style="padding: 6px 0; text-align: right;">$${balance} USD</td></tr>`
              : ""
          }
          <tr><td style="padding: 6px 0; color: ${muted};">Código de seguimiento</td><td style="padding: 6px 0; text-align: right; font-family: monospace; font-weight: 700; letter-spacing: 1px;">${escapeHtml(appointment.codigoSeguimiento)}</td></tr>
        </table>
      </div>

      ${bankInfo}

      <p style="font-size: 12px; line-height: 1.6; color: ${muted}; margin: 18px 0;">
        <strong style="color: ${text};">Política de reagendamiento:</strong> ${escapeHtml(tenant.politicaCancelacion)}
      </p>

      <div style="text-align: center; margin-top: 22px;">
        <a href="https://wa.me/${sanitizePhone(tenant.telefonoWhatsapp)}?text=${encodeURIComponent(`Hola, tengo una consulta sobre mi cita con código ${appointment.codigoSeguimiento}`)}" style="display: inline-block; background: ${accent}; color: #0A0807; text-decoration: none; font-weight: 600; font-size: 13px; padding: 11px 22px; border-radius: 999px;">
          Escribir por WhatsApp
        </a>
      </div>
    </div>
  `;
}

export interface NotificationOutcome {
  adminNotified: boolean;
  clientNotified: boolean;
  mode: "resend" | "fallback";
}

export async function sendBookingCreatedNotifications(params: {
  tenant: TenantConfig;
  appointment: AppointmentDTO;
  paymentMethods: PaymentMethodDTO[];
  receiptBase64: string;
  receiptFileName: string;
}): Promise<NotificationOutcome> {
  const resend = getResendClient();
  if (!resend) {
    return { adminNotified: false, clientNotified: false, mode: "fallback" };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
  const from = getFromAddress(params.tenant);
  const ext = (params.receiptFileName.split(".").pop() || "png").toLowerCase();
  const contentType = ext === "pdf" ? "application/pdf" : `image/${ext === "jpg" ? "jpeg" : ext}`;

  let adminNotified = false;
  let clientNotified = false;

  try {
    await resend.emails.send({
      from,
      to: [params.tenant.emailNotificaciones],
      replyTo: params.appointment.cliente?.email,
      subject: `Nueva reserva — ${params.appointment.servicioNombre} — ${params.appointment.cliente?.nombre ?? ""}`,
      html: buildAdminNotificationHtml(params.tenant, params.appointment, appUrl),
      attachments: [
        {
          filename: params.receiptFileName,
          content: params.receiptBase64,
          contentType,
        },
      ],
    });
    adminNotified = true;
  } catch (err) {
    console.error("[Email] Error notificando al negocio:", err);
  }

  if (params.appointment.cliente?.email) {
    try {
      await resend.emails.send({
        from,
        to: [params.appointment.cliente.email],
        replyTo: params.tenant.emailNotificaciones,
        subject: `Recibimos tu solicitud de cita (${params.appointment.codigoSeguimiento}) — ${params.tenant.nombre}`,
        html: buildClientReceiptHtml(
          params.tenant,
          params.appointment,
          "received",
          params.paymentMethods
        ),
      });
      clientNotified = true;
    } catch (err) {
      console.error("[Email] Error enviando acuse a clienta:", err);
    }
  }

  return { adminNotified, clientNotified, mode: "resend" };
}

export async function sendBookingReviewedNotification(params: {
  tenant: TenantConfig;
  appointment: AppointmentDTO;
  decision: "approved" | "rejected";
}): Promise<boolean> {
  const resend = getResendClient();
  if (!resend || !params.appointment.cliente?.email) return false;

  try {
    const subject =
      params.decision === "approved"
        ? `Cita confirmada (${params.appointment.codigoSeguimiento}) — ${params.tenant.nombre}`
        : `Actualización sobre tu reserva (${params.appointment.codigoSeguimiento}) — ${params.tenant.nombre}`;

    await resend.emails.send({
      from: getFromAddress(params.tenant),
      to: [params.appointment.cliente.email],
      replyTo: params.tenant.emailNotificaciones,
      subject,
      html: buildClientReceiptHtml(params.tenant, params.appointment, params.decision, []),
    });
    return true;
  } catch (err) {
    console.error("[Email] Error enviando notificación de revisión:", err);
    return false;
  }
}
