import { findAppointmentByTrackingCode, findTenantBySlug } from "@/lib/database/store";
import { corsJson, handleCorsPreflight } from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleCorsPreflight(request);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; trackingCode: string }> }
) {
  try {
    const { slug, trackingCode } = await params;
    const tenant = await findTenantBySlug(slug);
    if (!tenant) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }

    const appointment = await findAppointmentByTrackingCode(tenant.id, trackingCode);
    if (!appointment) {
      return corsJson(request, { error: "Código de seguimiento no encontrado" }, { status: 404 });
    }

    return corsJson(request, {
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
    });
  } catch (error) {
    console.error("[GET /api/tenant/[slug]/bookings/[trackingCode]]", error);
    return corsJson(request, { error: "Error al consultar reserva" }, { status: 500 });
  }
}
