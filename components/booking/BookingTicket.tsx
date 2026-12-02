"use client";

import { useBooking } from "./BookingContext";
import { formatDateLongEs } from "@/lib/utils/timezone";

const LOCATION_LABELS: Record<string, string> = {
  studio: "En estudio",
  home: "A domicilio",
  outOfCity: "Fuera de la ciudad",
};

export function BookingTicket() {
  const {
    bootstrap,
    theme,
    currentStep,
    selectedService,
    selectedAddons,
    totalPrice,
    totalDurationMinutes,
    location,
    dateTime,
    personalInfo,
    goToStep,
  } = useBooking();

  const deposit = Number((totalPrice * 0.5).toFixed(2));
  const hours = Math.floor(totalDurationMinutes / 60);
  const mins = totalDurationMinutes % 60;
  const durationLabel =
    hours > 0 ? `${hours}h${mins > 0 ? ` ${mins}m` : ""}` : `${mins} min`;

  return (
    <div className={`${theme.cardMuted} ${theme.radiusCard} overflow-hidden`}>
      <div className={`px-5 py-4 border-b ${theme.border} flex items-center justify-between`}>
        <div>
          <p className={`font-mono text-[11px] uppercase tracking-[0.16em] ${theme.accentText}`}>
            Tu reserva
          </p>
          {personalInfo.name.trim() && (
            <p className={`text-xs mt-0.5 ${theme.muted}`}>
              A nombre de <span className={`font-medium ${theme.ink}`}>{personalInfo.name.split(" ")[0]}</span>
            </p>
          )}
        </div>
        <span className={`font-mono text-xs tabular-nums ${theme.muted}`}>
          {Math.min(currentStep + 1, 5)}/5
        </span>
      </div>

      <div className="px-5 py-5 space-y-4">
        {!selectedService ? (
          <div className="py-2 space-y-1">
            <p className={`text-sm font-medium ${theme.ink}`}>Resumen de tu cita</p>
            <p className={`text-xs leading-relaxed ${theme.muted}`}>
              Selecciona un servicio para ver el detalle, duración y anticipo.
            </p>
          </div>
        ) : (
          <dl className="space-y-3.5 text-sm">
            <div className={`pb-3 border-b ${theme.border} flex items-start justify-between gap-3`}>
              <dt className={`text-xs ${theme.muted}`}>Servicio</dt>
              <dd className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <span className={`font-medium ${theme.ink}`}>{selectedService.nombre}</span>
                  {currentStep > 0 && currentStep < 5 && (
                    <button
                      type="button"
                      onClick={() => goToStep(0)}
                      className={`text-xs underline ${theme.muted} hover:${theme.ink}`}
                    >
                      Editar
                    </button>
                  )}
                </div>
                {selectedAddons.length > 0 && (
                  <p className={`text-xs mt-0.5 ${theme.accentText}`}>
                    + {selectedAddons.map((a) => a.nombre).join(", ")}
                  </p>
                )}
                <p className={`font-mono text-xs mt-0.5 ${theme.muted}`}>{durationLabel}</p>
              </dd>
            </div>

            {currentStep >= 1 && (
              <div className={`pb-3 border-b ${theme.border} flex items-start justify-between gap-3`}>
                <dt className={`text-xs ${theme.muted}`}>Modalidad</dt>
                <dd className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <span className={`font-medium ${theme.ink}`}>
                      {LOCATION_LABELS[location.type]}
                    </span>
                    {currentStep > 1 && currentStep < 5 && (
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className={`text-xs underline ${theme.muted} hover:${theme.ink}`}
                      >
                        Editar
                      </button>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 line-clamp-2 ${theme.muted}`}>
                    {location.type === "studio"
                      ? bootstrap.tenant.ubicacionEstudio
                      : location.address || "Dirección por definir"}
                  </p>
                </dd>
              </div>
            )}

            {dateTime && (
              <div className="flex items-start justify-between gap-3">
                <dt className={`text-xs ${theme.muted}`}>Fecha y hora</dt>
                <dd className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <span className={`font-medium ${theme.ink}`}>
                      {formatDateLongEs(dateTime.dateStr, bootstrap.tenant.zonaHoraria)}
                    </span>
                    {currentStep > 2 && currentStep < 5 && (
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className={`text-xs underline ${theme.muted} hover:${theme.ink}`}
                      >
                        Editar
                      </button>
                    )}
                  </div>
                  <p className={`font-mono text-xs mt-0.5 tabular-nums ${theme.accentText}`}>
                    {dateTime.timeSlot} – {dateTime.endTime}
                  </p>
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>

      {selectedService && (
        <div className={`px-5 py-4 border-t ${theme.border} space-y-1.5`}>
          <div className="flex items-baseline justify-between">
            <span className={`font-mono text-xs uppercase tracking-[0.14em] ${theme.muted}`}>
              Total
            </span>
            <span className={`font-mono text-2xl font-semibold tabular-nums ${theme.ink}`}>
              ${totalPrice} USD
            </span>
          </div>
          <p className={`text-xs ${theme.muted}`}>
            Anticipo del 50% (<span className={`font-mono ${theme.accentText}`}>${deposit} USD</span>) para reservar tu fecha.
          </p>
        </div>
      )}
    </div>
  );
}
