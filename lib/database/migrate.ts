import "dotenv/config";
import { readFileSync } from "fs";
import { join } from "path";
import { getDb, isMysqlMode } from "./connection";

async function runMigrate() {
  if (!isMysqlMode()) {
    console.log("ℹ️ DB_MODE es local (sin credenciales MySQL). No requiere migración SQL.");
    process.exit(0);
  }

  const db = getDb();
  const schemaPath = join(__dirname, "schema.sql");
  const sql = readFileSync(schemaPath, "utf-8");

  const statements = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.toUpperCase().startsWith("CREATE DATABASE") && !s.toUpperCase().startsWith("USE "));

  console.log(`▶ Ejecutando ${statements.length} sentencias de schema.sql...`);
  for (const stmt of statements) {
    await db.query(`${stmt};`);
  }

  console.log("✅ Esquema MySQL aplicado correctamente.");
  process.exit(0);
}

runMigrate().catch((err) => {
  console.error("❌ Error al migrar MySQL:", err);
  process.exit(1);
});
