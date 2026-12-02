import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { findTenantById, listAppointmentsByTenant } from "@/lib/database/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [tenant, appointments] = await Promise.all([
    findTenantById(user.negocioId),
    listAppointmentsByTenant(user.negocioId),
  ]);

  if (!tenant) {
    return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
  }

  const pendingReview = appointments.filter((a) => a.estado === "pendiente_de_revision");
  const confirmed = appointments.filter((a) => a.estado === "confirmada");
  const totalCollected = appointments
    .filter((a) => a.estado === "confirmada" || a.estado === "completada")
    .reduce((sum, a) => sum + a.montoPagado, 0);

  return NextResponse.json({
    tenant,
    stats: {
      pendingReviewCount: pendingReview.length,
      confirmedCount: confirmed.length,
      totalAppointments: appointments.length,
      totalCollected: Number(totalCollected.toFixed(2)),
    },
    recentAppointments: appointments.slice(-15).reverse(),
  });
}
