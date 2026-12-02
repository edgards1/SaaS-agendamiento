import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { listAppointmentsByTenant } from "@/lib/database/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const citas = await listAppointmentsByTenant(user.negocioId, "pendiente_de_revision");
  return NextResponse.json({ citas });
}
