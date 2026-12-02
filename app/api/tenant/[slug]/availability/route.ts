import { computeTenantAvailability, DomainError } from "@/lib/services/booking.service";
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
        { status: 400 }
      );
    }

    if (!serviceId) {
      return corsJson(request, { error: "Parámetro 'serviceId' requerido" }, { status: 400 });
    }

    const result = await computeTenantAvailability({
      slug,
      date,
      serviceId,
      addonIds,
    });

    return corsJson(request, result);
  } catch (error) {
    if (error instanceof DomainError) {
      return corsJson(request, { error: error.message }, { status: error.statusCode });
    }
    console.error("[GET /api/tenant/[slug]/availability]", error);
    return corsJson(request, { error: "Error al consultar disponibilidad" }, { status: 500 });
  }
}
