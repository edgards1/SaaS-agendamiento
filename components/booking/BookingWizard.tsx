"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowLeft, Check, ChevronDown, MessageCircle, X } from "lucide-react";
import { BookingProvider, useBooking } from "./BookingContext";
import { BookingTicket } from "./BookingTicket";
import { StepService } from "./steps/StepService";
import { StepLocation } from "./steps/StepLocation";
import { StepDateTime } from "./steps/StepDateTime";
import { StepPersonalInfo } from "./steps/StepPersonalInfo";
import { StepPayment } from "./steps/StepPayment";
import { StepSuccess } from "./steps/StepSuccess";
import type { TenantPublicBootstrap } from "@/lib/types/domain";

const STEP_LABELS = ["Servicio", "Ubicación", "Fecha", "Datos", "Pago"];
const STEPS = [
  StepService,
  StepLocation,
  StepDateTime,
  StepPersonalInfo,
  StepPayment,
  StepSuccess,
];

function WizardInner() {
  const {
    bootstrap,
    theme,
    currentStep,
    direction,
    selectedService,
    totalPrice,
    goToStep,
    errorToast,
    clearError,
  } = useBooking();

  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const StepComponent = STEPS[currentStep];
  const isSuccess = currentStep === 5;
  const progress = Math.min((currentStep + 1) / STEP_LABELS.length, 1);
  const tenantSiteUrl = (
    bootstrap.tenant as { sitioWebUrl?: string | null }
  ).sitioWebUrl?.trim();
  const returnHref = tenantSiteUrl || "/";
  const isExternalReturn = /^https?:\/\//i.test(returnHref);
  const returnLabel = tenantSiteUrl ? "Volver al sitio" : "Inicio";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  return (
    <div className={`min-h-screen flex flex-col ${theme.page}`}>
      {/* Header Sticky */}
      <header className={`sticky top-0 z-40 backdrop-blur-md ${theme.header}`}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {isExternalReturn ? (
              <a
                href={returnHref}
                className={`inline-flex items-center gap-1.5 text-xs ${theme.muted} hover:${theme.ink} shrink-0`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{returnLabel}</span>
              </a>
            ) : (
              <Link
                href={returnHref}
                className={`inline-flex items-center gap-1.5 text-xs ${theme.muted} hover:${theme.ink} shrink-0`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{returnLabel}</span>
              </Link>
            )}
            <span className={`font-semibold text-sm sm:text-base truncate ${theme.ink}`}>
              {bootstrap.tenant.nombre}
            </span>
          </div>

          {!isSuccess && (
            <nav aria-label="Pasos de reserva" className="hidden md:flex items-center gap-2">
              {STEP_LABELS.map((label, idx) => {
                const isDone = currentStep > idx;
                const isActive = currentStep === idx;
                return (
                  <div key={label} className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!isDone}
                      onClick={() => isDone && goToStep(idx)}
                      className={`inline-flex items-center gap-1.5 text-xs transition-colors ${
                        isActive
                          ? `font-semibold ${theme.ink}`
                          : isDone
                            ? `${theme.muted} hover:${theme.ink} cursor-pointer`
                            : `${theme.muted} opacity-45 cursor-default`
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] border ${
                          isDone || isActive
                            ? theme.accentBg + " border-transparent font-semibold"
                            : theme.border
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>
                      <span>{label}</span>
                    </button>
                    {idx < STEP_LABELS.length - 1 && (
                      <span className={`w-4 h-px ${theme.isDark ? "bg-[#F6F0EA]/18" : "bg-[#111111]/15"}`} />
                    )}
                  </div>
                );
              })}
            </nav>
          )}
        </div>

        {/* Barra de progreso */}
        {!isSuccess && (
          <div className={`h-[2px] w-full ${theme.isDark ? "bg-[#F6F0EA]/10" : "bg-[#111111]/10"}`}>
            <motion.div
              className={`h-full origin-left ${theme.isDark ? "bg-[#E89B75]" : "bg-[#111111]"}`}
              initial={false}
              animate={{ scaleX: progress }}
              transition={{ duration: 0.25 }}
            />
          </div>
        )}
      </header>

      {/* Toast de error inline */}
      {errorToast && (
        <div className="fixed top-20 inset-x-4 z-50 max-w-md mx-auto">
          <div
            role="alert"
            className={`p-3.5 border shadow-xl flex items-start gap-3 ${theme.radiusControl} ${
              theme.isDark
                ? "bg-[#241613] border-[#E89B75]/60 text-[#F6F0EA]"
                : "bg-red-50 border-red-300 text-red-900"
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E89B75]" />
            <p className="text-xs leading-relaxed flex-1">{errorToast}</p>
            <button type="button" onClick={clearError} aria-label="Cerrar alerta">
              <X className="w-4 h-4 opacity-70" />
            </button>
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-24">
        {/* Resumen colapsable móvil */}
        {!isSuccess && selectedService && (
          <div className="mb-6 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileSummaryOpen((v) => !v)}
              className={`w-full p-4 flex items-center justify-between gap-3 ${theme.cardMuted} ${theme.radiusControl}`}
            >
              <div className="text-left min-w-0">
                <p className={`font-mono text-[10px] uppercase tracking-[0.14em] ${theme.accentText}`}>
                  Tu resumen
                </p>
                <p className={`text-sm font-medium truncate ${theme.ink}`}>
                  {selectedService.nombre}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-mono text-base font-semibold ${theme.ink}`}>
                  ${totalPrice}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${mobileSummaryOpen ? "rotate-180" : ""}`}
                />
              </div>
            </button>
            {mobileSummaryOpen && (
              <div className="mt-2">
                <BookingTicket />
              </div>
            )}
          </div>
        )}

        <div
          className={
            isSuccess
              ? "w-full"
              : "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10 xl:gap-14 items-start"
          }
        >
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 14 * direction }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 * direction }}
                transition={{ duration: 0.2 }}
              >
                <StepComponent />
              </motion.div>
            </AnimatePresence>
          </div>

          {!isSuccess && (
            <aside className="hidden lg:block lg:sticky lg:top-24 space-y-3">
              <BookingTicket />
              <p className={`text-[11px] px-1 leading-relaxed ${theme.muted}`}>
                {bootstrap.tenant.ubicacionEstudio} · Reagendamiento sin costo hasta 48h antes.
              </p>
            </aside>
          )}
        </div>
      </main>

      {/* Botón flotante de ayuda WhatsApp */}
      <a
        href={`https://wa.me/${bootstrap.tenant.telefonoWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
          `Hola ${bootstrap.tenant.nombre}, necesito ayuda para agendar mi cita.`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Asesoría por WhatsApp"
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-2.5 border shadow-lg transition-colors ${theme.radiusBtn} ${theme.card} ${theme.ink}`}
      >
        <MessageCircle className="w-4 h-4 text-emerald-500" />
        <span className="text-xs font-medium hidden sm:inline">¿Necesitas ayuda?</span>
      </a>
    </div>
  );
}

export function BookingWizard({
  bootstrap,
  preselectedServiceId,
}: {
  bootstrap: TenantPublicBootstrap;
  preselectedServiceId?: string;
}) {
  return (
    <BookingProvider bootstrap={bootstrap} preselectedServiceId={preselectedServiceId}>
      <WizardInner />
    </BookingProvider>
  );
}
