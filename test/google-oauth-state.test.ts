import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getGoogleRedirectUri,
  sanitizeAdminReturnTo,
  signOAuthState,
  verifyOAuthState,
} from "@/lib/services/google.service";

describe("Google OAuth state signing & verification (HMAC-SHA256)", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("firma y verifica correctamente un state válido con negocioId y returnTo", () => {
    const state = signOAuthState({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "/admin",
    });

    const verified = verifyOAuthState(state);
    expect(verified).toEqual({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "/admin",
    });
  });

  it("rechaza un state manipulado en el payload o en la firma", () => {
    const state = signOAuthState({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "/admin/calendar",
    });

    const [encoded, sig] = state.split(".");

    // 1. Manipular firma
    const badSig = sig.slice(0, -2) + (sig.endsWith("AA") ? "BB" : "AA");
    expect(verifyOAuthState(`${encoded}.${badSig}`)).toBeNull();

    // 2. Manipular negocioId dentro del payload manteniendo la firma original
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        negocioId: "22222222-2222-4222-8222-222222222222",
        returnTo: "/admin/calendar",
        exp: Date.now() + 60_000,
      }),
      "utf-8"
    ).toString("base64url");
    expect(verifyOAuthState(`${tamperedPayload}.${sig}`)).toBeNull();
  });

  it("rechaza strings malformados o vacíos", () => {
    expect(verifyOAuthState("")).toBeNull();
    expect(verifyOAuthState("solo-un-segmento")).toBeNull();
    expect(verifyOAuthState("a.b.c")).toBeNull();
    expect(verifyOAuthState(".firma")).toBeNull();
    expect(verifyOAuthState("payload.")).toBeNull();
    expect(verifyOAuthState("!!!.???")).toBeNull();
  });

  it("rechaza un state expirado después de 15 minutos", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T12:00:00.000Z"));

    const state = signOAuthState({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "/admin/calendar",
    });

    // A los 14 minutos aún es válido
    vi.advanceTimersByTime(14 * 60 * 1000);
    expect(verifyOAuthState(state)).not.toBeNull();

    // Pasados los 15 minutos expira
    vi.advanceTimersByTime(2 * 60 * 1000);
    expect(verifyOAuthState(state)).toBeNull();
  });

  it("sanitiza returnTo permitiendo solo rutas internas de /admin", () => {
    expect(sanitizeAdminReturnTo("/admin")).toBe("/admin");
    expect(sanitizeAdminReturnTo("/admin/calendar")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("/admin/configuracion")).toBe("/admin/configuracion");

    // Intentos de open redirect o rutas fuera de /admin caen al fallback seguro
    expect(sanitizeAdminReturnTo("https://evil.com/phish")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("//evil.com/admin")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("/admin-evil")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("/login")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("/admin\\evil")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo("")).toBe("/admin/calendar");
    expect(sanitizeAdminReturnTo(null)).toBe("/admin/calendar");

    // También al firmar con un returnTo inseguro, el state verificado devuelve el fallback seguro
    const state = signOAuthState({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "https://attacker.example/steal",
    });
    expect(verifyOAuthState(state)).toEqual({
      negocioId: "11111111-1111-4111-8111-111111111111",
      returnTo: "/admin/calendar",
    });
  });

  it("calcula correctamente getGoogleRedirectUri desde env o fallback local", () => {
    vi.stubEnv("GOOGLE_REDIRECT_URI", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://agenda.ejemplo.com");
    expect(getGoogleRedirectUri()).toBe(
      "https://agenda.ejemplo.com/api/auth/calendar/callback"
    );

    vi.stubEnv(
      "GOOGLE_REDIRECT_URI",
      "https://custom.ejemplo.com/api/auth/calendar/callback"
    );
    expect(getGoogleRedirectUri()).toBe(
      "https://custom.ejemplo.com/api/auth/calendar/callback"
    );
  });
});
