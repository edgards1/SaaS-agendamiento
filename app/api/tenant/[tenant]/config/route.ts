import { findTenantBySlug, getTenantPublicBootstrap } from "@/lib/database/store";
import {
  corsJson,
  getTenantAllowedOrigins,
  handleCorsPreflight,
} from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(
  request: Request,
  { params }: { params: Promise<{ tenant: string }> }
) {
  try {
    const { tenant: tenantParam } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    return handleCorsPreflight(request, getTenantAllowedOrigins(tenant));
  } catch {
    return handleCorsPreflight(request);
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tenant: string }> }
) {
  try {
    const { tenant: tenantParam } = await params;
    const bootstrap = await getTenantPublicBootstrap(tenantParam);
    if (!bootstrap) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }
    return corsJson(
      request,
      bootstrap,
      undefined,
      getTenantAllowedOrigins(bootstrap.tenant)
    );
  } catch (error) {
    console.error("[GET /api/tenant/[tenant]/config]", error);
    return corsJson(
      request,
      { error: "Error cargando configuración del negocio" },
      { status: 500 }
    );
  }
}
