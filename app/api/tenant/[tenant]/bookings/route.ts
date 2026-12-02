import { findTenantBySlug } from "@/lib/database/store";
import { createBookingSchema } from "@/lib/validations/booking.validation";
import { createTenantBooking, DomainError } from "@/lib/services/booking.service";
import {
  corsJson,
  getTenantAllowedOrigins,
  handleCorsPreflight,
} from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(
  request: Request,
  { params }: { params: Promise<{ tenant: string }> }
) {
  try {
    const { tenant: tenantParam } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    return handleCorsPreflight(request, getTenantAllowedOrigins(tenant));
  } catch {
    return handleCorsPreflight(request);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ tenant: string }> }
) {
  let allowedOrigins: string[] | undefined;
  try {
    const { tenant: tenantParam } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    allowedOrigins = getTenantAllowedOrigins(tenant);

    const rawBody = await request.json();
    const parsed = createBookingSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return corsJson(
        request,
        {
          error: firstIssue?.message || "Datos de reserva inválidos",
          issues: parsed.error.issues,
        },
        { status: 400 },
        allowedOrigins
      );
    }

    const result = await createTenantBooking({
      slug: tenantParam,
      input: parsed.data,
    });

    return corsJson(
      request,
      {
        success: true,
        appointmentId: result.appointment.id,
        trackingCode: result.appointment.codigoSeguimiento,
        estado: result.appointment.estado,
        horaInicio: result.appointment.horaInicio,
        horaFin: result.appointment.horaFin,
        servicioPrecio: result.appointment.servicioPrecio,
        montoPagado: result.appointment.montoPagado,
        icsContent: result.icsContent,
        whatsappUrl: result.whatsappUrl,
        notifications: result.notifications,
      },
      { status: 201 },
      allowedOrigins
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return corsJson(
        request,
        { error: error.message },
        { status: error.statusCode },
        allowedOrigins
      );
    }
    console.error("[POST /api/tenant/[tenant]/bookings]", error);
    return corsJson(
      request,
      { error: "Error interno procesando la reserva" },
      { status: 500 },
      allowedOrigins
    );
  }
}
