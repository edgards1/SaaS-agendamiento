import Link from "next/link";
import { listTenants } from "@/lib/database/store";
import { getDbMode } from "@/lib/database/connection";
import { ArrowUpRight, Calendar, ShieldCheck, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const tenants = await listTenants();
  const dbMode = getDbMode();

  return (
    <div className="min-h-screen bg-[#0A0807] text-[#F6F0EA] flex flex-col">
      <header className="border-b border-[#F6F0EA]/12">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#E89B75]" />
            <span className="font-sans font-semibold tracking-tight text-sm uppercase">
              Agendamiento SaaS
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full border border-[#F6F0EA]/18 text-[#E7D4C7]/75">
              DB: {dbMode}
            </span>
          </div>

          <Link
            href="/admin"
            className="editorial-btn-step inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#F6F0EA]/25 hover:border-[#E89B75] text-xs font-medium text-[#F6F0EA]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#E89B75]" />
            Panel Admin
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-16 space-y-12">
        <div className="max-w-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#E89B75]">
            Plataforma Multi-Tenant de Reservas Beauty
          </p>
          <h1 className="font-sans font-bold uppercase tracking-[-0.04em] leading-[0.96] text-[clamp(2.2rem,5vw,4rem)]">
            <span className="text-[#F6F0EA]">AGENDA</span>{" "}
            <span className="text-stroke-ivory">MULTI-ESTUDIO</span>
          </h1>
          <p className="text-[15px] leading-relaxed text-[#E7D4C7]/80">
            Cada estudio cuenta con su propio portal tematizado, disponibilidad real en GMT-5,
            notificaciones por correo con comprobante y API Headless con CORS para integrarse
            en sitios externos.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[#E7D4C7]/70">
            Estudios activos ({tenants.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tenants.map((tenant) => (
              <div
                key={tenant.id}
                className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 flex flex-col justify-between gap-6 hover:border-[#E89B75]/60 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#E89B75]">
                      /{tenant.slugAgendamiento}/agendar
                    </span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#0A0807] border border-[#F6F0EA]/14 text-[#E7D4C7]/80">
                      {tenant.tema}
                    </span>
                  </div>
                  <h3 className="text-2xl font-semibold tracking-tight text-[#F6F0EA]">
                    {tenant.nombre}
                  </h3>
                  <p className="text-sm text-[#E7D4C7]/75">{tenant.ubicacionEstudio}</p>
                  <p className="font-mono text-xs text-[#E7D4C7]/60">
                    Notificaciones: {tenant.emailNotificaciones}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#F6F0EA]/10">
                  <Link
                    href={`/${tenant.slugAgendamiento}/agendar`}
                    className="editorial-btn-step inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F6F0EA] hover:bg-[#E7D4C7] text-[#0A0807] text-xs font-semibold"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Abrir agendamiento
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/api/tenant/${tenant.slugAgendamiento}/config`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#F6F0EA]/20 hover:border-[#E89B75] text-xs text-[#E7D4C7]"
                  >
                    API JSON
                    <ArrowUpRight className="w-3 h-3 text-[#E89B75]" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#F6F0EA]/12 bg-[#14100E]/70 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
              Endpoints Headless API (CORS habilitado)
            </h2>
            <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#0A0807] border border-[#F6F0EA]/14 text-[#E7D4C7]/85">
              Portal público: /[tenant]/agendar
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-xs text-[#E7D4C7]/85">
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              GET /api/tenant/resolve?tenant=[tenant]
            </div>
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              GET /api/tenant/[tenant]/config
            </div>
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              GET /api/tenant/[tenant]/services
            </div>
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              GET /api/tenant/[tenant]/availability?date=YYYY-MM-DD&amp;serviceId=...
            </div>
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              POST /api/tenant/[tenant]/bookings
            </div>
            <div className="p-3 rounded-xl bg-[#0A0807] border border-[#F6F0EA]/10">
              GET /api/tenant/[tenant]/bookings/[trackingCode]
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
