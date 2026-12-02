"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Clock, DollarSign, Inbox } from "lucide-react";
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

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <p className="text-sm text-[#E7D4C7]/60">Cargando panel...</p>;
  }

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
