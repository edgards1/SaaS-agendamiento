"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, ExternalLink } from "lucide-react";
import type { TenantConfig } from "@/lib/types/domain";

export default function AdminCalendarPage() {
  const [tenant, setTenant] = useState<TenantConfig | null>(null);

  useEffect(() => {
    fetch("/api/admin/tenant-config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setTenant(d?.tenant ?? null));
  }, []);

  if (!tenant) return <p className="text-sm text-[#E7D4C7]/60">Cargando estado de Google Calendar...</p>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
          Sincronización Externa
        </p>
        <h1 className="text-2xl font-bold mt-1">Google Calendar &amp; Drive</h1>
      </div>

      <div className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-[#0A0807] border border-[#F6F0EA]/15 flex items-center justify-center shrink-0">
            {tenant.googleConnected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Calendar className="w-5 h-5 text-[#E89B75]" />
            )}
          </div>
          <div className="space-y-1">
            <h2 className="font-semibold text-base">
              {tenant.googleConnected
                ? `Conectado a ${tenant.googleCalendarEmail}`
                : "Sin cuenta de Google conectada"}
            </h2>
            <p className="text-xs leading-relaxed text-[#E7D4C7]/75">
              Al conectar tu cuenta de Google, el SaaS lee automáticamente tus eventos ocupados
              en tiempo real (respetando tu zona horaria {tenant.zonaHoraria}), guarda los comprobantes
              en tu Google Drive y crea el evento al aprobar cada reserva.
            </p>
          </div>
        </div>

        <a
          href="/api/auth/calendar/connect"
          className="editorial-btn-step inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold"
        >
          {tenant.googleConnected ? "Reconectar cuenta de Google" : "Conectar Google Calendar"}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
