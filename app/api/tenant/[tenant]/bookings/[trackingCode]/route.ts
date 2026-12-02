import { findAppointmentByTrackingCode, findTenantBySlug } from "@/lib/database/store";
import {
  corsJson,
  getTenantAllowedOrigins,
  handleCorsPreflight,
} from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(
  request: Request,
  { params }: { params: Promise<{ tenant: string; trackingCode: string }> }
) {
  try {
    const { tenant: tenantParam } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    return handleCorsPreflight(request, getTenantAllowedOrigins(tenant));
  } catch {
    return handleCorsPreflight(request);
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tenant: string; trackingCode: string }> }
) {
  let allowedOrigins: string[] | undefined;
  try {
    const { tenant: tenantParam, trackingCode } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    if (!tenant) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }

    allowedOrigins = getTenantAllowedOrigins(tenant);

    const appointment = await findAppointmentByTrackingCode(tenant.id, trackingCode);
    if (!appointment) {
      return corsJson(
        request,
        { error: "Código de seguimiento no encontrado" },
        { status: 404 },
        allowedOrigins
      );
    }

    return corsJson(
      request,
      {
        codigoSeguimiento: appointment.codigoSeguimiento,
        estado: appointment.estado,
        servicioNombre: appointment.servicioNombre,
        fecha: appointment.fecha,
        horaInicio: appointment.horaInicio,
        horaFin: appointment.horaFin,
        tipoUbicacion: appointment.tipoUbicacion,
        servicioPrecio: appointment.servicioPrecio,
        montoPagado: appointment.montoPagado,
        saldoPendiente: Math.max(0, appointment.servicioPrecio - appointment.montoPagado),
        negocio: {
          nombre: tenant.nombre,
          telefonoWhatsapp: tenant.telefonoWhatsapp,
          ubicacionEstudio: tenant.ubicacionEstudio,
        },
      },
      undefined,
      allowedOrigins
    );
  } catch (error) {
    console.error("[GET /api/tenant/[tenant]/bookings/[trackingCode]]", error);
    return corsJson(
      request,
      { error: "Error al consultar reserva" },
      { status: 500 },
      allowedOrigins
    );
  }
}
