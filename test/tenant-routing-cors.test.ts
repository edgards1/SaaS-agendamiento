import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  corsJson,
  getCorsHeaders,
  getTenantAllowedOrigins,
  handleCorsPreflight,
} from "@/lib/utils/cors";
import { updateTenantConfig } from "@/lib/database/store";
import { TENANT_IDS } from "@/lib/database/seed-data";
import {
  GET as resolveTenantGet,
  OPTIONS as resolveTenantOptions,
} from "@/app/api/tenant/resolve/route";
import {
  GET as tenantConfigGet,
  OPTIONS as tenantConfigOptions,
} from "@/app/api/tenant/[tenant]/config/route";
import { GET as tenantServicesGet } from "@/app/api/tenant/[tenant]/services/route";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agendamiento-tenant-cors-"));
const tempStoreFile = path.join(tempDir, "store.json");

const originalAllowedOrigins = process.env.ALLOWED_ORIGINS;

beforeAll(async () => {
  process.env.DB_MODE = "local";
  process.env.LOCAL_STORE_PATH = tempStoreFile;

  await updateTenantConfig(TENANT_IDS.FER_HERRERA, {
    dominioPersonalizado: "ferherrera.com",
    sitioWebUrl: "https://ferherrera.com",
    origenesPermitidos: [
      "https://ferherrera.com",
      "https://www.ferherrera.com",
      "https://ferherrera.vercel.app",
    ],
  } as Parameters<typeof updateTenantConfig>[1]);

  await updateTenantConfig(TENANT_IDS.LESLEY_GARCIA, {
    dominioPersonalizado: "lesleygarciabeauty.com",
    sitioWebUrl: "https://lesleygarciabeauty.com",
    origenesPermitidos: [
      "https://lesleygarciabeauty.com",
      "https://www.lesleygarciabeauty.com",
    ],
  } as Parameters<typeof updateTenantConfig>[1]);
});

afterEach(() => {
  if (originalAllowedOrigins === undefined) {
    delete process.env.ALLOWED_ORIGINS;
  } else {
    process.env.ALLOWED_ORIGINS = originalAllowedOrigins;
  }
});

afterAll(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("CORS dinámico por tenant y header X-Tenant", () => {
  it("incluye X-Tenant y X-Tenant-Slug en Access-Control-Allow-Headers", () => {
    const req = new Request("https://agenda.example.com/api/tenant/resolve", {
      headers: { Origin: "https://ferherrera.com" },
    });
    const headers = getCorsHeaders(req);
    expect(headers["Access-Control-Allow-Headers"]).toContain("X-Tenant");
    expect(headers["Access-Control-Allow-Headers"]).toContain("X-Tenant-Slug");
  });

  it("autoriza dinámicamente orígenes configurados por tenant además de ALLOWED_ORIGINS", () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const tenantOrigins = getTenantAllowedOrigins({
      dominioPersonalizado: "ferherrera.com",
      origenesPermitidos: ["https://ferherrera.vercel.app"],
    });

    const ferReq = new Request("https://agenda.saas.com/api/tenant/ferherrera/config", {
      headers: { Origin: "https://www.ferherrera.com" },
    });
    expect(getCorsHeaders(ferReq, tenantOrigins)["Access-Control-Allow-Origin"]).toBe(
      "https://www.ferherrera.com"
    );

    const previewReq = new Request("https://agenda.saas.com/api/tenant/ferherrera/config", {
      headers: { Origin: "https://ferherrera.vercel.app" },
    });
    expect(getCorsHeaders(previewReq, tenantOrigins)["Access-Control-Allow-Origin"]).toBe(
      "https://ferherrera.vercel.app"
    );

    const globalReq = new Request("https://agenda.saas.com/api/tenant/ferherrera/config", {
      headers: { Origin: "https://agenda.saas.com" },
    });
    expect(getCorsHeaders(globalReq, tenantOrigins)["Access-Control-Allow-Origin"]).toBe(
      "https://agenda.saas.com"
    );

    const blockedReq = new Request("https://agenda.saas.com/api/tenant/ferherrera/config", {
      headers: { Origin: "https://sitio-no-autorizado.com" },
    });
    expect(getCorsHeaders(blockedReq, tenantOrigins)["Access-Control-Allow-Origin"]).toBe(
      "https://agenda.saas.com"
    );
  });

  it("propaga tenantAllowedOrigins en corsJson y handleCorsPreflight", async () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const req = new Request("https://agenda.saas.com/api/tenant/lesleygarciabeauty/config", {
      headers: { Origin: "https://lesleygarciabeauty.com" },
    });

    const jsonRes = corsJson(req, { ok: true }, { status: 200 }, ["lesleygarciabeauty.com"]);
    expect(jsonRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://lesleygarciabeauty.com"
    );
    expect(jsonRes.headers.get("Access-Control-Allow-Headers")).toContain("X-Tenant");

    const preflightRes = handleCorsPreflight(req, ["lesleygarciabeauty.com"]);
    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://lesleygarciabeauty.com"
    );
  });
});

describe("Resolución de tenant (/api/tenant/resolve) y rutas [tenant]", () => {
  it("resuelve ferherrera por ?tenant= y devuelve endpoints completos con [tenant]", async () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const req = new Request("https://agenda.saas.com/api/tenant/resolve?tenant=ferherrera", {
      headers: { Origin: "https://ferherrera.com" },
    });
    const res = await resolveTenantGet(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://ferherrera.com");

    const data = await res.json();
    expect(data.tenant.slugAgendamiento).toBe("ferherrera");
    expect(data.endpoints).toEqual({
      config: "/api/tenant/ferherrera/config",
      services: "/api/tenant/ferherrera/services",
      availability: "/api/tenant/ferherrera/availability",
      bookings: "/api/tenant/ferherrera/bookings",
      trackingBase: "/api/tenant/ferherrera/bookings",
      portalUrl: "/ferherrera/agendar",
    });
  });

  it("resuelve lesleygarciabeauty por header X-Tenant", async () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const req = new Request("https://agenda.saas.com/api/tenant/resolve", {
      headers: {
        "X-Tenant": "lesleygarciabeauty",
        Origin: "https://lesleygarciabeauty.com",
      },
    });
    const res = await resolveTenantGet(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://lesleygarciabeauty.com"
    );

    const data = await res.json();
    expect(data.tenant.slugAgendamiento).toBe("lesleygarciabeauty");
    expect(data.endpoints).toEqual({
      config: "/api/tenant/lesleygarciabeauty/config",
      services: "/api/tenant/lesleygarciabeauty/services",
      availability: "/api/tenant/lesleygarciabeauty/availability",
      bookings: "/api/tenant/lesleygarciabeauty/bookings",
      trackingBase: "/api/tenant/lesleygarciabeauty/bookings",
      portalUrl: "/lesleygarciabeauty/agendar",
    });
  });

  it("resuelve automáticamente por ?domain= y por header Origin del navegador", async () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const byDomainReq = new Request(
      "https://agenda.saas.com/api/tenant/resolve?domain=ferherrera.com"
    );
    const byDomainRes = await resolveTenantGet(byDomainReq);
    expect(byDomainRes.status).toBe(200);
    const byDomainData = await byDomainRes.json();
    expect(byDomainData.tenant.slugAgendamiento).toBe("ferherrera");

    const byOriginReq = new Request("https://agenda.saas.com/api/tenant/resolve", {
      headers: { Origin: "https://www.lesleygarciabeauty.com" },
    });
    const byOriginRes = await resolveTenantGet(byOriginReq);
    expect(byOriginRes.status).toBe(200);
    expect(byOriginRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://www.lesleygarciabeauty.com"
    );
    const byOriginData = await byOriginRes.json();
    expect(byOriginData.tenant.slugAgendamiento).toBe("lesleygarciabeauty");

    const preflightRes = await resolveTenantOptions(byOriginReq);
    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://www.lesleygarciabeauty.com"
    );
  });

  it("retorna 404 cuando el tenant o dominio no existe", async () => {
    const unknownTenantReq = new Request(
      "https://agenda.saas.com/api/tenant/resolve?tenant=inexistente"
    );
    const res1 = await resolveTenantGet(unknownTenantReq);
    expect(res1.status).toBe(404);

    const unknownOriginReq = new Request("https://agenda.saas.com/api/tenant/resolve", {
      headers: { Origin: "https://desconocido.example.com" },
    });
    const res2 = await resolveTenantGet(unknownOriginReq);
    expect(res2.status).toBe(404);
  });

  it("sirve /api/tenant/[tenant]/config y /services con CORS por tenant", async () => {
    process.env.ALLOWED_ORIGINS = "https://agenda.saas.com";

    const ferConfigReq = new Request("https://agenda.saas.com/api/tenant/ferherrera/config", {
      headers: { Origin: "https://ferherrera.com" },
    });
    const ferConfigRes = await tenantConfigGet(ferConfigReq, {
      params: Promise.resolve({ tenant: "ferherrera" }),
    });
    expect(ferConfigRes.status).toBe(200);
    expect(ferConfigRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://ferherrera.com"
    );
    const ferConfigData = await ferConfigRes.json();
    expect(ferConfigData.tenant.slugAgendamiento).toBe("ferherrera");

    const ferPreflight = await tenantConfigOptions(ferConfigReq, {
      params: Promise.resolve({ tenant: "ferherrera" }),
    });
    expect(ferPreflight.status).toBe(204);
    expect(ferPreflight.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://ferherrera.com"
    );

    const lesleySvcReq = new Request(
      "https://agenda.saas.com/api/tenant/lesleygarciabeauty/services",
      {
        headers: { Origin: "https://lesleygarciabeauty.com" },
      }
    );
    const lesleySvcRes = await tenantServicesGet(lesleySvcReq, {
      params: Promise.resolve({ tenant: "lesleygarciabeauty" }),
    });
    expect(lesleySvcRes.status).toBe(200);
    expect(lesleySvcRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "https://lesleygarciabeauty.com"
    );
    const lesleySvcData = await lesleySvcRes.json();
    expect(lesleySvcData.tenant).toBe("lesleygarciabeauty");
    expect(lesleySvcData.categories.length).toBeGreaterThan(0);
  });
});
