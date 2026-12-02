import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { DomainError, reviewTenantBooking } from "@/lib/services/booking.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await request.json();
    const { citaId, action } = body as { citaId?: string; action?: "approve" | "reject" };

    if (!citaId || (action !== "approve" && action !== "reject")) {
      return NextResponse.json({ error: "Parámetros citaId y action requeridos" }, { status: 400 });
    }

    const result = await reviewTenantBooking({
      negocioId: user.negocioId,
      citaId,
      action,
    });

    return NextResponse.json({
      success: true,
      action: action === "approve" ? "approved" : "rejected",
      estado: result.appointment.estado,
      emailSent: result.emailSent,
      calendarSynced: result.calendarSynced,
      whatsappLink: result.clientWhatsappUrl,
      message:
        action === "approve"
          ? "Cita aprobada y confirmada"
          : "Cita rechazada y horario liberado",
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("[POST /api/admin/review-booking]", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
