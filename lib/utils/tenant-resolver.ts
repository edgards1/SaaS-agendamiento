import { findTenantBySlug, listTenants } from "@/lib/database/store";
import type { TenantConfig } from "@/lib/types/domain";
import type { TenantCorsSource } from "./cors";

export interface TenantEndpoints {
  config: string;
  services: string;
  availability: string;
  bookings: string;
  trackingBase: string;
  portalUrl: string;
}

export interface ResolvedTenantResponse {
  tenant: TenantConfig;
  endpoints: TenantEndpoints;
}

interface ComparableHost {
  exactOrigin: string | null;
  hostWithoutWww: string | null;
}

function parseComparableHost(raw: string): ComparableHost {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) {
    return { exactOrigin: null, hostWithoutWww: null };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const hostname = url.hostname.toLowerCase();
      const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
      return {
        exactOrigin: url.origin.toLowerCase(),
        hostWithoutWww: isLocal ? null : hostname.replace(/^www\./, ""),
      };
    } catch {
      return { exactOrigin: null, hostWithoutWww: null };
    }
  }

  const hostWithPort = trimmed.replace(/^\/+/, "").split("/")[0]?.toLowerCase() ?? "";
  if (!hostWithPort || /\s/.test(hostWithPort)) {
    return { exactOrigin: null, hostWithoutWww: null };
  }

  const hostname = hostWithPort.replace(/:\d+$/, "");
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  return {
    exactOrigin: isLocal ? `http://${hostWithPort}` : null,
    hostWithoutWww: isLocal ? null : hostname.replace(/^www\./, ""),
  };
}

function getTenantDomainCandidates(tenant: TenantConfig): string[] {
  const extended = tenant as TenantConfig & TenantCorsSource;
  const candidates: string[] = [];

  if (typeof extended.dominioPersonalizado === "string" && extended.dominioPersonalizado.trim()) {
    candidates.push(extended.dominioPersonalizado);
  }
  if (typeof extended.sitioWebUrl === "string" && extended.sitioWebUrl.trim()) {
    candidates.push(extended.sitioWebUrl);
  }
  if (Array.isArray(extended.origenesPermitidos)) {
    for (const item of extended.origenesPermitidos) {
      if (typeof item === "string" && item.trim()) {
        candidates.push(item);
      }
    }
  } else if (
    typeof extended.origenesPermitidos === "string" &&
    extended.origenesPermitidos.trim()
  ) {
    for (const item of extended.origenesPermitidos.split(",")) {
      if (item.trim()) {
        candidates.push(item);
      }
    }
  }

  return candidates;
}

export function tenantMatchesDomainOrOrigin(
  tenant: TenantConfig,
  domainOrOrigin: string
): boolean {
  const target = parseComparableHost(domainOrOrigin);
  if (!target.exactOrigin && !target.hostWithoutWww) return false;

  const candidates = getTenantDomainCandidates(tenant);
  for (const rawCandidate of candidates) {
    const candidate = parseComparableHost(rawCandidate);
    if (
      target.exactOrigin &&
      candidate.exactOrigin &&
      target.exactOrigin === candidate.exactOrigin
    ) {
      return true;
    }
    if (
      target.hostWithoutWww &&
      candidate.hostWithoutWww &&
      target.hostWithoutWww === candidate.hostWithoutWww
    ) {
      return true;
    }
  }

  return false;
}

export async function findTenantByDomainOrOrigin(
  domainOrOrigin: string
): Promise<TenantConfig | null> {
  const trimmed = domainOrOrigin.trim();
  if (!trimmed) return null;

  const tenants = await listTenants();
  return tenants.find((tenant) => tenantMatchesDomainOrOrigin(tenant, trimmed)) ?? null;
}

export async function resolveTenantFromRequest(
  request: Request
): Promise<TenantConfig | null> {
  const { searchParams } = new URL(request.url);
  const tenantParam = searchParams.get("tenant")?.trim();
  const domainParam = searchParams.get("domain")?.trim();
  const headerTenant =
    request.headers.get("x-tenant")?.trim() ||
    request.headers.get("x-tenant-slug")?.trim();
  const originHeader = request.headers.get("origin")?.trim();

  const slugCandidate = tenantParam || headerTenant;
  if (slugCandidate) {
    const bySlug = await findTenantBySlug(slugCandidate);
    if (bySlug) return bySlug;
    if (slugCandidate.includes(".")) {
      return findTenantByDomainOrOrigin(slugCandidate);
    }
    return null;
  }

  if (domainParam) {
    return findTenantByDomainOrOrigin(domainParam);
  }

  if (originHeader) {
    return findTenantByDomainOrOrigin(originHeader);
  }

  return null;
}

export function buildTenantEndpoints(
  tenant: Pick<TenantConfig, "slug" | "slugAgendamiento">
): TenantEndpoints {
  const tenantSlug = tenant.slugAgendamiento || tenant.slug;
  return {
    config: `/api/tenant/${tenantSlug}/config`,
    services: `/api/tenant/${tenantSlug}/services`,
    availability: `/api/tenant/${tenantSlug}/availability`,
    bookings: `/api/tenant/${tenantSlug}/bookings`,
    trackingBase: `/api/tenant/${tenantSlug}/bookings`,
    portalUrl: `/${tenantSlug}/agendar`,
  };
}
