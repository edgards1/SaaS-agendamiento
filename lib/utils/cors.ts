import { NextResponse } from "next/server";

export interface TenantCorsSource {
  dominioPersonalizado?: string | null;
  sitioWebUrl?: string | null;
  origenesPermitidos?: string[] | string | null;
}

export function normalizeOriginEntry(entry: string): string[] {
  const trimmed = entry.trim().replace(/\/+$/, "");
  if (!trimmed) return [];

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return [new URL(trimmed).origin.toLowerCase()];
    } catch {
      return [];
    }
  }

  const host = trimmed.replace(/^\/+/, "").split("/")[0]?.toLowerCase();
  if (!host || /\s/.test(host)) return [];

  const isLocalHost =
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host === "127.0.0.1" ||
    host.startsWith("127.0.0.1:");

  const results = new Set<string>();
  if (!isLocalHost) {
    results.add(`https://${host}`);
    if (!host.startsWith("www.")) {
      results.add(`https://www.${host}`);
    }
  }
  if (process.env.NODE_ENV !== "production" || isLocalHost) {
    results.add(`http://${host}`);
  }

  return Array.from(results);
}

export function getTenantAllowedOrigins(
  tenant: TenantCorsSource | null | undefined
): string[] {
  if (!tenant) return [];

  const rawEntries: string[] = [];
  if (typeof tenant.dominioPersonalizado === "string" && tenant.dominioPersonalizado.trim()) {
    rawEntries.push(tenant.dominioPersonalizado);
  }

  const extended = tenant as TenantCorsSource;
  if (typeof extended.sitioWebUrl === "string" && extended.sitioWebUrl.trim()) {
    rawEntries.push(extended.sitioWebUrl);
  }

  if (Array.isArray(extended.origenesPermitidos)) {
    for (const origin of extended.origenesPermitidos) {
      if (typeof origin === "string" && origin.trim()) {
        rawEntries.push(origin);
      }
    }
  } else if (
    typeof extended.origenesPermitidos === "string" &&
    extended.origenesPermitidos.trim()
  ) {
    for (const origin of extended.origenesPermitidos.split(",")) {
      if (origin.trim()) {
        rawEntries.push(origin);
      }
    }
  }

  return Array.from(new Set(rawEntries.flatMap(normalizeOriginEntry)));
}

function getAllowedOrigin(request: Request, tenantAllowedOrigins?: string[]): string {
  const origin = request.headers.get("origin")?.trim() ?? "";
  const originLower = origin.toLowerCase();
  const raw = process.env.ALLOWED_ORIGINS?.trim();

  if (!raw || raw === "*") {
    return origin || "*";
  }

  const envAllowed = raw.split(",").flatMap(normalizeOriginEntry);
  const tenantAllowed = (tenantAllowedOrigins ?? []).flatMap(normalizeOriginEntry);
  const allowed = Array.from(new Set([...envAllowed, ...tenantAllowed]));

  if (origin && allowed.includes(originLower)) {
    return origin;
  }

  // En desarrollo local permitir localhost en cualquier puerto
  if (
    process.env.NODE_ENV !== "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return origin;
  }

  return allowed[0] ?? "*";
}

export function getCorsHeaders(
  request: Request,
  tenantAllowedOrigins?: string[]
): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": getAllowedOrigin(request, tenantAllowedOrigins),
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Tenant, X-Tenant-Slug",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function corsJson(
  request: Request,
  body: unknown,
  init?: ResponseInit,
  tenantAllowedOrigins?: string[]
): NextResponse {
  const headers = new Headers(init?.headers);
  const cors = getCorsHeaders(request, tenantAllowedOrigins);
  for (const [k, v] of Object.entries(cors)) {
    headers.set(k, v);
  }
  return NextResponse.json(body, { ...init, headers });
}

export function handleCorsPreflight(
  request: Request,
  tenantAllowedOrigins?: string[]
): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request, tenantAllowedOrigins),
  });
}
