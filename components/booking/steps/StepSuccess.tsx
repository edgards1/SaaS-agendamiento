"use client";

import { useState } from "react";
import { CalendarPlus, Check, CheckCircle2, Copy, MessageCircle, RotateCcw } from "lucide-react";
import { useBooking } from "../BookingContext";
import { formatDateLongEs } from "@/lib/utils/timezone";

export function StepSuccess() {
  const {
    bootstrap,
    theme,
    selectedService,
    selectedAddons,
    dateTime,
    personalInfo,
    confirmation,
    reset,
  } = useBooking();
  const [copied, setCopied] = useState(false);

  if (!confirmation) return null;

  const balance = Math.max(
    0,
    Number((confirmation.servicioPrecio - confirmation.montoPagado).toFixed(2))
  );

  function handleCopy() {
    navigator.clipboard?.writeText(confirmation!.trackingCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadIcs() {
    const blob = new Blob([confirmation!.icsContent], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cita-${confirmation!.trackingCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-xl mx-auto text-center space-y-7">
      <div className="space-y-3">
        <div
          className={`mx-auto w-14 h-14 flex items-center justify-center border ${theme.radiusBtn} ${
            theme.isDark
              ? "bg-[#1C1512] border-[#E89B75]/50 text-[#E89B75]"
              : "bg-[#F7F6F3] border-[#111111]/20 text-[#111111]"
          }`}
        >
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Solicitud registrada · Horario reservado
        </p>

        <h1 className={`${theme.titleFont} text-[clamp(2rem,4.5vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>TU CITA ESTÁ</span> <span className="text-stroke-ivory">LISTA</span>
            </>
          ) : (
            <>
              Tu cita está en <span className="italic text-[#57534E]">buenas manos</span>
            </>
          )}
        </h1>

        <p className={`text-sm leading-relaxed max-w-md mx-auto ${theme.muted}`}>
          {confirmation.notifications.adminNotified
            ? `Notificamos a ${bootstrap.tenant.nombre} y enviamos tu resumen a ${personalInfo.email}. Validaremos tu comprobante a la brevedad.`
            : `Tu horario ya quedó bloqueado en la agenda de ${bootstrap.tenant.nombre}. Comparte tu código por WhatsApp si deseas acelerar la validación.`}
        </p>
      </div>

      {/* Comprobante resumen */}
      <div className={`p-6 text-left space-y-4 ${theme.cardMuted} ${theme.radiusCard}`}>
        <div className={`pb-3.5 border-b ${theme.border} flex items-center justify-between gap-2`}>
          <span className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.ink}`}>
            Resumen de tu cita
          </span>
          <span className={`font-mono text-[11px] px-2.5 py-0.5 ${theme.badge}`}>
            Pendiente de validación
          </span>
        </div>

        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className={`text-xs ${theme.muted}`}>Clienta</dt>
            <dd className={`font-medium text-right ${theme.ink}`}>{personalInfo.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className={`text-xs ${theme.muted}`}>Servicio</dt>
            <dd className={`font-medium text-right ${theme.ink}`}>
              {selectedService?.nombre}
              {selectedAddons.length > 0 ? ` + ${selectedAddons.map((a) => a.nombre).join(", ")}` : ""}
            </dd>
          </div>
          {dateTime && (
            <div className="flex justify-between gap-4">
              <dt className={`text-xs ${theme.muted}`}>Fecha y hora</dt>
              <dd className={`font-mono text-xs text-right ${theme.ink}`}>
                {formatDateLongEs(dateTime.dateStr, bootstrap.tenant.zonaHoraria)} · {confirmation.horaInicio} – {confirmation.horaFin}
              </dd>
            </div>
          )}
          <div className={`pt-3 border-t ${theme.border} flex justify-between items-baseline gap-4`}>
            <dt className={`text-xs ${theme.muted}`}>Abono ({confirmation.percentage}%)</dt>
            <dd className={`font-mono text-xl font-semibold ${theme.accentText}`}>
              ${confirmation.montoPagado} USD
            </dd>
          </div>
          {balance > 0 && (
            <div className="flex justify-between gap-4">
              <dt className={`text-xs ${theme.muted}`}>Saldo el día de tu cita</dt>
              <dd className={`font-mono text-xs ${theme.muted}`}>${balance} USD</dd>
            </div>
          )}
        </dl>

        <div className={`p-4 border flex items-center justify-between gap-3 ${theme.card} ${theme.radiusControl}`}>
          <div>
            <p className={`text-[11px] ${theme.muted}`}>Código de seguimiento</p>
            <p className={`font-mono text-xl font-bold tracking-wider ${theme.ink}`}>
              {confirmation.trackingCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-medium ${theme.radiusBtn} ${theme.border} ${theme.ink}`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          type="button"
          onClick={handleDownloadIcs}
          className={`${theme.primaryBtn} inline-flex items-center justify-center gap-2`}
        >
          <CalendarPlus className="w-4 h-4" />
          Agregar a mi calendario (.ics)
        </button>

        <a
          href={confirmation.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${theme.secondaryBtn} inline-flex items-center justify-center gap-2`}
        >
          <MessageCircle className="w-4 h-4 text-emerald-500" />
          Enviar por WhatsApp
        </a>
      </div>

      <div>
        <button
          type="button"
          onClick={reset}
          className={`inline-flex items-center gap-1.5 text-xs underline ${theme.muted} hover:${theme.ink}`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Agendar otra cita
        </button>
      </div>
    </div>
  );
}
