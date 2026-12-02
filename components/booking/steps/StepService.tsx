"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Clock, MessageCircle, Plus } from "lucide-react";
import { useBooking } from "../BookingContext";
import type { ServiceDTO } from "@/lib/types/domain";

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function StepService() {
  const {
    bootstrap,
    theme,
    selectedService,
    selectedAddonIds,
    selectService,
    toggleAddon,
    nextStep,
    showError,
  } = useBooking();

  const bookableCategories = useMemo(
    () =>
      bootstrap.categories.filter(
        (c) => c.servicios.some((s) => !s.redirigeWhatsapp)
      ),
    [bootstrap.categories]
  );

  const whatsappServices = useMemo(
    () =>
      bootstrap.categories
        .flatMap((c) => c.servicios)
        .filter((s) => s.redirigeWhatsapp),
    [bootstrap.categories]
  );

  const [activeCatId, setActiveCatId] = useState<string>(() => {
    if (selectedService) return selectedService.categoriaId;
    return bookableCategories[0]?.id ?? "";
  });

  const activeCategory =
    bookableCategories.find((c) => c.id === activeCatId) ?? bookableCategories[0];

  const availableAddons = useMemo(
    () =>
      selectedService
        ? bootstrap.addons.filter((a) => a.id !== selectedService.id)
        : [],
    [bootstrap.addons, selectedService]
  );

  function handleSelectCard(svc: ServiceDTO) {
    selectService(svc);
  }

  function handleContinue() {
    if (!selectedService) {
      showError("Selecciona un servicio para continuar.");
      return;
    }
    nextStep();
  }

  return (
    <div className="space-y-7">
      <header className={`pb-5 border-b ${theme.border} space-y-2`}>
        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Paso 01 · Servicio
        </p>
        <h1 className={`${theme.titleFont} text-[clamp(1.9rem,4vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>ELIGE TU</span> <span className="text-stroke-ivory">EXPERIENCIA</span>
            </>
          ) : (
            <>
              Elige tu <span className="italic text-[#57534E]">experiencia</span>
            </>
          )}
        </h1>
        <p className={`text-sm leading-relaxed max-w-xl ${theme.muted}`}>
          Selecciona el servicio principal. Al elegirlo calcularemos los horarios exactos según su duración real.
        </p>
      </header>

      {/* Tabs de categorías */}
      {bookableCategories.length > 1 && (
        <div
          role="tablist"
          aria-label="Categorías de servicio"
          className="flex flex-wrap gap-2"
        >
          {bookableCategories.map((cat) => {
            const isActive = cat.id === activeCategory?.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCatId(cat.id)}
                className={`px-4 py-2 text-xs font-medium transition-colors ${theme.radiusBtn} border ${
                  isActive
                    ? theme.isDark
                      ? "bg-[#F6F0EA] border-[#F6F0EA] text-[#0A0807]"
                      : "bg-[#111111] border-[#111111] text-white"
                    : theme.isDark
                      ? "bg-[#14100E] border-[#F6F0EA]/16 text-[#E7D4C7] hover:border-[#E89B75]"
                      : "bg-white border-[#111111]/20 text-[#57534E] hover:border-[#111111] hover:text-[#111111]"
                }`}
              >
                {cat.nombre}
              </button>
            );
          })}
        </div>
      )}

      {/* Grid de servicios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(activeCategory?.servicios ?? [])
          .filter((s) => !s.redirigeWhatsapp)
          .map((svc) => {
            const isSelected = selectedService?.id === svc.id;
            return (
              <button
                key={svc.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectCard(svc)}
                className={`text-left p-5 sm:p-6 border transition-all flex flex-col justify-between gap-4 ${theme.radiusCard} ${
                  isSelected
                    ? theme.cardActive
                    : `${theme.card} ${
                        theme.isDark ? "hover:border-[#E89B75]/60" : "hover:border-[#111111]"
                      }`
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className={`text-base font-semibold leading-snug ${theme.ink}`}>
                        {svc.nombre}
                      </h3>
                      <p className={`inline-flex items-center gap-1.5 font-mono text-xs ${theme.muted}`}>
                        <Clock className="w-3.5 h-3.5" />
                        {formatDuration(svc.duracionMinutos)} ·{" "}
                        {svc.disponibleDomicilio ? "Estudio y domicilio" : "Solo en estudio"}
                      </p>
                    </div>
                    <span className={`font-mono text-xl font-semibold tabular-nums shrink-0 ${theme.accentText}`}>
                      ${svc.precioTotal}
                    </span>
                  </div>

                  {svc.descripcion && (
                    <p className={`text-xs leading-relaxed ${theme.muted}`}>
                      {svc.descripcion}
                    </p>
                  )}

                  {svc.incluye.length > 0 && (
                    <ul className={`space-y-1.5 pt-3 border-t ${theme.border}`}>
                      {svc.incluye.map((item, i) => (
                        <li key={i} className={`flex items-start gap-2 text-xs ${theme.muted}`}>
                          <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${theme.accentText}`} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className={`font-mono text-[11px] uppercase tracking-[0.12em] ${isSelected ? theme.accentText : theme.muted}`}>
                    {isSelected ? "Seleccionado" : "Elegir servicio"}
                  </span>
                  <span
                    className={`w-6 h-6 flex items-center justify-center border ${theme.radiusBtn} ${
                      isSelected
                        ? theme.accentBg + " border-transparent"
                        : theme.border
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>
              </button>
            );
          })}
      </div>

      {/* Complementos opcionales (ej. Peinado +$35 en Fer Herrera) */}
      {selectedService && availableAddons.length > 0 && (
        <div className="space-y-3">
          <p className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.muted}`}>
            Complementos opcionales
          </p>
          <div className="space-y-2.5">
            {availableAddons.map((addon) => {
              const checked = selectedAddonIds.includes(addon.id);
              return (
                <button
                  key={addon.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleAddon(addon.id)}
                  className={`w-full p-4 border text-left flex items-center justify-between gap-4 transition-colors ${theme.radiusControl} ${
                    checked ? theme.cardActive : theme.card
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-5 h-5 flex items-center justify-center border rounded-md shrink-0 ${
                        checked ? theme.accentBg + " border-transparent" : theme.border
                      }`}
                    >
                      {checked ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 opacity-60" />}
                    </span>
                    <div>
                      <p className={`text-sm font-medium ${theme.ink}`}>
                        Agregar {addon.nombre}
                      </p>
                      <p className={`text-xs ${theme.muted}`}>
                        +{formatDuration(addon.duracionMinutos)} adicionales
                      </p>
                    </div>
                  </div>
                  <span className={`font-mono text-sm font-medium tabular-nums shrink-0 ${theme.accentText}`}>
                    +${addon.precioTotal} USD
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Servicios especiales por WhatsApp */}
      {whatsappServices.length > 0 && (
        <div className={`pt-4 border-t ${theme.border} flex flex-wrap items-center justify-between gap-3`}>
          <p className={`text-xs ${theme.muted}`}>
            ¿Buscas cotización personalizada para campañas o eventos especiales?
          </p>
          <div className="flex flex-wrap gap-2">
            {whatsappServices.map((ws) => (
              <a
                key={ws.id}
                href={`https://wa.me/${bootstrap.tenant.telefonoWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Hola ${bootstrap.tenant.nombre}, me interesa cotizar ${ws.nombre}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-4 py-2 border text-xs font-medium ${theme.radiusBtn} ${theme.border} ${theme.ink}`}
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                {ws.nombre}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedService}
          className={`${theme.primaryBtn} w-full sm:w-auto inline-flex items-center justify-center gap-2`}
        >
          <span>Continuar a ubicación</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
