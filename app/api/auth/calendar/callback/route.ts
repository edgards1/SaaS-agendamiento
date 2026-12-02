import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { handleCalendarCallback } from "@/lib/services/google.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireAdminSession();
  if (!user) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || state !== user.negocioId) {
    return NextResponse.redirect(new URL("/admin/calendar?error=invalid_state", request.url));
  }

  try {
    await handleCalendarCallback(code, user.negocioId);
    return NextResponse.redirect(new URL("/admin/calendar?connected=1", request.url));
  } catch (error) {
    console.error("[Calendar callback]", error);
    return NextResponse.redirect(new URL("/admin/calendar?error=oauth_failed", request.url));
  }
}
