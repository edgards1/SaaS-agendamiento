import {
  corsJson,
  getTenantAllowedOrigins,
  handleCorsPreflight,
} from "@/lib/utils/cors";
import {
  buildTenantEndpoints,
  resolveTenantFromRequest,
} from "@/lib/utils/tenant-resolver";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  try {
    const tenant = await resolveTenantFromRequest(request);
    return handleCorsPreflight(request, getTenantAllowedOrigins(tenant));
  } catch {
    return handleCorsPreflight(request);
  }
}

export async function GET(request: Request) {
  try {
    const tenant = await resolveTenantFromRequest(request);
    if (!tenant) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }

    const endpoints = buildTenantEndpoints(tenant);
    return corsJson(
      request,
      { tenant, endpoints },
      { status: 200 },
      getTenantAllowedOrigins(tenant)
    );
  } catch (error) {
    console.error("[GET /api/tenant/resolve]", error);
    return corsJson(
      request,
      { error: "Error al resolver configuración del tenant" },
      { status: 500 }
    );
  }
}
