"use client";

import { useState } from "react";
import { ArrowLeft, Check, Copy, CreditCard, Landmark, Loader2, ShieldCheck } from "lucide-react";
import { useBooking } from "../BookingContext";
import { ReceiptDropzone } from "../ReceiptDropzone";
import { PoliciesModal } from "../PoliciesModal";

export function StepPayment() {
  const {
    bootstrap,
    theme,
    selectedService,
    selectedAddonIds,
    totalPrice,
    location,
    dateTime,
    personalInfo,
    trackingCode,
    prevStep,
    goToStep,
    setDateTime,
    setConfirmation,
    showError,
  } = useBooking();

  const [percentage, setPercentage] = useState<50 | 100>(50);
  const [receipt, setReceipt] = useState<{ base64: string; name: string } | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const bankAccounts = bootstrap.paymentMethods.filter((m) => m.tipo === "transferencia");
  const amountToday = Number((percentage === 50 ? totalPrice * 0.5 : totalPrice).toFixed(2));

  function copyValue(val: string, key: string) {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1800);
  }

  async function handleConfirm() {
    if (!selectedService || !dateTime) {
      showError("Faltan datos de servicio o fecha.");
      return;
    }
    if (!receipt) {
      showError("Adjunta la imagen de tu comprobante de transferencia.");
      return;
    }
    if (!accepted) {
      showError("Debes aceptar las políticas de reservación para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/tenant/${bootstrap.tenant.slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: personalInfo.name,
          email: personalInfo.email,
          phone: personalInfo.phone,
          documentId: personalInfo.documentId,
          notes: personalInfo.notes,
          serviceId: selectedService.id,
          addonIds: selectedAddonIds,
          locationType: location.type,
          address: location.address,
          reference: location.reference,
          lat: location.lat ?? null,
          lng: location.lng ?? null,
          date: dateTime.dateStr,
          timeSlot: dateTime.timeSlot,
          percentage,
          trackingCode,
          receiptBase64: receipt.base64,
          receiptFileName: receipt.name,
          acceptedPolicies: true,
        }),
      });

      const data = await res.json();

      if (res.status === 409) {
        setDateTime(null);
        showError(data.error || "Ese horario ya fue tomado. Elige otro horario disponible.");
        goToStep(2);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "No pudimos registrar tu reserva.");
      }

      setConfirmation({
        appointmentId: data.appointmentId,
        trackingCode: data.trackingCode,
        estado: data.estado,
        horaInicio: data.horaInicio,
        horaFin: data.horaFin,
        servicioPrecio: data.servicioPrecio,
        montoPagado: data.montoPagado,
        percentage,
        icsContent: data.icsContent,
        whatsappUrl: data.whatsappUrl,
        notifications: data.notifications,
      });
    } catch (err) {
      showError(err instanceof Error ? err.message : "Error de red al confirmar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <header className={`pb-5 border-b ${theme.border} space-y-2`}>
        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Paso 05 · Pago y Confirmación
        </p>
        <h1 className={`${theme.titleFont} text-[clamp(1.9rem,4vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>CONFIRMA TU</span> <span className="text-stroke-ivory">RESERVA</span>
            </>
          ) : (
            <>
              Confirma tu <span className="italic text-[#57534E]">reserva</span>
            </>
          )}
        </h1>
        <p className={`text-sm ${theme.muted}`}>
          Elige si abonas el 50% de anticipo o el 100%, realiza la transferencia e incluye tu código de seguimiento.
        </p>
      </header>

      {/* 1. Porcentaje */}
      <section className="space-y-2.5">
        <p className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.muted}`}>
          Monto a abonar hoy
        </p>
        <div className="grid grid-cols-2 gap-3">
          {([50, 100] as const).map((pct) => {
            const active = percentage === pct;
            const val = Number((pct === 50 ? totalPrice * 0.5 : totalPrice).toFixed(2));
            const rest = Number((totalPrice - val).toFixed(2));
            return (
              <button
                key={pct}
                type="button"
                aria-pressed={active}
                onClick={() => setPercentage(pct)}
                className={`p-5 border text-center transition-colors ${theme.radiusCard} ${
                  active ? theme.cardActive : theme.card
                }`}
              >
                <p className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${active ? theme.accentText : theme.ink}`}>
                  ${val}
                </p>
                <p className={`text-xs font-semibold mt-1.5 ${theme.ink}`}>
                  {pct}% — {pct === 50 ? "Anticipo" : "Pago completo"}
                </p>
                <p className={`text-[11px] mt-1 ${theme.muted}`}>
                  {rest > 0 ? `Saldo en cita: $${rest} USD` : "Sin saldo pendiente"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Métodos de pago */}
      <section className="space-y-2.5">
        <p className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.muted}`}>
          Método de pago
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-4 border flex items-center gap-3 ${theme.radiusControl} ${theme.cardActive}`}>
            <Landmark className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
            <div>
              <p className={`text-sm font-medium ${theme.ink}`}>Transferencia Bancaria</p>
              <p className={`text-xs ${theme.muted}`}>Validación con comprobante</p>
            </div>
          </div>
          <div className={`p-4 border flex items-center justify-between gap-3 opacity-50 ${theme.radiusControl} ${theme.card}`}>
            <div className="flex items-center gap-3">
              <CreditCard className={`w-4 h-4 shrink-0 ${theme.muted}`} />
              <div>
                <p className={`text-sm font-medium ${theme.ink}`}>Payphone / Tarjeta</p>
                <p className={`text-xs ${theme.muted}`}>Confirmación automática</p>
              </div>
            </div>
            <span className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${theme.border} ${theme.radiusBtn} ${theme.muted}`}>
              Pronto
            </span>
          </div>
        </div>
      </section>

      {/* 3. Código de seguimiento + Cuentas bancarias */}
      <section className={`border overflow-hidden ${theme.card} ${theme.radiusCard}`}>
        <div className={`p-5 border-b ${theme.border} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div>
            <p className={`text-xs ${theme.muted}`}>
              Código de seguimiento (colócalo en el motivo de la transferencia)
            </p>
            <p className={`font-mono text-2xl font-bold tracking-wider mt-1 ${theme.accentText}`}>
              {trackingCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyValue(trackingCode, "code")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-xs font-medium ${theme.radiusBtn} ${theme.border} ${theme.ink}`}
          >
            {copiedKey === "code" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === "code" ? "Copiado" : "Copiar código"}
          </button>
        </div>

        <div className={`divide-y ${theme.isDark ? "divide-[#F6F0EA]/10" : "divide-[#111111]/10"}`}>
          {bankAccounts.map((b, i) => {
            const key = `bank-${i}`;
            return (
              <div key={b.id} className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <p className={`text-sm font-semibold ${theme.ink}`}>{b.banco}</p>
                  <p className={`font-mono ${theme.muted}`}>
                    {b.tipoCuenta}: <strong className={theme.ink}>{b.numeroCuenta}</strong>
                  </p>
                  {b.titular && <p className={theme.muted}>Titular: {b.titular}</p>}
                  {b.documentoId && <p className={`font-mono ${theme.muted}`}>CI/RUC: {b.documentoId}</p>}
                </div>
                {b.numeroCuenta && (
                  <button
                    type="button"
                    onClick={() => copyValue(b.numeroCuenta!, key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-medium shrink-0 ${theme.radiusBtn} ${theme.border} ${theme.ink}`}
                  >
                    {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === key ? "Copiado" : "Copiar"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Subir comprobante */}
      <section className="space-y-2.5">
        <p className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.muted}`}>
          Adjunta tu comprobante (${amountToday} USD) *
        </p>
        <ReceiptDropzone
          onFile={setReceipt}
          initialFileName={receipt?.name}
          initialBase64={receipt?.base64}
        />
      </section>

      {/* 5. Políticas */}
      <div className={`pt-4 border-t ${theme.border} flex items-start gap-3`}>
        <input
          id="accept-policies"
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[#D7835B] cursor-pointer"
        />
        <label htmlFor="accept-policies" className={`text-sm leading-snug cursor-pointer ${theme.muted}`}>
          He leído y acepto las{" "}
          <button
            type="button"
            onClick={() => setPoliciesOpen(true)}
            className={`underline font-medium ${theme.ink}`}
          >
            políticas de reservación y reagendamiento
          </button>{" "}
          de {bootstrap.tenant.nombre}.
        </label>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={prevStep}
          disabled={submitting}
          className={`${theme.secondaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          <ArrowLeft className="w-4 h-4" />
          Atrás
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={submitting}
          className={`${theme.primaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Registrando reserva...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              Confirmar reserva (${amountToday} USD)
            </>
          )}
        </button>
      </div>

      <PoliciesModal open={policiesOpen} onClose={() => setPoliciesOpen(false)} />
    </div>
  );
}
