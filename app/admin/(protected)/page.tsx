"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Inbox,
  X,
} from "lucide-react";
import type { AppointmentDTO, TenantConfig } from "@/lib/types/domain";

interface DashboardData {
  tenant: TenantConfig;
  stats: {
    pendingReviewCount: number;
    confirmedCount: number;
    totalAppointments: number;
    totalCollected: number;
  };
  recentAppointments: AppointmentDTO[];
}

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  useEffect(() => {
    fetch("/api/admin/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <p className="text-sm text-[#E7D4C7]/60">Cargando panel...</p>;
  }

  const calendarConnectedNotice = searchParams.get("calendar_connected") === "1";
  const calendarErrorNotice = searchParams.get("calendar_error");

  const cards = [
    {
      label: "Pendientes de revisión",
      value: data.stats.pendingReviewCount,
      icon: Inbox,
      href: "/admin/revision",
    },
    {
      label: "Citas confirmadas",
      value: data.stats.confirmedCount,
      icon: CalendarCheck,
    },
    {
      label: "Total registradas",
      value: data.stats.totalAppointments,
      icon: Clock,
    },
    {
      label: "Abonos aprobados",
      value: `$${data.stats.totalCollected} USD`,
      icon: DollarSign,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
            Resumen Operativo
          </p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">{data.tenant.nombre}</h1>
          <p className="text-xs text-[#E7D4C7]/70 mt-1">
            Notificaciones activas en <span className="font-mono">{data.tenant.emailNotificaciones}</span>
          </p>
        </div>

        <Link
          href="/admin/revision"
          className="editorial-btn-step inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold"
        >
          Revisar comprobantes ({data.stats.pendingReviewCount})
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {!dismissedBanner && calendarConnectedNotice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3.5 flex items-center justify-between gap-3 text-xs text-emerald-200"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              ¡Google Calendar conectado en 1 clic! Tu estudio ahora sincroniza horarios ocupados y reservas aprobadas automáticamente.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedBanner(true)}
            aria-label="Cerrar aviso"
            className="text-emerald-200/70 hover:text-emerald-100 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!dismissedBanner && calendarErrorNotice && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3.5 flex items-center justify-between gap-3 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              {calendarErrorNotice === "not_configured"
                ? "Google OAuth aún no está configurado en el servidor (AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET)."
                : calendarErrorNotice === "access_denied"
                  ? "Se canceló la autorización con Google Calendar."
                  : "No se pudo completar la conexión con Google Calendar. Intenta desde la sección Google Calendar."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedBanner(true)}
            aria-label="Cerrar aviso"
            className="text-rose-200/70 hover:text-rose-100 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-[#E7D4C7]/65">
                <span className="text-xs">{c.label}</span>
                <Icon className="w-4 h-4 text-[#E89B75]" />
              </div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F6F0EA]">
                {c.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tarjeta destacada de Google Calendar (1 clic) */}
      <section className="rounded-2xl border border-[#E89B75]/30 bg-gradient-to-r from-[#14100E] via-[#19120F] to-[#14100E] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-[#0A0807] border border-[#F6F0EA]/15 flex items-center justify-center shrink-0">
            {data.tenant.googleConnected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Calendar className="w-5 h-5 text-[#E89B75]" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#F6F0EA]">
                Google Calendar (1 clic)
              </h2>
              {data.tenant.googleConnected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-400/10 text-emerald-300 font-mono text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {data.tenant.googleCalendarEmail || "Conectado"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E89B75]/35 bg-[#E89B75]/10 text-[#E89B75] font-mono text-[11px]">
                  Sin conectar
                </span>
              )}
            </div>
            <p className="text-xs text-[#E7D4C7]/75 max-w-xl">
              {data.tenant.googleConnected
                ? "Tu agenda evita choques de horario en tiempo real y crea eventos automáticamente al aprobar cada reserva."
                : "Vincula tu cuenta de Google en un solo clic para leer tus bloques ocupados y agendar citas aprobadas automáticamente."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data.tenant.googleConnected ? (
            <Link
              href="/admin/calendar"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#F6F0EA]/20 text-xs font-medium text-[#F6F0EA] hover:border-[#E89B75] hover:text-[#E89B75] transition-colors"
            >
              Gestionar / Probar en vivo
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <a
                href="/api/auth/calendar/connect?returnTo=/admin"
                className="editorial-btn-step inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold"
              >
                Conectar Google Calendar en 1 clic
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Link
                href="/admin/calendar"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#F6F0EA]/18 text-xs text-[#E7D4C7]/85 hover:text-[#F6F0EA] hover:border-[#F6F0EA]/35 transition-colors"
              >
                Detalles
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F6F0EA]/10 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Últimas reservas</h2>
          <span className="font-mono text-xs text-[#E7D4C7]/60">
            {data.recentAppointments.length} registros
          </span>
        </div>

        {data.recentAppointments.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#E7D4C7]/60">
            Aún no hay citas registradas para este estudio. Comparte tu enlace{" "}
            <Link
              href={`/${data.tenant.slugAgendamiento}/agendar`}
              className="underline text-[#E89B75]"
            >
              /{data.tenant.slugAgendamiento}/agendar
            </Link>{" "}
            para recibir reservas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#F6F0EA]/10 text-[#E7D4C7]/60 font-mono uppercase">
                <tr>
                  <th className="px-5 py-3">Código</th>
                  <th className="px-5 py-3">Clienta</th>
                  <th className="px-5 py-3">Servicio</th>
                  <th className="px-5 py-3">Fecha y Hora</th>
                  <th className="px-5 py-3">Abono</th>
                  <th className="px-5 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F0EA]/10">
                {data.recentAppointments.map((a) => (
                  <tr key={a.id} className="hover:bg-[#1C1512]/50">
                    <td className="px-5 py-3 font-mono text-[#E89B75]">{a.codigoSeguimiento}</td>
                    <td className="px-5 py-3">{a.cliente?.nombre ?? "—"}</td>
                    <td className="px-5 py-3">{a.servicioNombre}</td>
                    <td className="px-5 py-3 font-mono">
                      {a.fecha} · {a.horaInicio}–{a.horaFin}
                    </td>
                    <td className="px-5 py-3 font-mono">${a.montoPagado}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full border border-[#F6F0EA]/18 font-mono text-[11px]">
                        {a.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[#E7D4C7]/60">Cargando panel...</p>}>
      <AdminDashboardContent />
    </Suspense>
  );
}
