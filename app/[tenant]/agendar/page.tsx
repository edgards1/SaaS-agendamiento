import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTenantPublicBootstrap } from "@/lib/database/store";
import { BookingWizard } from "@/components/booking/BookingWizard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant } = await params;
  const bootstrap = await getTenantPublicBootstrap(tenant);
  if (!bootstrap) {
    return { title: "Negocio no encontrado" };
  }
  return {
    title: `Agendar Cita — ${bootstrap.tenant.nombre}`,
    description: `Reserva tu cita en línea con ${bootstrap.tenant.nombre} (${bootstrap.tenant.ubicacionEstudio}).`,
  };
}

export default async function TenantBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const { tenant } = await params;
  const sp = await searchParams;
  const bootstrap = await getTenantPublicBootstrap(tenant);

  if (!bootstrap) {
    notFound();
  }

  return <BookingWizard bootstrap={bootstrap} preselectedServiceId={sp.service} />;
}
