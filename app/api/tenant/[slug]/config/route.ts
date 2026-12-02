import { getTenantPublicBootstrap } from "@/lib/database/store";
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
    const bootstrap = await getTenantPublicBootstrap(slug);
    if (!bootstrap) {
      return corsJson(request, { error: "Negocio no encontrado" }, { status: 404 });
    }
    return corsJson(request, bootstrap);
  } catch (error) {
    console.error("[GET /api/tenant/[slug]/config]", error);
    return corsJson(request, { error: "Error cargando configuración del negocio" }, { status: 500 });
  }
}
