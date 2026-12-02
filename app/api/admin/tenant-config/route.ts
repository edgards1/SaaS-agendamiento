import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  findTenantById,
  getPaymentMethods,
  replacePaymentMethods,
  updateTenantConfig,
} from "@/lib/database/store";
import type { PaymentMethodDTO, ThemePreset } from "@/lib/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [tenant, paymentMethods] = await Promise.all([
    findTenantById(user.negocioId),
    getPaymentMethods(user.negocioId),
  ]);

  if (!tenant) {
    return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ tenant, paymentMethods });
}

export async function PUT(request: Request) {
  const user = await requireAdminSession();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();

  let origenesPermitidos: string[] | undefined;
  if (Array.isArray(body.origenesPermitidos)) {
    origenesPermitidos = body.origenesPermitidos
      .map((item: unknown) => (typeof item === "string" ? item.trim().replace(/\/+$/, "") : ""))
      .filter(Boolean);
  } else if (typeof body.origenesPermitidos === "string") {
    origenesPermitidos = body.origenesPermitidos
      .split(",")
      .map((item: string) => item.trim().replace(/\/+$/, ""))
      .filter(Boolean);
  } else if (body.origenesPermitidos === null) {
    origenesPermitidos = [];
  }

  const rawPatch = {
    nombre: typeof body.nombre === "string" ? body.nombre.trim() : undefined,
    slugAgendamiento:
      typeof body.slugAgendamiento === "string"
        ? body.slugAgendamiento.trim().toLowerCase()
        : undefined,
    dominioPersonalizado:
      body.dominioPersonalizado === null
        ? null
        : typeof body.dominioPersonalizado === "string"
          ? body.dominioPersonalizado.trim().toLowerCase() || null
          : undefined,
    sitioWebUrl:
      body.sitioWebUrl === null
        ? null
        : typeof body.sitioWebUrl === "string"
          ? body.sitioWebUrl.trim().replace(/\/+$/, "") || null
          : undefined,
    origenesPermitidos,
    emailNotificaciones:
      typeof body.emailNotificaciones === "string"
        ? body.emailNotificaciones.trim()
        : undefined,
    telefonoWhatsapp:
      typeof body.telefonoWhatsapp === "string"
        ? body.telefonoWhatsapp.replace(/\D/g, "")
        : undefined,
    ubicacionEstudio:
      typeof body.ubicacionEstudio === "string" ? body.ubicacionEstudio.trim() : undefined,
    politicaCancelacion:
      typeof body.politicaCancelacion === "string"
        ? body.politicaCancelacion.trim()
        : undefined,
    tiempoBuffer:
      body.tiempoBuffer !== undefined ? Math.max(0, Number(body.tiempoBuffer)) : undefined,
    tema:
      body.tema === "dark-luxury" || body.tema === "editorial-light"
        ? (body.tema as ThemePreset)
        : undefined,
    colorPrimario:
      typeof body.colorPrimario === "string" ? body.colorPrimario.trim() : undefined,
    colorSecundario:
      typeof body.colorSecundario === "string" ? body.colorSecundario.trim() : undefined,
    logoUrl:
      body.logoUrl === null
        ? null
        : typeof body.logoUrl === "string"
          ? body.logoUrl.trim() || null
          : undefined,
  };

  const patch = Object.fromEntries(
    Object.entries(rawPatch).filter(([, value]) => value !== undefined)
  ) as Parameters<typeof updateTenantConfig>[1];

  const updatedTenant = await updateTenantConfig(user.negocioId, patch);

  let paymentMethods: PaymentMethodDTO[] | undefined;
  if (Array.isArray(body.paymentMethods)) {
    paymentMethods = await replacePaymentMethods(
      user.negocioId,
      body.paymentMethods.map((pm: Record<string, unknown>) => ({
        tipo: "transferencia",
        banco: pm.banco ? String(pm.banco) : null,
        tipoCuenta: pm.tipoCuenta ? String(pm.tipoCuenta) : null,
        numeroCuenta: pm.numeroCuenta ? String(pm.numeroCuenta) : null,
        titular: pm.titular ? String(pm.titular) : null,
        emailCuenta: pm.emailCuenta ? String(pm.emailCuenta) : null,
        documentoId: pm.documentoId ? String(pm.documentoId) : null,
        activo: pm.activo !== false,
      }))
    );
  }

  return NextResponse.json({
    success: true,
    tenant: updatedTenant,
    paymentMethods,
  });
}
