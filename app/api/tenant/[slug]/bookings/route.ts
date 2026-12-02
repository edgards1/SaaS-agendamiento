import { createBookingSchema } from "@/lib/validations/booking.validation";
import { createTenantBooking, DomainError } from "@/lib/services/booking.service";
import { corsJson, handleCorsPreflight } from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleCorsPreflight(request);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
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
        { status: 400 }
      );
    }

    const result = await createTenantBooking({
      slug,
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
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return corsJson(request, { error: error.message }, { status: error.statusCode });
    }
    console.error("[POST /api/tenant/[slug]/bookings]", error);
    return corsJson(request, { error: "Error interno procesando la reserva" }, { status: 500 });
  }
}
