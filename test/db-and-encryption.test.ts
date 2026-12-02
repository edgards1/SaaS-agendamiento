import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { decrypt, encrypt } from "@/lib/services/encryption.service";
import {
  findTenantByDomain,
  findTenantById,
  saveTenantGoogleCredentials,
  updateTenantConfig,
} from "@/lib/database/store";
import { TENANT_IDS } from "@/lib/database/seed-data";
import { parseLegacyDurationToMinutes } from "@/lib/database/migrate-from-lesley";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agendamiento-db-test-"));
const tempStoreFile = path.join(tempDir, "store.json");

beforeAll(() => {
  process.env.DB_MODE = "local";
  process.env.LOCAL_STORE_PATH = tempStoreFile;
  process.env.ENCRYPTION_KEY = "test-secret-key-for-unit-tests";
});

afterAll(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("Encryption service (compatibilidad con salt legado y fallback)", () => {
  it("cifra y descifra usando el salt primario 'salt'", () => {
    const token = "1//04fake-refresh-token-lesley";
    const cipher = encrypt(token);
    expect(decrypt(cipher)).toBe(token);

    // Verificar explícitamente que fue cifrado con salt 'salt'
    const [ivHex, tagHex, enc] = cipher.split(":");
    const key = crypto.scryptSync(process.env.ENCRYPTION_KEY!, "salt", 32);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const direct = decipher.update(enc, "hex", "utf8") + decipher.final("utf8");
    expect(direct).toBe(token);
  });

  it("hace fallback a 'agendamiento-saas-salt' al descifrar tokens previos", () => {
    const plain = "1//04legacy-saas-token";
    const key = crypto.scryptSync(process.env.ENCRYPTION_KEY!, "agendamiento-saas-salt", 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    let encrypted = cipher.update(plain, "utf8", "hex");
    encrypted += cipher.final("hex");
    const tag = cipher.getAuthTag().toString("hex");

    expect(decrypt(`${iv.toString("hex")}:${tag}:${encrypted}`)).toBe(plain);
  });
});

describe("Store multi-tenant (dominio, origenesPermitidos y desconexión Google)", () => {
  it("resuelve tenant por origen permitido y dominio personalizado", async () => {
    const fer = await findTenantByDomain("http://localhost:3000");
    expect(fer?.slug).toBe("ferherrera");

    const lesley = await findTenantByDomain("lesleygarciabeauty.com");
    expect(lesley?.slug).toBe("lesleygarciabeauty");

    const updated = await updateTenantConfig(TENANT_IDS.FER_HERRERA, {
      dominioPersonalizado: "agendar.ferherrera.com",
      sitioWebUrl: "https://ferherrera.com",
      origenesPermitidos: ["https://ferherrera.com", "http://localhost:3000"],
    });
    expect(updated?.dominioPersonalizado).toBe("agendar.ferherrera.com");
    expect(updated?.sitioWebUrl).toBe("https://ferherrera.com");
    expect(updated?.origenesPermitidos).toEqual([
      "https://ferherrera.com",
      "http://localhost:3000",
    ]);

    const byCustomDomain = await findTenantByDomain("https://agendar.ferherrera.com");
    expect(byCustomDomain?.slug).toBe("ferherrera");

    const unknown = await findTenantByDomain("https://desconocido.example.com");
    expect(unknown).toBeNull();
  });

  it("permite conectar y desconectar credenciales de Google Calendar pasando null", async () => {
    await saveTenantGoogleCredentials(
      TENANT_IDS.FER_HERRERA,
      encrypt("fake-token"),
      "fer@example.com"
    );
    const connected = await findTenantById(TENANT_IDS.FER_HERRERA);
    expect(connected?.googleConnected).toBe(true);
    expect(connected?.googleCalendarEmail).toBe("fer@example.com");

    await saveTenantGoogleCredentials(TENANT_IDS.FER_HERRERA, null, null);
    const disconnected = await findTenantById(TENANT_IDS.FER_HERRERA);
    expect(disconnected?.googleConnected).toBe(false);
    expect(disconnected?.googleCalendarEmail).toBeNull();
  });
});

describe("parseLegacyDurationToMinutes", () => {
  it("convierte duraciones legadas de citas a minutos", () => {
    expect(parseLegacyDurationToMinutes("3h")).toBe(180);
    expect(parseLegacyDurationToMinutes("1h")).toBe(60);
    expect(parseLegacyDurationToMinutes("1.5h")).toBe(90);
    expect(parseLegacyDurationToMinutes("2h 30m")).toBe(150);
    expect(parseLegacyDurationToMinutes("90 min")).toBe(90);
    expect(parseLegacyDurationToMinutes(null)).toBe(90);
  });
});
