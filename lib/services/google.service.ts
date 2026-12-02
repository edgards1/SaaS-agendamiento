import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { google } from "googleapis";
import { decrypt, encrypt } from "./encryption.service";
import {
  getTenantGoogleCredentials,
  saveTenantGoogleCredentials,
} from "@/lib/database/store";
import { getTimezoneOffsetString } from "@/lib/utils/timezone";
import type { ExternalBusyIso } from "@/lib/engine/availability.engine";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/drive.file",
  "openid",
  "email",
];

const OAUTH_STATE_TTL_MS = 15 * 60 * 1000;
const DEFAULT_ADMIN_RETURN_TO = "/admin/calendar";

export interface OAuthStatePayload {
  negocioId: string;
  returnTo: string;
}

export interface GoogleCalendarUpcomingEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
}

export interface GoogleCalendarLiveCheckResult {
  ok: boolean;
  calendarSummary?: string;
  timeZone?: string;
  upcomingEvents?: GoogleCalendarUpcomingEvent[];
  error?: string;
}

export function getGoogleRedirectUri(): string {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001"}/api/auth/calendar/callback`
  );
}

export function sanitizeAdminReturnTo(
  returnTo?: string | null,
  fallback = DEFAULT_ADMIN_RETURN_TO
): string {
  if (!returnTo || typeof returnTo !== "string") return fallback;
  const trimmed = returnTo.trim();
  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n]/.test(trimmed)
  ) {
    return fallback;
  }
  if (trimmed.length > 6 && trimmed[6] !== "/" && trimmed[6] !== "?") {
    return fallback;
  }
  return trimmed;
}

function getOAuthStateSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.ENCRYPTION_KEY ||
    "dev-secret-cambia-esto-en-produccion-32chars"
  );
}

export function signOAuthState(payload: OAuthStatePayload): string {
  const safeReturnTo = sanitizeAdminReturnTo(payload.returnTo);
  const now = Date.now();
  const body = {
    negocioId: payload.negocioId,
    returnTo: safeReturnTo,
    iat: now,
    exp: now + OAUTH_STATE_TTL_MS,
    nonce: crypto.randomBytes(8).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf-8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getOAuthStateSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyOAuthState(state: string): OAuthStatePayload | null {
  if (!state || typeof state !== "string") return null;
  const parts = state.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getOAuthStateSecret())
      .update(encoded)
      .digest("base64url");

    const providedBuf = Buffer.from(providedSig, "utf-8");
    const expectedBuf = Buffer.from(expectedSig, "utf-8");
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as Partial<OAuthStatePayload & { exp: number }>;

    if (
      typeof decoded.negocioId !== "string" ||
      decoded.negocioId.trim().length === 0 ||
      typeof decoded.exp !== "number" ||
      Date.now() > decoded.exp
    ) {
      return null;
    }

    return {
      negocioId: decoded.negocioId,
      returnTo: sanitizeAdminReturnTo(decoded.returnTo),
    };
  } catch {
    return null;
  }
}

function getOAuth2Client() {
  const clientId = process.env.AUTH_GOOGLE_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET;
  const redirectUri = getGoogleRedirectUri();

  if (!clientId || !clientSecret) {
    throw new Error("Faltan variables AUTH_GOOGLE_ID o AUTH_GOOGLE_SECRET");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export function getCalendarAuthUrl(
  negocioId: string,
  returnTo = DEFAULT_ADMIN_RETURN_TO
): string {
  const oauth2 = getOAuth2Client();
  const state = signOAuthState({
    negocioId,
    returnTo: sanitizeAdminReturnTo(returnTo),
  });
  return oauth2.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
    include_granted_scopes: true,
    state,
  });
}

export async function handleCalendarCallback(
  code: string,
  negocioId: string
): Promise<{ email: string | null }> {
  const oauth2 = getOAuth2Client();
  const { tokens } = await oauth2.getToken(code);

  let encryptedToken: string;
  if (tokens.refresh_token) {
    encryptedToken = encrypt(tokens.refresh_token);
  } else {
    const existing = await getTenantGoogleCredentials(negocioId);
    if (!existing?.googleRefreshToken) {
      throw new Error(
        "Google no devolvió refresh_token. Asegúrate de conceder acceso con prompt=consent."
      );
    }
    encryptedToken = existing.googleRefreshToken;
  }

  let email: string | null = null;
  if (tokens.id_token) {
    try {
      const payload = JSON.parse(
        Buffer.from(tokens.id_token.split(".")[1], "base64url").toString("utf-8")
      );
      email = payload.email ?? null;
    } catch {
      email = null;
    }
  }

  if (!email && tokens.access_token) {
    try {
      oauth2.setCredentials(tokens);
      const calendar = google.calendar({ version: "v3", auth: oauth2 });
      const primaryCal = await calendar.calendars.get({ calendarId: "primary" });
      email = primaryCal.data.id ?? primaryCal.data.summary ?? null;
    } catch {
      email = null;
    }
  }

  await saveTenantGoogleCredentials(negocioId, encryptedToken, email);
  return { email };
}

export async function disconnectGoogleCalendar(negocioId: string): Promise<void> {
  await saveTenantGoogleCredentials(negocioId, null, null);
}

async function getAuthorizedOAuthClient(negocioId: string) {
  if (!isGoogleOAuthConfigured()) return null;

  const creds = await getTenantGoogleCredentials(negocioId);
  if (!creds?.googleRefreshToken) return null;

  const refreshToken = decrypt(creds.googleRefreshToken);
  const oauth2 = getOAuth2Client();
  oauth2.setCredentials({ refresh_token: refreshToken });
  return { oauth2, calendarId: creds.googleCalendarEmail || "primary" };
}

export async function testGoogleCalendarConnection(
  negocioId: string
): Promise<GoogleCalendarLiveCheckResult> {
  if (!isGoogleOAuthConfigured()) {
    return {
      ok: false,
      error: "Google OAuth no está configurado en el servidor (AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET).",
    };
  }

  try {
    const authData = await getAuthorizedOAuthClient(negocioId);
    if (!authData) {
      return {
        ok: false,
        error: "Este negocio no tiene una cuenta de Google Calendar conectada.",
      };
    }

    const calendar = google.calendar({ version: "v3", auth: authData.oauth2 });
    const [calendarRes, eventsRes] = await Promise.all([
      calendar.calendars.get({ calendarId: authData.calendarId }),
      calendar.events.list({
        calendarId: authData.calendarId,
        timeMin: new Date().toISOString(),
        maxResults: 3,
        singleEvents: true,
        orderBy: "startTime",
      }),
    ]);

    const upcomingEvents: GoogleCalendarUpcomingEvent[] = (
      eventsRes.data.items ?? []
    ).map((ev, index) => ({
      id: ev.id || `event-${index}`,
      summary: ev.summary || "(Sin título)",
      start: ev.start?.dateTime || ev.start?.date || "",
      end: ev.end?.dateTime || ev.end?.date || "",
    }));

    return {
      ok: true,
      calendarSummary: calendarRes.data.summary || authData.calendarId,
      timeZone: calendarRes.data.timeZone || undefined,
      upcomingEvents,
    };
  } catch (error) {
    console.error(`[GoogleCalendar] Error probando conexión para negocio ${negocioId}:`, error);
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo verificar la conexión con Google Calendar.";
    return { ok: false, error: message };
  }
}

export async function getGoogleBusySlots(
  negocioId: string,
  date: string,
  timeZone: string
): Promise<ExternalBusyIso[]> {
  try {
    const authData = await getAuthorizedOAuthClient(negocioId);
    if (!authData) return [];

    const calendar = google.calendar({ version: "v3", auth: authData.oauth2 });
    const offset = getTimezoneOffsetString(timeZone);
    const timeMin = new Date(`${date}T00:00:00${offset}`).toISOString();
    const timeMax = new Date(`${date}T23:59:59${offset}`).toISOString();

    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin,
        timeMax,
        timeZone,
        items: [{ id: authData.calendarId }],
      },
    });

    const busy = response.data.calendars?.[authData.calendarId]?.busy ?? [];
    return busy
      .filter((b) => b.start && b.end)
      .map((b) => ({ start: b.start!, end: b.end! }));
  } catch (error) {
    console.error(`[GoogleCalendar] Error consultando freebusy para negocio ${negocioId}:`, error);
    return [];
  }
}

export async function createGoogleCalendarEvent(
  negocioId: string,
  params: {
    summary: string;
    description: string;
    location?: string;
    date: string;
    startTime: string;
    endTime: string;
    timeZone: string;
  }
): Promise<string | null> {
  try {
    const authData = await getAuthorizedOAuthClient(negocioId);
    if (!authData) return null;

    const calendar = google.calendar({ version: "v3", auth: authData.oauth2 });
    const offset = getTimezoneOffsetString(params.timeZone);

    const response = await calendar.events.insert({
      calendarId: authData.calendarId,
      requestBody: {
        summary: params.summary,
        description: params.description,
        location: params.location,
        start: {
          dateTime: `${params.date}T${params.startTime}:00${offset}`,
          timeZone: params.timeZone,
        },
        end: {
          dateTime: `${params.date}T${params.endTime}:00${offset}`,
          timeZone: params.timeZone,
        },
        reminders: { useDefault: true },
      },
    });

    return response.data.id ?? null;
  } catch (error) {
    console.error(`[GoogleCalendar] Error creando evento para negocio ${negocioId}:`, error);
    return null;
  }
}

/**
 * Sube el comprobante a Google Drive si el negocio tiene OAuth conectado;
 * de lo contrario lo guarda localmente en `public/uploads/receipts/<slug>/`
 * para que sea previsualizable en `/admin/revision`.
 */
export async function storeReceiptFile(params: {
  negocioId: string;
  negocioSlug: string;
  trackingCode: string;
  base64Content: string;
  originalFileName: string;
}): Promise<{ url: string; storage: "drive" | "local" }> {
  const safeExt = (params.originalFileName.split(".").pop() || "png")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 5) || "png";

  // 1. Intentar Google Drive si el tenant tiene OAuth conectado
  try {
    const authData = await getAuthorizedOAuthClient(params.negocioId);
    if (authData) {
      const drive = google.drive({ version: "v3", auth: authData.oauth2 });
      const mimeType = safeExt === "pdf" ? "application/pdf" : `image/${safeExt === "jpg" ? "jpeg" : safeExt}`;
      const buf = Buffer.from(params.base64Content, "base64");

      const response = await drive.files.create({
        requestBody: {
          name: `comprobante_${params.trackingCode}_${Date.now()}.${safeExt}`,
        },
        media: {
          mimeType,
          body: Readable.from(buf),
        },
        fields: "id,webViewLink",
      });

      if (response.data.id && response.data.webViewLink) {
        await drive.permissions.create({
          fileId: response.data.id,
          requestBody: { role: "reader", type: "anyone" },
        });
        return { url: response.data.webViewLink, storage: "drive" };
      }
    }
  } catch (error) {
    console.warn("[Drive] Fallback a almacenamiento local por error:", error);
  }

  // 2. Fallback local (accesible vía /uploads/receipts/...)
  const relDir = path.join("uploads", "receipts", params.negocioSlug);
  const absDir = path.join(process.cwd(), "public", relDir);
  fs.mkdirSync(absDir, { recursive: true });

  const fileName = `${params.trackingCode}_${Date.now()}.${safeExt}`;
  const absPath = path.join(absDir, fileName);
  fs.writeFileSync(absPath, Buffer.from(params.base64Content, "base64"));

  return {
    url: `/${relDir.replace(/\\/g, "/")}/${fileName}`,
    storage: "local",
  };
}
