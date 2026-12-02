"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isBefore,
  startOfDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import { useBooking } from "../BookingContext";
import { formatDateLongEs } from "@/lib/utils/timezone";
import type { AvailabilitySlot } from "@/lib/types/domain";

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function groupSlots(slots: AvailabilitySlot[]) {
  const morning = slots.filter((s) => Number.parseInt(s.time.split(":")[0], 10) < 12);
  const afternoon = slots.filter((s) => {
    const h = Number.parseInt(s.time.split(":")[0], 10);
    return h >= 12 && h < 17;
  });
  const evening = slots.filter((s) => Number.parseInt(s.time.split(":")[0], 10) >= 17);

  return [
    { key: "morning", label: "Mañana", items: morning },
    { key: "afternoon", label: "Tarde", items: afternoon },
    { key: "evening", label: "Noche", items: evening },
  ].filter((g) => g.items.length > 0);
}

export function StepDateTime() {
  const {
    bootstrap,
    theme,
    selectedService,
    selectedAddonIds,
    dateTime,
    setDateTime,
    prevStep,
    nextStep,
    showError,
  } = useBooking();

  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDateStr, setSelectedDateStr] = useState<string>(dateTime?.dateStr ?? "");
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(false);

  const today = useMemo(() => startOfDay(new Date()), []);
  const activeDaysSet = useMemo(
    () => new Set(bootstrap.workingDays),
    [bootstrap.workingDays]
  );

  // Construir días del mes actual con padding Lunes -> Domingo
  const calendarCells = useMemo(() => {
    const first = startOfMonth(viewMonth);
    const last = endOfMonth(viewMonth);
    const days = eachDayOfInterval({ start: first, end: last });
    const leadingBlanks = (first.getDay() + 6) % 7; // Lunes = 0
    return [...Array(leadingBlanks).fill(null), ...days] as (Date | null)[];
  }, [viewMonth]);

  useEffect(() => {
    if (!selectedDateStr || !selectedService) return;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          date: selectedDateStr,
          serviceId: selectedService!.id,
        });
        if (selectedAddonIds.length > 0) {
          params.set("addons", selectedAddonIds.join(","));
        }
        const res = await fetch(
          `/api/tenant/${bootstrap.tenant.slug}/availability?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Error cargando horarios");
        const data = await res.json();
        setSlots(data.slots ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          showError("No se pudo consultar la disponibilidad. Intenta nuevamente.");
          setSlots([]);
        }
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [selectedDateStr, selectedService, selectedAddonIds, bootstrap.tenant.slug, showError]);

  const grouped = useMemo(() => groupSlots(slots), [slots]);
  const availableCount = slots.filter((s) => s.available).length;

  function handleContinue() {
    if (!dateTime) {
      showError("Selecciona una fecha y un horario disponible.");
      return;
    }
    nextStep();
  }

  return (
    <div className="space-y-7">
      <header className={`pb-5 border-b ${theme.border} space-y-2`}>
        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Paso 03 · Fecha y Hora
        </p>
        <h1 className={`${theme.titleFont} text-[clamp(1.9rem,4vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>¿CUÁNDO TE</span> <span className="text-stroke-ivory">GUSTARÍA?</span>
            </>
          ) : (
            <>
              ¿Cuándo te <span className="italic text-[#57534E]">gustaría?</span>
            </>
          )}
        </h1>
        <p className={`text-sm ${theme.muted}`}>
          Los horarios mostrados ya contemplan la duración completa de tu servicio y zona horaria{" "}
          <span className="font-mono">{bootstrap.tenant.zonaHoraria}</span>.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-6 items-start">
        {/* Calendario limpio sin conflictos de estilos */}
        <div className={`p-4 sm:p-5 ${theme.card} ${theme.radiusCard}`}>
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              aria-label="Mes anterior"
              className={`p-2 border ${theme.border} ${theme.radiusControl} ${theme.muted} hover:${theme.ink}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className={`text-sm font-semibold capitalize ${theme.ink}`}>
              {format(viewMonth, "MMMM yyyy", { locale: es })}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              aria-label="Mes siguiente"
              className={`p-2 border ${theme.border} ${theme.radiusControl} ${theme.muted} hover:${theme.ink}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className={`font-mono text-[11px] uppercase py-1 ${theme.muted}`}>
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <div key={`blank-${idx}`} />;
              const dateStr = format(day, "yyyy-MM-dd");
              const isPast = isBefore(day, today);
              const isClosed = !activeDaysSet.has(day.getDay());
              const disabled = isPast || isClosed;
              const isSelected = selectedDateStr === dateStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setSelectedDateStr(dateStr);
                    setDateTime(null);
                  }}
                  className={`h-9 w-full font-mono text-xs tabular-nums transition-colors ${theme.radiusControl} ${
                    isSelected
                      ? theme.isDark
                        ? "bg-[#E89B75] text-[#0A0807] font-bold"
                        : "bg-[#111111] text-white font-bold"
                      : disabled
                        ? "opacity-25 cursor-not-allowed"
                        : theme.isDark
                          ? "text-[#F6F0EA] hover:bg-[#1C1512] border border-transparent hover:border-[#E89B75]/50"
                          : "text-[#111111] hover:bg-[#F7F6F3]"
                  }`}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>

          <p className={`mt-4 pt-3 border-t ${theme.border} text-[11px] text-center ${theme.muted}`}>
            Días atenuados no tienen atención · Horario Ecuador (GMT-5)
          </p>
        </div>

        {/* Panel de slots */}
        <div className={`p-5 sm:p-6 min-h-[300px] ${theme.card} ${theme.radiusCard}`}>
          {!selectedDateStr ? (
            <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-center space-y-2">
              <CalendarIcon className={`w-6 h-6 ${theme.accentText}`} />
              <p className={`text-base font-medium ${theme.ink}`}>Elige una fecha</p>
              <p className={`text-xs max-w-xs ${theme.muted}`}>
                Selecciona un día disponible en el calendario para consultar los horarios abiertos.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className={`pb-3.5 border-b ${theme.border} flex items-baseline justify-between gap-2`}>
                <div>
                  <p className={`font-mono text-[11px] uppercase tracking-[0.14em] ${theme.muted}`}>
                    Horarios disponibles
                  </p>
                  <p className={`text-lg font-semibold mt-0.5 capitalize ${theme.ink}`}>
                    {formatDateLongEs(selectedDateStr, bootstrap.tenant.zonaHoraria)}
                  </p>
                </div>
                {!loading && (
                  <span className={`font-mono text-xs ${theme.accentText}`}>
                    {availableCount} {availableCount === 1 ? "libre" : "libres"}
                  </span>
                )}
              </div>

              {loading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-11 animate-pulse ${theme.radiusControl} ${
                        theme.isDark ? "bg-[#1C1512]" : "bg-[#F7F6F3]"
                      }`}
                    />
                  ))}
                </div>
              ) : availableCount === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className={`text-sm font-medium ${theme.ink}`}>
                    No quedan cupos disponibles para esta fecha.
                  </p>
                  <p className={`text-xs ${theme.muted}`}>
                    Prueba otro día o escríbenos para verificar cupos extraordinarios.
                  </p>
                  <a
                    href={`https://wa.me/${bootstrap.tenant.telefonoWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                      `Hola ${bootstrap.tenant.nombre}, quiero consultar cupo especial para el ${selectedDateStr}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${theme.secondaryBtn} inline-flex items-center gap-2`}
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-500" />
                    Consultar por WhatsApp
                  </a>
                </div>
              ) : (
                <div className="space-y-5">
                  {grouped.map((group) => (
                    <div key={group.key} className="space-y-2">
                      <p className={`font-mono text-[11px] uppercase tracking-[0.14em] ${theme.muted}`}>
                        {group.label}
                      </p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {group.items.map((slot) => {
                          const isSelected =
                            dateTime?.dateStr === selectedDateStr &&
                            dateTime?.timeSlot === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              aria-pressed={isSelected}
                              onClick={() =>
                                setDateTime({
                                  dateStr: selectedDateStr,
                                  timeSlot: slot.time,
                                  endTime: slot.endTime,
                                })
                              }
                              className={`h-11 font-mono text-xs font-medium tabular-nums border transition-colors ${theme.radiusControl} ${
                                isSelected
                                  ? theme.isDark
                                    ? "bg-[#E89B75] border-[#E89B75] text-[#0A0807] font-semibold"
                                    : "bg-[#111111] border-[#111111] text-white font-semibold"
                                  : slot.available
                                    ? theme.isDark
                                      ? "bg-[#0A0807] border-[#F6F0EA]/18 text-[#F6F0EA] hover:border-[#E89B75]"
                                      : "bg-white border-[#111111]/20 text-[#111111] hover:border-[#111111]"
                                    : "opacity-30 line-through cursor-not-allowed border-transparent"
                              }`}
                            >
                              {slot.time}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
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
          type="button"
          onClick={handleContinue}
          disabled={!dateTime}
          className={`${theme.primaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          Continuar a tus datos
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
