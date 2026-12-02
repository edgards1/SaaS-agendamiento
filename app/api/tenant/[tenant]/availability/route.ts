import { findTenantBySlug } from "@/lib/database/store";
import { computeTenantAvailability, DomainError } from "@/lib/services/booking.service";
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
  let allowedOrigins: string[] | undefined;
  try {
    const { tenant: tenantParam } = await params;
    const tenant = await findTenantBySlug(tenantParam);
    allowedOrigins = getTenantAllowedOrigins(tenant);

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const serviceId = searchParams.get("serviceId");
    const addonsParam = searchParams.get("addons") || "";
    const addonIds = addonsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return corsJson(
        request,
        { error: "Parámetro 'date' requerido en formato YYYY-MM-DD" },
        { status: 400 },
        allowedOrigins
      );
    }

    if (!serviceId) {
      return corsJson(
        request,
        { error: "Parámetro 'serviceId' requerido" },
        { status: 400 },
        allowedOrigins
      );
    }

    const result = await computeTenantAvailability({
      slug: tenantParam,
      date,
      serviceId,
      addonIds,
    });

    return corsJson(request, result, undefined, allowedOrigins);
  } catch (error) {
    if (error instanceof DomainError) {
      return corsJson(
        request,
        { error: error.message },
        { status: error.statusCode },
        allowedOrigins
      );
    }
    console.error("[GET /api/tenant/[tenant]/availability]", error);
    return corsJson(
      request,
      { error: "Error al consultar disponibilidad" },
      { status: 500 },
      allowedOrigins
    );
  }
}
