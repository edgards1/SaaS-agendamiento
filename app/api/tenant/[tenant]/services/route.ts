import { findTenantBySlug, getCategoriesWithServices } from "@/lib/database/store";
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
    const tenant = await findTenantBySlug(tenantParam);
    if (!tenant) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }
    const allowedOrigins = getTenantAllowedOrigins(tenant);
    const categories = await getCategoriesWithServices(tenant.id, false);
    const addons = categories.flatMap((c) => c.servicios).filter((s) => s.esComplemento);
    return corsJson(
      request,
      { slug: tenant.slug, tenant: tenant.slugAgendamiento, categories, addons },
      undefined,
      allowedOrigins
    );
  } catch (error) {
    console.error("[GET /api/tenant/[tenant]/services]", error);
    return corsJson(request, { error: "Error al cargar servicios" }, { status: 500 });
  }
}
