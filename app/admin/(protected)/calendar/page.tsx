"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unplug,
  X,
} from "lucide-react";
import type { TenantConfig } from "@/lib/types/domain";

interface UpcomingEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
}

interface LiveCheckResult {
  ok: boolean;
  calendarSummary?: string;
  timeZone?: string;
  upcomingEvents?: UpcomingEvent[];
  error?: string;
}

interface CalendarStatusResponse {
  configured: boolean;
  connected: boolean;
  email: string | null;
  redirectUri: string;
  liveCheck: LiveCheckResult | null;
}

const CALENDAR_ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "El servidor aún no tiene configuradas las variables AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET.",
  access_denied:
    "Cancelaste la autorización en Google. Puedes intentarlo de nuevo en 1 clic cuando lo desees.",
  invalid_state:
    "La sesión de autorización expiró o no coincide con tu estudio. Intenta conectar nuevamente.",
  missing_code:
    "Google no devolvió el código de autorización. Vuelve a intentarlo.",
  oauth_failed:
    "No se pudo completar la vinculación con Google Calendar. Verifica la Redirect URI en Google Cloud Console e inténtalo nuevamente.",
};

function formatEventTime(isoOrDate: string): string {
  if (!isoOrDate) return "Sin horario";
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    return `${isoOrDate} (Todo el día)`;
  }
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function AdminCalendarContent() {
  const searchParams = useSearchParams();
  const [tenant, setTenant] = useState<TenantConfig | null>(null);
  const [status, setStatus] = useState<CalendarStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [testingLive, setTestingLive] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveCheckResult | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [showTechConfig, setShowTechConfig] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const [tenantRes, statusRes] = await Promise.all([
        fetch("/api/admin/tenant-config", { cache: "no-store" }),
        fetch("/api/auth/calendar/status", { cache: "no-store" }),
      ]);
      const tenantData = tenantRes.ok ? await tenantRes.json() : null;
      const statusData: CalendarStatusResponse | null = statusRes.ok
        ? await statusRes.json()
        : null;

      setTenant(tenantData?.tenant ?? null);
      setStatus(statusData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const queryConnected = searchParams.get("calendar_connected") === "1";
  const queryError = searchParams.get("calendar_error");

  const activeBanner =
    feedbackBanner ??
    (!bannerDismissed && queryConnected
      ? {
          type: "success" as const,
          text: "¡Google Calendar conectado correctamente! Tu disponibilidad y nuevas reservas ya están sincronizadas en tiempo real.",
        }
      : !bannerDismissed && queryError
        ? {
            type: "error" as const,
            text:
              CALENDAR_ERROR_MESSAGES[queryError] ||
              CALENDAR_ERROR_MESSAGES.oauth_failed,
          }
        : null);

  async function handleLiveTest() {
    setTestingLive(true);
    setLiveResult(null);
    try {
      const res = await fetch("/api/auth/calendar/status?live=1", {
        cache: "no-store",
      });
      if (!res.ok) {
        setLiveResult({
          ok: false,
          error: "No se pudo consultar el estado en vivo. Reintenta en unos segundos.",
        });
        return;
      }
      const data: CalendarStatusResponse = await res.json();
      setStatus(data);
      setLiveResult(
        data.liveCheck ?? {
          ok: false,
          error: "No se recibió respuesta de la prueba en vivo.",
        }
      );
    } catch {
      setLiveResult({
        ok: false,
        error: "Error de red al verificar Google Calendar.",
      });
    } finally {
      setTestingLive(false);
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true);
    try {
      const res = await fetch("/api/auth/calendar/disconnect", {
        method: "POST",
      });
      if (res.ok) {
        setLiveResult(null);
        setConfirmDisconnect(false);
        setStatus((prev) =>
          prev ? { ...prev, connected: false, email: null, liveCheck: null } : prev
        );
        setTenant((prev) =>
          prev
            ? { ...prev, googleConnected: false, googleCalendarEmail: null }
            : prev
        );
        setFeedbackBanner({
          type: "success",
          text: "Google Calendar desconectado. Puedes volver a vincular tu cuenta en 1 clic cuando lo necesites.",
        });
      } else {
        setFeedbackBanner({
          type: "error",
          text: "No se pudo desconectar la cuenta de Google Calendar.",
        });
      }
    } catch {
      setFeedbackBanner({
        type: "error",
        text: "Error de red al desconectar Google Calendar.",
      });
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleCopyRedirectUri() {
    if (!status?.redirectUri) return;
    try {
      await navigator.clipboard.writeText(status.redirectUri);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 2200);
    } catch {
      // Fallback silencioso si el navegador bloquea clipboard
    }
  }

  if (loading || !status) {
    return (
      <div className="flex items-center gap-2.5 text-sm text-[#E7D4C7]/65">
        <Loader2 className="w-4 h-4 animate-spin text-[#E89B75]" />
        Cargando estado de Google Calendar...
      </div>
    );
  }

  const connectedEmail = status.email || tenant?.googleCalendarEmail;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#E89B75]">
            Sincronización Externa
          </p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">
            Google Calendar &amp; Drive
          </h1>
          <p className="text-xs text-[#E7D4C7]/70 mt-1">
            Conexión segura aislada para{" "}
            <span className="text-[#F6F0EA] font-medium">
              {tenant?.nombre ?? "tu estudio"}
            </span>{" "}
            {tenant?.zonaHoraria ? (
              <span className="font-mono text-[#E7D4C7]/60">
                ({tenant.zonaHoraria})
              </span>
            ) : null}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-[11px] border ${
            status.connected
              ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
              : "border-[#E89B75]/35 bg-[#E89B75]/10 text-[#E89B75]"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status.connected ? "bg-emerald-400" : "bg-[#E89B75]"
            }`}
          />
          {status.connected ? "Conectado" : "Sin vincular"}
        </span>
      </div>

      {activeBanner && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3.5 flex items-start justify-between gap-3 text-xs leading-relaxed ${
            activeBanner.type === "success"
              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-400/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {activeBanner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span>{activeBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setBannerDismissed(true);
              setFeedbackBanner(null);
            }}
            aria-label="Cerrar notificación"
            className="text-current/70 hover:text-current p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tarjeta principal de conexión en 1 clic */}
      <section className="rounded-2xl border border-[#F6F0EA]/14 bg-[#14100E] p-6 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0A0807] border border-[#F6F0EA]/15 flex items-center justify-center shrink-0">
            {status.connected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Calendar className="w-5 h-5 text-[#E89B75]" />
            )}
          </div>
          <div className="space-y-1.5 flex-1">
            <h2 className="font-semibold text-lg text-[#F6F0EA]">
              {status.connected
                ? connectedEmail
                  ? `Sincronizado con ${connectedEmail}`
                  : "Cuenta de Google Calendar conectada"
                : "Conecta tu Google Calendar en un solo clic"}
            </h2>
            <p className="text-xs leading-relaxed text-[#E7D4C7]/75">
              Al vincular tu cuenta de Google, el SaaS bloquea automáticamente tus horarios
              ocupados en tiempo real, respalda los comprobantes de abono en tu Google Drive
              y crea el evento en tu calendario cada vez que apruebas una reserva.
            </p>
          </div>
        </div>

        {!status.configured && (
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Credenciales OAuth pendientes en el servidor</p>
              <p className="text-amber-200/80 mt-0.5">
                Define <code className="font-mono">AUTH_GOOGLE_ID</code> y{" "}
                <code className="font-mono">AUTH_GOOGLE_SECRET</code> en el entorno para
                habilitar la autorización con Google.
              </p>
            </div>
          </div>
        )}

        {status.connected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLiveTest}
                disabled={testingLive}
                className="editorial-btn-step inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold disabled:opacity-60"
              >
                {testingLive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {testingLive ? "Verificando en vivo..." : "Probar sincronización en vivo"}
              </button>

              <a
                href="/api/auth/calendar/connect?returnTo=/admin/calendar"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#F6F0EA]/20 text-xs font-medium text-[#F6F0EA] hover:border-[#E89B75] hover:text-[#E89B75] transition-colors"
              >
                Reconectar
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              {!confirmDisconnect ? (
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-rose-400/25 text-xs font-medium text-rose-300/90 hover:bg-rose-500/10 hover:border-rose-400/50 transition-colors"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  Desconectar
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-rose-400/40 bg-rose-500/10">
                  <span className="text-[11px] text-rose-200">¿Desconectar cuenta?</span>
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[11px] font-semibold hover:bg-rose-400 disabled:opacity-60"
                  >
                    {disconnecting ? "..." : "Sí, desconectar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnect(false)}
                    className="px-2 py-1 text-[11px] text-[#E7D4C7]/80 hover:text-[#F6F0EA]"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            {liveResult && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  liveResult.ok
                    ? "border-emerald-400/25 bg-[#0A0807]"
                    : "border-rose-400/30 bg-rose-500/10"
                }`}
              >
                {liveResult.ok ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        Conexión activa y verificada en tiempo real
                      </div>
                      <span className="font-mono text-[11px] text-[#E7D4C7]/65">
                        {liveResult.calendarSummary}
                        {liveResult.timeZone ? ` · ${liveResult.timeZone}` : ""}
                      </span>
                    </div>

                    <div className="border-t border-[#F6F0EA]/10 pt-3 space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#E89B75]">
                        Próximos eventos detectados (máx. 3)
                      </p>
                      {liveResult.upcomingEvents && liveResult.upcomingEvents.length > 0 ? (
                        <ul className="space-y-2">
                          {liveResult.upcomingEvents.map((ev) => (
                            <li
                              key={ev.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F6F0EA]/10 bg-[#14100E] px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-medium text-[#F6F0EA]">
                                {ev.summary}
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#E7D4C7]/70">
                                <Clock className="w-3 h-3 text-[#E89B75]" />
                                {formatEventTime(ev.start)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#E7D4C7]/65">
                          No hay eventos próximos en tu calendario principal. La sincronización está lista para recibir nuevas citas.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-start gap-2.5 text-xs text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Error en la prueba de sincronización</p>
                      <p className="text-rose-200/80 mt-0.5">{liveResult.error}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/api/auth/calendar/connect?returnTo=/admin/calendar"
              className="editorial-btn-step inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F6F0EA] text-[#0A0807] text-xs font-semibold"
            >
              <Calendar className="w-4 h-4" />
              Conectar Google Calendar ahora
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-[11px] text-[#E7D4C7]/60">
              Serás redirigida directamente a Google y volverás aquí automáticamente.
            </span>
          </div>
        )}
      </section>

      {/* Bloque discreto y colapsable con Redirect URI */}
      <section className="rounded-2xl border border-[#F6F0EA]/10 bg-[#14100E]/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechConfig((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F6F0EA]/5 transition-colors"
        >
          <div>
            <p className="text-xs font-medium text-[#E7D4C7]/90">
              Configuración técnica para Google Cloud Console
            </p>
            <p className="text-[11px] text-[#E7D4C7]/55 mt-0.5">
              Consulta o copia la Redirect URI autorizada de esta instancia
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#E7D4C7]/60 transition-transform ${
              showTechConfig ? "rotate-180" : ""
            }`}
          />
        </button>

        {showTechConfig && (
          <div className="px-5 pb-5 pt-2 border-t border-[#F6F0EA]/10 space-y-3">
            <p className="text-xs text-[#E7D4C7]/70 leading-relaxed">
              Si configuras tus propias credenciales OAuth 2.0 en Google Cloud Console,
              añade exactamente esta URL en{" "}
              <span className="text-[#F6F0EA]">URIs de redireccionamiento autorizados</span>:
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-[#F6F0EA]/15 bg-[#0A0807] px-3.5 py-2.5">
              <code className="font-mono text-xs text-[#E89B75] break-all flex-1">
                {status.redirectUri}
              </code>
              <button
                type="button"
                onClick={handleCopyRedirectUri}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#F6F0EA]/18 text-[11px] font-medium text-[#F6F0EA] hover:border-[#E89B75] hover:text-[#E89B75] shrink-0 transition-colors"
              >
                {copiedUri ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminCalendarPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-[#E7D4C7]/60">
          Cargando estado de Google Calendar...
        </p>
      }
    >
      <AdminCalendarContent />
    </Suspense>
  );
}
