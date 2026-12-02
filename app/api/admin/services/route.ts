import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  createCategory,
  createService,
  deleteCategory,
  deleteService,
  getCategoriesWithServices,
  updateCategory,
  updateService,
} from "@/lib/database/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const categories = await getCategoriesWithServices(user.negocioId, true);
  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const { type, data } = body as {
    type: "category" | "service";
    data: Record<string, unknown>;
  };

  if (type === "category") {
    const nombre = String(data.nombre ?? "").trim();
    if (!nombre) return NextResponse.json({ error: "Nombre requerido" }, { status: 400 });
    const slug =
      String(data.slug ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-") ||
      nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const created = await createCategory(user.negocioId, {
      nombre,
      slug,
      orden: Number(data.orden ?? 0),
    });
    return NextResponse.json(created, { status: 201 });
  }

  if (type === "service") {
    const nombre = String(data.nombre ?? "").trim();
    const categoriaId = String(data.categoriaId ?? "").trim();
    if (!nombre || !categoriaId) {
      return NextResponse.json({ error: "Nombre y categoría requeridos" }, { status: 400 });
    }
    const created = await createService(user.negocioId, {
      categoriaId,
      nombre,
      descripcion: data.descripcion ? String(data.descripcion) : null,
      precioTotal: Number(data.precioTotal ?? 0),
      duracionMinutos: Math.max(15, Number(data.duracionMinutos ?? 60)),
      porcentajeAnticipo: Number(data.porcentajeAnticipo ?? 50),
      disponibleDomicilio: data.disponibleDomicilio !== false,
      disponibleEstudio: data.disponibleEstudio !== false,
      incluye: Array.isArray(data.incluye) ? data.incluye.map(String) : [],
      activo: data.activo !== false,
      orden: Number(data.orden ?? 0),
      redirigeWhatsapp: Boolean(data.redirigeWhatsapp),
      esComplemento: Boolean(data.esComplemento),
    });
    return NextResponse.json(created, { status: 201 });
  }

  return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
}

export async function PUT(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const { type, id, data } = body as {
    type: "category" | "service";
    id: string;
    data: Record<string, unknown>;
  };

  if (!id) return NextResponse.json({ error: "ID requerido" }, { status: 400 });

  if (type === "category") {
    const updated = await updateCategory(user.negocioId, id, {
      nombre: data.nombre !== undefined ? String(data.nombre) : undefined,
      orden: data.orden !== undefined ? Number(data.orden) : undefined,
      activo: data.activo !== undefined ? Boolean(data.activo) : undefined,
    });
    if (!updated) return NextResponse.json({ error: "Categoría no encontrada" }, { status: 404 });
    return NextResponse.json(updated);
  }

  if (type === "service") {
    const updated = await updateService(user.negocioId, id, {
      nombre: data.nombre !== undefined ? String(data.nombre) : undefined,
      descripcion: data.descripcion !== undefined ? String(data.descripcion) : undefined,
      precioTotal: data.precioTotal !== undefined ? Number(data.precioTotal) : undefined,
      duracionMinutos: data.duracionMinutos !== undefined ? Number(data.duracionMinutos) : undefined,
      disponibleDomicilio:
        data.disponibleDomicilio !== undefined ? Boolean(data.disponibleDomicilio) : undefined,
      activo: data.activo !== undefined ? Boolean(data.activo) : undefined,
      esComplemento: data.esComplemento !== undefined ? Boolean(data.esComplemento) : undefined,
      incluye: Array.isArray(data.incluye) ? data.incluye.map(String) : undefined,
    });
    if (!updated) return NextResponse.json({ error: "Servicio no encontrado" }, { status: 404 });
    return NextResponse.json(updated);
  }

  return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");
  if (!type || !id) {
    return NextResponse.json({ error: "Parámetros type e id requeridos" }, { status: 400 });
  }

  const ok =
    type === "category"
      ? await deleteCategory(user.negocioId, id)
      : type === "service"
        ? await deleteService(user.negocioId, id)
        : false;

  if (!ok) return NextResponse.json({ error: "Recurso no encontrado" }, { status: 404 });
  return NextResponse.json({ success: true });
}
