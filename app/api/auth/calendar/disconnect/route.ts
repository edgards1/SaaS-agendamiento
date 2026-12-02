import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { disconnectGoogleCalendar } from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  await disconnectGoogleCalendar(user.negocioId);
  return NextResponse.json({ ok: true, connected: false });
}
