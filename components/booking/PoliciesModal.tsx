"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useBooking } from "./BookingContext";

export function PoliciesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { bootstrap, theme } = useBooking();
  const { tenant } = bootstrap;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const sections = [
    {
      title: "Reserva y Anticipo",
      body: "Para bloquear tu fecha y horario es necesario abonar al menos el 50% del valor del servicio (o el 100% si prefieres dejarlo cancelado). El saldo restante se paga el día de tu cita.",
    },
    {
      title: "Reagendamiento y Cancelaciones",
      body: tenant.politicaCancelacion,
    },
    {
      title: "Atención en Estudio y a Domicilio",
      body: `Estudio principal ubicado en ${tenant.ubicacionEstudio}. Para servicios a domicilio o fuera de la ciudad, el traslado se coordina según sector antes de la confirmación definitiva.`,
    },
    {
      title: "Contacto Oficial",
      body: `Consultas y cambios vía WhatsApp al +${tenant.telefonoWhatsapp} o al correo ${tenant.emailNotificaciones}.`,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[85vh] overflow-y-auto p-6 sm:p-8 ${theme.card} ${theme.radiusCard}`}
      >
        <div className={`flex items-start justify-between gap-4 pb-4 border-b ${theme.border}`}>
          <div>
            <h2 className={`text-xl font-semibold ${theme.ink}`}>
              Políticas de Reservación
            </h2>
            <p className={`text-xs mt-1 ${theme.muted}`}>{tenant.nombre}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar políticas"
            className={`p-2 ${theme.muted} hover:${theme.ink}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`divide-y ${theme.isDark ? "divide-[#F6F0EA]/10" : "divide-[#111111]/10"} py-2`}>
          {sections.map((s, idx) => (
            <section key={s.title} className="py-4 space-y-1.5">
              <h3 className={`text-sm font-semibold flex items-center gap-2 ${theme.ink}`}>
                <span className={`font-mono text-xs ${theme.accentText}`}>
                  0{idx + 1}
                </span>
                {s.title}
              </h3>
              <p className={`text-sm leading-relaxed ${theme.muted}`}>{s.body}</p>
            </section>
          ))}
        </div>

        <div className="pt-4 flex justify-end">
          <button type="button" onClick={onClose} className={theme.primaryBtn}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
