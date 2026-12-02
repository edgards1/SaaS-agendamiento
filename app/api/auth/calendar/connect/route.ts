import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  getCalendarAuthUrl,
  isGoogleOAuthConfigured,
  sanitizeAdminReturnTo,
} from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

function buildAdminRedirect(
  requestUrl: string,
  returnTo: string,
  params?: Record<string, string>
): URL {
  const url = new URL(returnTo, requestUrl);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return url;
}

export async function GET(request: Request) {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.redirect(new URL("/admin/login", request.url), { status: 302 });
  }

  const { searchParams } = new URL(request.url);
  const returnTo = sanitizeAdminReturnTo(searchParams.get("returnTo"), "/admin/calendar");

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      buildAdminRedirect(request.url, returnTo, { calendar_error: "not_configured" }),
      { status: 302 }
    );
  }

  const url = getCalendarAuthUrl(user.negocioId, returnTo);
  return NextResponse.redirect(url, { status: 302 });
}
