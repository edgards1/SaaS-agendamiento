import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getCalendarAuthUrl, isGoogleOAuthConfigured } from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.json(
      { error: "Faltan variables AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET en el servidor." },
      { status: 503 }
    );
  }
  const url = getCalendarAuthUrl(user.negocioId);
  return NextResponse.redirect(url);
}
