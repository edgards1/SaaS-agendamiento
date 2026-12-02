import { NextResponse } from "next/server";
import { getDbMode } from "@/lib/database/connection";
import { listTenants } from "@/lib/database/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const tenants = await listTenants();
  return NextResponse.json({
    ok: true,
    service: "agendamiento-saas",
    dbMode: getDbMode(),
    tenants: tenants.map((t) => ({ slug: t.slug, nombre: t.nombre, tema: t.tema })),
  });
}
