import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  handleCalendarCallback,
  verifyOAuthState,
} from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

function buildAdminRedirect(
  requestUrl: string,
  returnTo: string,
  params: Record<string, string>
): URL {
  const url = new URL(returnTo, requestUrl);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url;
}

export async function GET(request: Request) {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.redirect(new URL("/admin/login", request.url), { status: 302 });
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  const verified = state ? verifyOAuthState(state) : null;
  const safeReturnTo =
    verified && verified.negocioId === user.negocioId
      ? verified.returnTo
      : "/admin/calendar";

  if (oauthError) {
    const errorCode =
      oauthError === "access_denied" ? "access_denied" : "oauth_failed";
    return NextResponse.redirect(
      buildAdminRedirect(request.url, safeReturnTo, { calendar_error: errorCode }),
      { status: 302 }
    );
  }

  if (!verified || verified.negocioId !== user.negocioId) {
    return NextResponse.redirect(
      buildAdminRedirect(request.url, "/admin/calendar", {
        calendar_error: "invalid_state",
      }),
      { status: 302 }
    );
  }

  if (!code) {
    return NextResponse.redirect(
      buildAdminRedirect(request.url, verified.returnTo, {
        calendar_error: "missing_code",
      }),
      { status: 302 }
    );
  }

  try {
    await handleCalendarCallback(code, user.negocioId);
    return NextResponse.redirect(
      buildAdminRedirect(request.url, verified.returnTo, {
        calendar_connected: "1",
      }),
      { status: 302 }
    );
  } catch (error) {
    console.error("[Calendar callback]", error);
    return NextResponse.redirect(
      buildAdminRedirect(request.url, verified.returnTo, {
        calendar_error: "oauth_failed",
      }),
      { status: 302 }
    );
  }
}
