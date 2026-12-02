import { findTenantBySlug, getCategoriesWithServices } from "@/lib/database/store";
import { corsJson, handleCorsPreflight } from "@/lib/utils/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleCorsPreflight(request);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const tenant = await findTenantBySlug(slug);
    if (!tenant) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }
    const categories = await getCategoriesWithServices(tenant.id, false);
    const addons = categories.flatMap((c) => c.servicios).filter((s) => s.esComplemento);
    return corsJson(request, { slug: tenant.slug, categories, addons });
  } catch (error) {
    console.error("[GET /api/tenant/[slug]/services]", error);
    return corsJson(request, { error: "Error al cargar servicios" }, { status: 500 });
  }
}
