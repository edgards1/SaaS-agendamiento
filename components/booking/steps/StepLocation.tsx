"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Crosshair,
  Home,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";
import { useBooking } from "../BookingContext";
import type { LocationType } from "@/lib/types/domain";

const LocationMapPicker = dynamic(
  () => import("../LocationMapPicker").then((m) => m.LocationMapPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-60 w-full flex items-center justify-center text-xs opacity-60">
        Cargando mapa interactivo...
      </div>
    ),
  }
);

interface SearchResult {
  lat: string;
  lon: string;
  display_name: string;
}

const OPTIONS: { value: LocationType; label: string; desc: string }[] = [
  { value: "studio", label: "En estudio", desc: "Sin recargo de traslado" },
  { value: "home", label: "A domicilio", desc: "Casa, hotel o locación del evento" },
  { value: "outOfCity", label: "Fuera de la ciudad", desc: "Recargo según distancia" },
];

export function StepLocation() {
  const {
    bootstrap,
    theme,
    selectedService,
    location,
    setLocation,
    prevStep,
    nextStep,
    showError,
  } = useBooking();

  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const canHome = selectedService?.disponibleDomicilio ?? true;
  const needsAddress = location.type === "home" || location.type === "outOfCity";

  const searchAddress = useCallback(async (q: string) => {
    if (q.trim().length < 3) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&addressdetails=1&accept-language=es`,
        { headers: { "User-Agent": "AgendamientoSaaS/1.0" } }
      );
      if (res.ok) {
        setResults(await res.json());
      }
    } catch {
      // noop
    } finally {
      setSearching(false);
    }
  }, []);

  function handleAddressChange(val: string) {
    setLocation({ ...location, address: val });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchAddress(val), 400);
  }

  function handleGeolocate() {
    if (!navigator.geolocation) {
      showError("Tu navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`,
            { headers: { "User-Agent": "AgendamientoSaaS/1.0" } }
          );
          const data = res.ok ? await res.json() : null;
          setLocation({
            ...location,
            lat,
            lng,
            address: data?.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          });
        } catch {
          setLocation({ ...location, lat, lng, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showError("No pudimos obtener tu ubicación. Escribe tu dirección manualmente.");
      },
      { timeout: 8000 }
    );
  }

  function handleContinue() {
    if (location.type === "home" && !canHome) {
      showError("Este servicio se realiza únicamente en estudio.");
      return;
    }
    if (needsAddress && location.address.trim().length < 3) {
      showError("Ingresa tu dirección o marca un punto en el mapa.");
      return;
    }
    nextStep();
  }

  return (
    <div className="space-y-7">
      <header className={`pb-5 border-b ${theme.border} space-y-2`}>
        <p className={`font-mono text-xs uppercase tracking-[0.16em] ${theme.accentText}`}>
          Paso 02 · Modalidad
        </p>
        <h1 className={`${theme.titleFont} text-[clamp(1.9rem,4vw,3.1rem)] leading-[0.98] ${theme.ink}`}>
          {theme.isDark ? (
            <>
              <span>¿DÓNDE TE</span> <span className="text-stroke-ivory">ATENDEMOS?</span>
            </>
          ) : (
            <>
              ¿Dónde te <span className="italic text-[#57534E]">atendemos?</span>
            </>
          )}
        </h1>
        <p className={`text-sm ${theme.muted}`}>
          Elige si deseas asistir al estudio o coordinar traslado a tu domicilio o evento.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {OPTIONS.map((opt) => {
          const disabled = opt.value === "home" && !canHome;
          const active = location.type === opt.value;
          const Icon =
            opt.value === "studio" ? Building2 : opt.value === "home" ? Home : MapPin;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() =>
                setLocation({
                  ...location,
                  type: opt.value,
                  address: opt.value === "studio" ? "" : location.address,
                })
              }
              className={`p-4 sm:p-5 border text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${theme.radiusCard} ${
                active ? theme.cardActive : theme.card
              }`}
            >
              <Icon className={`w-4 h-4 mb-2.5 ${active ? theme.accentText : theme.muted}`} />
              <p className={`text-sm font-semibold ${theme.ink}`}>{opt.label}</p>
              <p className={`text-xs mt-1 ${theme.muted}`}>{opt.desc}</p>
              {disabled && (
                <span className={`inline-block mt-2 font-mono text-[11px] ${theme.accentText}`}>
                  Solo en estudio
                </span>
              )}
            </button>
          );
        })}
      </div>

      {location.type === "studio" ? (
        <div className={`p-5 sm:p-6 ${theme.cardMuted} ${theme.radiusCard} space-y-1.5`}>
          <p className={`font-semibold text-base ${theme.ink}`}>
            {bootstrap.tenant.nombre}
          </p>
          <p className={`text-sm ${theme.accentText}`}>
            {bootstrap.tenant.ubicacionEstudio}
          </p>
          <p className={`text-xs leading-relaxed pt-1 ${theme.muted}`}>
            Recibirás las indicaciones exactas de llegada en tu correo y WhatsApp de confirmación. Sin recargos adicionales.
          </p>
        </div>
      ) : (
        <div className={`p-5 sm:p-6 space-y-5 ${theme.card} ${theme.radiusCard}`}>
          {location.type === "outOfCity" && (
            <p className={`text-xs p-3 border-l-2 ${theme.isDark ? "border-[#E89B75] bg-[#0A0807]" : "border-[#111111] bg-[#F7F6F3]"} ${theme.muted}`}>
              El traslado fuera de la ciudad tiene un costo adicional según distancia que confirmaremos contigo antes de aprobar tu reserva.
            </p>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="booking-addr" className={`text-xs font-medium ${theme.ink}`}>
                Dirección o sector *
              </label>
              <button
                type="button"
                onClick={handleGeolocate}
                disabled={locating}
                className={`inline-flex items-center gap-1.5 text-xs underline ${theme.accentText} disabled:opacity-50`}
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
                Usar mi ubicación actual
              </button>
            </div>

            <div className="relative">
              <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${theme.muted}`} />
              <input
                id="booking-addr"
                type="text"
                value={location.address}
                onChange={(e) => handleAddressChange(e.target.value)}
                placeholder="Ej. Samborondón, Urdesa, Puerto Santa Ana o dirección exacta"
                className={`${theme.input} pl-10 pr-10`}
              />
              {searching && (
                <Loader2 className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin ${theme.accentText}`} />
              )}
            </div>

            {results.length > 0 && (
              <ul className={`border divide-y overflow-hidden ${theme.card} ${theme.radiusControl} ${theme.isDark ? "divide-[#F6F0EA]/10" : "divide-[#111111]/10"}`}>
                {results.map((r, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => {
                        setLocation({
                          ...location,
                          lat: Number.parseFloat(r.lat),
                          lng: Number.parseFloat(r.lon),
                          address: r.display_name,
                        });
                        setResults([]);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs transition-colors ${theme.ink} ${
                        theme.isDark ? "hover:bg-[#1C1512]" : "hover:bg-[#F7F6F3]"
                      }`}
                    >
                      {r.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-1.5">
            <div className={`overflow-hidden border ${theme.border} ${theme.radiusControl}`}>
              <LocationMapPicker
                position={
                  location.lat != null && location.lng != null
                    ? { lat: location.lat, lng: location.lng }
                    : null
                }
                accentColor={bootstrap.tenant.colorPrimario}
                onPositionChange={(pos, addr) =>
                  setLocation({ ...location, lat: pos.lat, lng: pos.lng, address: addr })
                }
              />
            </div>
            <p className={`text-xs ${theme.muted}`}>
              Haz clic en el mapa o arrastra el marcador para ajustar el punto exacto.
            </p>
          </div>

          <div>
            <label htmlFor="booking-ref" className={`block text-xs font-medium mb-1.5 ${theme.ink}`}>
              Referencia / Urbanización / Hotel (opcional)
            </label>
            <input
              id="booking-ref"
              type="text"
              value={location.reference}
              onChange={(e) => setLocation({ ...location, reference: e.target.value })}
              placeholder="Ej. Garita principal, etapa 2, torre B"
              className={theme.input}
            />
          </div>
        </div>
      )}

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
          className={`${theme.primaryBtn} flex-1 inline-flex items-center justify-center gap-2`}
        >
          Continuar a fecha y hora
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
