"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useBooking } from "../BookingContext";
import { personalInfoSchema } from "@/lib/validations/booking.validation";

export function StepPersonalInfo() {
  const { theme, personalInfo, setPersonalInfo, prevStep, nextStep, showError } = useBooking();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function updateField(field: keyof typeof personalInfo, value: string) {
    setPersonalInfo({ ...personalInfo, [field]: value });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = personalInfoSchema.safeParse(personalInfo);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      showError(parsed.error.issues[0]?.message || "Revisa los campos obligatorios.");
      return;
    }
    setPersonalInfo(parsed.data);
    nextStep();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-7">
      <header className={`pb-5 border-b ${theme.border} space-y-2`}>
        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Paso 04 · Tus Datos
        </p>
        <h1 className={`${theme.titleFont} text-[clamp(1.9rem,4vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>DATOS DE</span> <span className="text-stroke-ivory">RESERVA</span>
            </>
          ) : (
            <>
              Datos de <span className="italic text-[#57534E]">reserva</span>
            </>
          )}
        </h1>
        <p className={`text-sm ${theme.muted}`}>
          Te enviaremos tu código de seguimiento, resumen y confirmación oficial a estos datos.
        </p>
      </header>

      <div className={`p-5 sm:p-7 space-y-5 ${theme.card} ${theme.radiusCard}`}>
        <div>
          <label htmlFor="p-name" className={`block text-xs font-medium mb-1.5 ${theme.ink}`}>
            Nombre completo / Razón social *
          </label>
          <input
            id="p-name"
            type="text"
            autoComplete="name"
            placeholder="Ej. Carolina Mendoza"
            value={personalInfo.name}
            onChange={(e) => updateField("name", e.target.value)}
            className={theme.input}
          />
          {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="p-phone" className={`block text-xs font-medium mb-1.5 ${theme.ink}`}>
              WhatsApp / Teléfono *
            </label>
            <input
              id="p-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+593 99 123 4567"
              value={personalInfo.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className={`${theme.input} font-mono`}
            />
            {errors.phone && <p className="text-xs text-red-400 mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="p-email" className={`block text-xs font-medium mb-1.5 ${theme.ink}`}>
              Correo electrónico *
            </label>
            <input
              id="p-email"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={personalInfo.email}
              onChange={(e) => updateField("email", e.target.value)}
              className={theme.input}
            />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="p-doc" className={`text-xs font-medium ${theme.ink}`}>
              Cédula / RUC / Pasaporte *
            </label>
            <span className={`text-[11px] ${theme.muted}`}>Para comprobante y facturación</span>
          </div>
          <input
            id="p-doc"
            type="text"
            maxLength={20}
            placeholder="0912345678"
            value={personalInfo.documentId}
            onChange={(e) => updateField("documentId", e.target.value)}
            className={`${theme.input} font-mono`}
          />
          {errors.documentId && <p className="text-xs text-red-400 mt-1">{errors.documentId}</p>}
        </div>

        <div>
          <label htmlFor="p-notes" className={`block text-xs font-medium mb-1.5 ${theme.ink}`}>
            Notas del evento, tipo de piel o look deseado (opcional)
          </label>
          <textarea
            id="p-notes"
            rows={3}
            placeholder="Ej. Boda de tarde, piel mixta, busco piel blindada luminosa o alguna sensibilidad..."
            value={personalInfo.notes}
            onChange={(e) => updateField("notes", e.target.value)}
            className={`${theme.input} h-auto py-3`}
          />
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={prevStep}
          className={`${theme.secondaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          <ArrowLeft className="w-4 h-4" />
          Atrás
        </button>
        <button
          type="submit"
          className={`${theme.primaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          Continuar al pago
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}
