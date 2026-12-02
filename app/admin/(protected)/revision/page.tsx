"use client";

import { useEffect, useState } from "react";
import { Check, MessageCircle, X } from "lucide-react";
import type { AppointmentDTO } from "@/lib/types/domain";

function getPreviewUrl(link: string): string {
  const driveMatch = link.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    return `https://drive.google.com/uc?export=view&id=${driveMatch[1]}`;
  }
  return link;
}

export default function AdminRevisionPage() {
  const [citas, setCitas] = useState<AppointmentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [approvedWaLink, setApprovedWaLink] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/pending-reviews")
      .then((r) => (r.ok ? r.json() : { citas: [] }))
      .then((d) => setCitas(d.citas ?? []))
      .finally(() => setLoading(false));
  }, []);

  async function handleAction(citaId: string, action: "approve" | "reject") {
    setBusyId(citaId);
    try {
      const res = await fetch("/api/admin/review-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ citaId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "No se pudo procesar la acción.");
        return;
      }
      setCitas((prev) => prev.filter((c) => c.id !== citaId));
      if (data.whatsappLink) setApprovedWaLink(data.whatsappLink);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="text-sm text-[#E7D4C7]/60">Cargando comprobantes...</p>;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
          Validación de Transferencias
        </p>
        <h1 className="text-2xl font-bold mt-1">Revisión de Comprobantes</h1>
      </div>

      {approvedWaLink && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-emerald-300">
              Cita aprobada y confirmada
            </p>
            <p className="text-xs text-emerald-200/80">
              Se notificó por correo a la clienta. Puedes enviarle también su confirmación por WhatsApp:
            </p>
          </div>
          <a
            href={approvedWaLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 text-[#0A0807] text-xs font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            Abrir WhatsApp de la clienta
          </a>
        </div>
      )}

      {citas.length === 0 ? (
        <div className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-12 text-center text-sm text-[#E7D4C7]/60">
          No tienes comprobantes pendientes de revisión.
        </div>
      ) : (
        <div className="space-y-5">
          {citas.map((cita) => (
            <div
              key={cita.id}
              className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] overflow-hidden grid grid-cols-1 md:grid-cols-2"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#E89B75]">{cita.codigoSeguimiento}</p>
                    <h2 className="text-lg font-semibold mt-0.5">{cita.cliente?.nombre ?? "Clienta"}</h2>
                    <p className="text-xs text-[#E7D4C7]/70">
                      {cita.cliente?.email} · {cita.cliente?.telefono}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#F6F0EA]">
                    ${cita.montoPagado} ({cita.porcentaje}%)
                  </span>
                </div>

                <dl className="space-y-2 text-xs border-y border-[#F6F0EA]/10 py-3.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#E7D4C7]/60">Servicio</dt>
                    <dd className="text-right font-medium">{cita.servicioNombre}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#E7D4C7]/60">Fecha y hora</dt>
                    <dd className="font-mono">
                      {cita.fecha} · {cita.horaInicio}–{cita.horaFin}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#E7D4C7]/60">Modalidad</dt>
                    <dd className="text-right">
                      {cita.tipoUbicacion}
                      {cita.direccion ? ` · ${cita.direccion}` : ""}
                    </dd>
                  </div>
                  {cita.notas && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#E7D4C7]/60">Notas</dt>
                      <dd className="text-right text-[#E7D4C7]">{cita.notas}</dd>
                    </div>
                  )}
                </dl>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    disabled={busyId === cita.id}
                    onClick={() => handleAction(cita.id, "approve")}
                    className="flex-1 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0A0807] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    Aprobar cita
                  </button>
                  <button
                    type="button"
                    disabled={busyId === cita.id}
                    onClick={() => handleAction(cita.id, "reject")}
                    className="flex-1 h-10 rounded-full border border-red-400/50 text-red-300 hover:bg-red-950/40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    Rechazar y liberar
                  </button>
                </div>
              </div>

              <div className="bg-[#0A0807] p-6 flex items-center justify-center border-t md:border-t-0 md:border-l border-[#F6F0EA]/10 min-h-[260px]">
                {cita.comprobanteArchivo.startsWith("http") ||
                cita.comprobanteArchivo.startsWith("/") ? (
                  <a
                    href={cita.comprobanteArchivo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <img
                      src={getPreviewUrl(cita.comprobanteArchivo)}
                      alt={`Comprobante ${cita.codigoSeguimiento}`}
                      className="max-h-[280px] max-w-full rounded-xl object-contain border border-[#F6F0EA]/12"
                    />
                  </a>
                ) : (
                  <p className="font-mono text-xs text-[#E7D4C7]/60">{cita.comprobanteArchivo}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
