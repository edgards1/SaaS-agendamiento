import { NextResponse } from "next/server";

function getAllowedOrigin(request: Request): string {
  const origin = request.headers.get("origin") ?? "";
  const raw = process.env.ALLOWED_ORIGINS?.trim();

  if (!raw || raw === "*") {
    return origin || "*";
  }

  const allowed = raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  if (origin && allowed.includes(origin)) {
    return origin;
  }

  // En desarrollo local permitir localhost en cualquier puerto
  if (
    process.env.NODE_ENV !== "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return origin;
  }

  return allowed[0] ?? "*";
}

export function getCorsHeaders(request: Request): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": getAllowedOrigin(request),
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Tenant-Slug",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function corsJson(
  request: Request,
  body: unknown,
  init?: ResponseInit
): NextResponse {
  const headers = new Headers(init?.headers);
  const cors = getCorsHeaders(request);
  for (const [k, v] of Object.entries(cors)) {
    headers.set(k, v);
  }
  return NextResponse.json(body, { ...init, headers });
}

export function handleCorsPreflight(request: Request): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}
