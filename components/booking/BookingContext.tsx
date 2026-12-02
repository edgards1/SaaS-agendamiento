"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  LocationType,
  ServiceDTO,
  TenantPublicBootstrap,
} from "@/lib/types/domain";
import { getBookingTheme, type BookingThemeTokens } from "./theme";

export interface PersonalInfoState {
  name: string;
  email: string;
  phone: string;
  documentId: string;
  notes: string;
}

export interface LocationState {
  type: LocationType;
  address: string;
  reference: string;
  lat?: number;
  lng?: number;
}

export interface DateTimeState {
  dateStr: string; // YYYY-MM-DD (sin desfase timezone)
  timeSlot: string;
  endTime: string;
}

export interface BookingConfirmationState {
  appointmentId: string;
  trackingCode: string;
  estado: string;
  horaInicio: string;
  horaFin: string;
  servicioPrecio: number;
  montoPagado: number;
  percentage: 50 | 100;
  icsContent: string;
  whatsappUrl: string;
  notifications: {
    adminNotified: boolean;
    clientNotified: boolean;
    mode: "resend" | "fallback";
  };
}

interface BookingContextValue {
  bootstrap: TenantPublicBootstrap;
  theme: BookingThemeTokens;
  currentStep: number;
  direction: number;
  selectedService: ServiceDTO | null;
  selectedAddonIds: string[];
  selectedAddons: ServiceDTO[];
  totalPrice: number;
  totalDurationMinutes: number;
  location: LocationState;
  dateTime: DateTimeState | null;
  personalInfo: PersonalInfoState;
  trackingCode: string;
  confirmation: BookingConfirmationState | null;
  errorToast: string | null;
  showError: (msg: string) => void;
  clearError: () => void;
  selectService: (service: ServiceDTO) => void;
  toggleAddon: (addonId: string) => void;
  setLocation: (loc: LocationState) => void;
  setDateTime: (dt: DateTimeState | null) => void;
  setPersonalInfo: (info: PersonalInfoState) => void;
  setConfirmation: (conf: BookingConfirmationState) => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  reset: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

function generateTrackingCode(slug: string, name: string): string {
  const prefix = slug.slice(0, 2).toUpperCase() || "AG";
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  const initials = name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return `${prefix}-${code}${initials ? `-${initials}` : ""}`;
}

const INITIAL_PERSONAL: PersonalInfoState = {
  name: "",
  email: "",
  phone: "",
  documentId: "",
  notes: "",
};

const INITIAL_LOCATION: LocationState = {
  type: "studio",
  address: "",
  reference: "",
};

export function BookingProvider({
  bootstrap,
  preselectedServiceId,
  children,
}: {
  bootstrap: TenantPublicBootstrap;
  preselectedServiceId?: string;
  children: ReactNode;
}) {
  const storageKey = `agendamiento_draft_${bootstrap.tenant.slug}`;
  const theme = useMemo(
    () => getBookingTheme(bootstrap.tenant.tema),
    [bootstrap.tenant.tema]
  );

  const allServices = useMemo(
    () => bootstrap.categories.flatMap((c) => c.servicios),
    [bootstrap.categories]
  );

  const preselected = useMemo(
    () =>
      preselectedServiceId
        ? allServices.find((s) => s.id === preselectedServiceId) ?? null
        : null,
    [allServices, preselectedServiceId]
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedService, setSelectedService] = useState<ServiceDTO | null>(preselected);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [location, setLocationState] = useState<LocationState>(INITIAL_LOCATION);
  const [dateTime, setDateTimeState] = useState<DateTimeState | null>(null);
  const [personalInfo, setPersonalInfoState] = useState<PersonalInfoState>(INITIAL_PERSONAL);
  const [trackingCode, setTrackingCode] = useState<string>(() =>
    generateTrackingCode(bootstrap.tenant.slug, "")
  );
  const [confirmation, setConfirmationState] = useState<BookingConfirmationState | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const hydratedRef = useRef(false);
  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;

  // Hidratar borrador desde sessionStorage (resiste cambio a app bancaria en móvil)
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const savedRaw = window.sessionStorage.getItem(storageKey);
      if (!savedRaw) return;
      const saved = JSON.parse(savedRaw);
      if (!preselected && saved.serviceId) {
        const found = allServices.find((s) => s.id === saved.serviceId);
        if (found) setSelectedService(found);
      }
      if (Array.isArray(saved.addonIds)) setSelectedAddonIds(saved.addonIds);
      if (saved.location) setLocationState(saved.location);
      if (saved.dateTime) setDateTimeState(saved.dateTime);
      if (saved.personalInfo) setPersonalInfoState({ ...INITIAL_PERSONAL, ...saved.personalInfo });
      if (typeof saved.trackingCode === "string" && saved.trackingCode) {
        setTrackingCode(saved.trackingCode);
      }
    } catch {
      // Ignorar errores de sessionStorage
    }
  }, [storageKey, preselected, allServices]);

  // Guardar borrador automáticamente
  useEffect(() => {
    if (!hydratedRef.current || confirmation) return;
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          serviceId: selectedService?.id ?? null,
          addonIds: selectedAddonIds,
          location,
          dateTime,
          personalInfo,
          trackingCode,
        })
      );
    } catch {
      // noop
    }
  }, [
    storageKey,
    selectedService,
    selectedAddonIds,
    location,
    dateTime,
    personalInfo,
    trackingCode,
    confirmation,
  ]);

  const showError = useCallback((msg: string) => {
    setErrorToast(msg);
  }, []);

  const clearError = useCallback(() => {
    setErrorToast(null);
  }, []);

  useEffect(() => {
    if (!errorToast) return;
    const id = window.setTimeout(() => setErrorToast(null), 5000);
    return () => window.clearTimeout(id);
  }, [errorToast]);

  const selectedAddons = useMemo(
    () =>
      bootstrap.addons.filter(
        (a) => selectedAddonIds.includes(a.id) && a.id !== selectedService?.id
      ),
    [bootstrap.addons, selectedAddonIds, selectedService]
  );

  const totalPrice = useMemo(() => {
    if (!selectedService) return 0;
    const addonsPrice = selectedAddons.reduce((sum, a) => sum + a.precioTotal, 0);
    return Number((selectedService.precioTotal + addonsPrice).toFixed(2));
  }, [selectedService, selectedAddons]);

  const totalDurationMinutes = useMemo(() => {
    if (!selectedService) return 0;
    const addonsMin = selectedAddons.reduce((sum, a) => sum + a.duracionMinutos, 0);
    return selectedService.duracionMinutos + addonsMin;
  }, [selectedService, selectedAddons]);

  const selectService = useCallback((service: ServiceDTO) => {
    setSelectedService(service);
    setSelectedAddonIds((prev) => prev.filter((id) => id !== service.id));
    if (!service.disponibleDomicilio) {
      setLocationState((prev) =>
        prev.type === "home" ? INITIAL_LOCATION : prev
      );
    }
    // Al cambiar servicio (y duración), resetear horario para revalidar disponibilidad real
    setDateTimeState(null);
  }, []);

  const toggleAddon = useCallback((addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
    setDateTimeState(null);
  }, []);

  const nextStep = useCallback(() => {
    setErrorToast(null);
    setDirection(1);
    setCurrentStep((s) => Math.min(s + 1, 5));
  }, []);

  const prevStep = useCallback(() => {
    setErrorToast(null);
    setDirection(-1);
    setCurrentStep((s) => Math.max(s - 1, 0));
  }, []);

  const goToStep = useCallback((step: number) => {
    setErrorToast(null);
    const target = Math.max(0, Math.min(step, 5));
    setDirection(target >= currentStepRef.current ? 1 : -1);
    setCurrentStep(target);
  }, []);

  const setConfirmation = useCallback(
    (conf: BookingConfirmationState) => {
      setConfirmationState(conf);
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // noop
      }
      setDirection(1);
      setCurrentStep(5);
    },
    [storageKey]
  );

  const reset = useCallback(() => {
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // noop
    }
    setDirection(-1);
    setCurrentStep(0);
    setSelectedService(null);
    setSelectedAddonIds([]);
    setLocationState(INITIAL_LOCATION);
    setDateTimeState(null);
    setPersonalInfoState(INITIAL_PERSONAL);
    setTrackingCode(generateTrackingCode(bootstrap.tenant.slug, ""));
    setConfirmationState(null);
    setErrorToast(null);
  }, [storageKey, bootstrap.tenant.slug]);

  return (
    <BookingContext.Provider
      value={{
        bootstrap,
        theme,
        currentStep,
        direction,
        selectedService,
        selectedAddonIds,
        selectedAddons,
        totalPrice,
        totalDurationMinutes,
        location,
        dateTime,
        personalInfo,
        trackingCode,
        confirmation,
        errorToast,
        showError,
        clearError,
        selectService,
        toggleAddon,
        setLocation: setLocationState,
        setDateTime: setDateTimeState,
        setPersonalInfo: setPersonalInfoState,
        setConfirmation,
        nextStep,
        prevStep,
        goToStep,
        reset,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBooking debe usarse dentro de BookingProvider");
  return ctx;
}
