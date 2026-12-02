import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const PRIMARY_SALT = "salt";
const FALLBACK_SAAS_SALT = "agendamiento-saas-salt";

function getKey(salt: string): Buffer {
  const key = process.env.ENCRYPTION_KEY || "dev-fallback-encryption-key-change-me";
  return crypto.scryptSync(key, salt, 32);
}

function decryptWithSalt(encryptedText: string, salt: string): string {
  const parts = encryptedText.split(":");
  if (parts.length !== 3) {
    throw new Error("Formato de texto cifrado inválido");
  }
  const [ivHex, tagHex, encrypted] = parts;
  const key = getKey(salt);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export function encrypt(text: string): string {
  const key = getKey(PRIMARY_SALT);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const tag = cipher.getAuthTag().toString("hex");
  return `${iv.toString("hex")}:${tag}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  try {
    return decryptWithSalt(encryptedText, PRIMARY_SALT);
  } catch (primaryError) {
    if (encryptedText.split(":").length !== 3) {
      throw primaryError;
    }
    return decryptWithSalt(encryptedText, FALLBACK_SAAS_SALT);
  }
}
