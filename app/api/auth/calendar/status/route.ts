import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getTenantGoogleCredentials } from "@/lib/database/store";
import {
  getGoogleRedirectUri,
  isGoogleOAuthConfigured,
  testGoogleCalendarConnection,
} from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const live = searchParams.get("live") === "1";

  const [creds, liveCheck] = await Promise.all([
    getTenantGoogleCredentials(user.negocioId),
    live ? testGoogleCalendarConnection(user.negocioId) : Promise.resolve(null),
  ]);

  return NextResponse.json({
    configured: isGoogleOAuthConfigured(),
    connected: Boolean(creds?.googleRefreshToken),
    email: creds?.googleCalendarEmail ?? null,
    redirectUri: getGoogleRedirectUri(),
    liveCheck,
  });
}
