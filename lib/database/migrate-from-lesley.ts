import dotenv from "dotenv";
import mysql, { type Connection, type RowDataPacket } from "mysql2/promise";
import { buildInitialSeedData, TENANT_IDS } from "./seed-data";

dotenv.config({
  path: process.env.ENV_FILE || process.env.DOTENV_CONFIG_PATH || undefined,
});

const TABLES_IN_ORDER = [
  "negocios",
  "usuarios",
  "clientes",
  "categorias_servicios",
  "servicios",
  "horarios_atencion",
  "bloqueos_agenda",
  "metodos_pago",
  "citas",
] as const;

function assertSafeIdentifier(name: string, label: string): string {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Identificador SQL inválido para ${label}: "${name}"`);
  }
  return name;
}

export function parseLegacyDurationToMinutes(raw: string | null | undefined): number {
  if (!raw) return 90;
  const normalized = raw.trim().toLowerCase();

  // Ej: "3h", "1.5h", "2h 30m", "2 horas"
  const hoursMatch = normalized.match(/^(\d+(?:\.\d+)?)\s*h(?:oras?)?(?:\s*(\d+)\s*m(?:in)?)?$/);
  if (hoursMatch) {
    const hours = Number.parseFloat(hoursMatch[1]);
    const mins = hoursMatch[2] ? Number.parseInt(hoursMatch[2], 10) : 0;
    const total = Math.round(hours * 60 + mins);
    return total > 0 ? total : 90;
  }

  // Ej: "90 min", "60m", "150"
  const minsMatch = normalized.match(/^(\d+)\s*(?:m(?:in(?:utos?)?)?)?$/);
  if (minsMatch) {
    const mins = Number.parseInt(minsMatch[1], 10);
    return mins > 0 ? mins : 90;
  }

  return 90;
}

async function databaseExists(conn: Connection, dbName: string): Promise<boolean> {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?",
    [dbName]
  );
  return rows.length > 0;
}

async function tableExists(conn: Connection, dbName: string, table: string): Promise<boolean> {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?",
    [dbName, table]
  );
  return rows.length > 0;
}

async function getColumnNames(conn: Connection, dbName: string, table: string): Promise<string[]> {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION",
    [dbName, table]
  );
  return rows.map((r) => String(r.COLUMN_NAME));
}

async function ensureColumn(
  conn: Connection,
  dbName: string,
  table: string,
  column: string,
  definitionSql: string
): Promise<boolean> {
  const cols = await getColumnNames(conn, dbName, table);
  if (cols.includes(column)) {
    return false;
  }
  await conn.query(`ALTER TABLE \`${dbName}\`.\`${table}\` ADD COLUMN ${definitionSql}`);
  console.log(`  + Columna agregada: ${table}.${column}`);
  return true;
}

async function runMigration() {
  const sourceDb = assertSafeIdentifier(
    process.env.SOURCE_DB_NAME || "lesleygarciabeauty",
    "SOURCE_DB_NAME"
  );
  const targetDb = assertSafeIdentifier(
    process.env.DB_NAME || "agendamiento_beauty",
    "DB_NAME"
  );

  if (sourceDb === targetDb) {
    throw new Error(
      `SOURCE_DB_NAME (${sourceDb}) y DB_NAME (${targetDb}) no pueden ser iguales para mantener el respaldo intacto.`
    );
  }

  const host = process.env.DB_HOST || "localhost";
  const port = Number.parseInt(process.env.DB_PORT || "3306", 10);
  const user = process.env.DB_USER || "root";
  const password = process.env.DB_PASS || "";

  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: false,
  });

  try {
    console.log(`▶ Conectado a MySQL (${host}:${port}). Origen: ${sourceDb} -> Destino: ${targetDb}`);

    if (!(await databaseExists(conn, sourceDb))) {
      throw new Error(`La base de datos origen "${sourceDb}" no existe en MySQL.`);
    }

    // 1. Crear base destino (sin tocar ni borrar la base origen)
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${targetDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${targetDb}\``);
    console.log(`✓ Base de datos "${targetDb}" asegurada (respaldo "${sourceDb}" intacto).`);

    // 2. Clonar estructura y datos de las 9 tablas de forma no destructiva e idempotente
    for (const table of TABLES_IN_ORDER) {
      if (!(await tableExists(conn, sourceDb, table))) {
        console.warn(`⚠ Tabla "${table}" no encontrada en "${sourceDb}", se omite clonado.`);
        continue;
      }

      if (!(await tableExists(conn, targetDb, table))) {
        const [createRows] = await conn.query<RowDataPacket[]>(
          `SHOW CREATE TABLE \`${sourceDb}\`.\`${table}\``
        );
        const createSql = String(createRows[0]["Create Table"]).replace(
          /^CREATE TABLE\s+/i,
          "CREATE TABLE IF NOT EXISTS "
        );
        await conn.query(createSql);
        console.log(`  + Tabla clonada: ${table}`);
      }

      const sourceCols = await getColumnNames(conn, sourceDb, table);
      const targetCols = new Set(await getColumnNames(conn, targetDb, table));
      const sharedCols = sourceCols.filter((col) => targetCols.has(col));
      const colList = sharedCols.map((c) => `\`${c}\``).join(", ");

      await conn.query(
        `INSERT IGNORE INTO \`${targetDb}\`.\`${table}\` (${colList}) SELECT ${colList} FROM \`${sourceDb}\`.\`${table}\``
      );
    }
    console.log("✓ Estructura y registros existentes clonados idempotente desde origen.");

    // 3. Aplicar ALTER TABLE idempotentes para columnas SaaS multi-tenant
    console.log("▶ Aplicando migraciones de columnas SaaS...");

    // 3a. negocios
    await ensureColumn(
      conn,
      targetDb,
      "negocios",
      "email_notificaciones",
      "`email_notificaciones` VARCHAR(255) NOT NULL DEFAULT ''"
    );
    await ensureColumn(
      conn,
      targetDb,
      "negocios",
      "ubicacion_estudio",
      "`ubicacion_estudio` VARCHAR(255) NOT NULL DEFAULT 'Guayaquil, Ecuador'"
    );
    const temaAdded = await ensureColumn(
      conn,
      targetDb,
      "negocios",
      "tema",
      "`tema` ENUM('dark-luxury', 'editorial-light') NOT NULL DEFAULT 'dark-luxury'"
    );
    await ensureColumn(
      conn,
      targetDb,
      "negocios",
      "sitio_web_url",
      "`sitio_web_url` VARCHAR(255) NULL"
    );
    await ensureColumn(
      conn,
      targetDb,
      "negocios",
      "origenes_permitidos",
      "`origenes_permitidos` JSON NULL"
    );

    await conn.query(
      `UPDATE \`${targetDb}\`.\`negocios\` SET slug_agendamiento = slug WHERE slug_agendamiento IS NULL OR slug_agendamiento = ''`
    );
    await conn.query(
      `UPDATE \`${targetDb}\`.\`negocios\` SET telefono_whatsapp = '' WHERE telefono_whatsapp IS NULL`
    );
    await conn.query(
      `ALTER TABLE \`${targetDb}\`.\`negocios\` MODIFY COLUMN \`telefono_whatsapp\` VARCHAR(25) NOT NULL DEFAULT ''`
    );

    // 3b. servicios
    await ensureColumn(
      conn,
      targetDb,
      "servicios",
      "es_complemento",
      "`es_complemento` TINYINT(1) NOT NULL DEFAULT 0"
    );
    await conn.query(
      `UPDATE \`${targetDb}\`.\`servicios\` SET incluye = JSON_ARRAY() WHERE incluye IS NULL`
    );

    // 3c. clientes
    await conn.query(
      `UPDATE \`${targetDb}\`.\`clientes\` SET documento_id = '' WHERE documento_id IS NULL`
    );
    await conn.query(
      `ALTER TABLE \`${targetDb}\`.\`clientes\` MODIFY COLUMN \`documento_id\` VARCHAR(20) NOT NULL DEFAULT ''`
    );

    // 3d. citas
    await ensureColumn(
      conn,
      targetDb,
      "citas",
      "servicio_id",
      "`servicio_id` CHAR(36) NULL AFTER `cliente_id`"
    );
    await ensureColumn(
      conn,
      targetDb,
      "citas",
      "servicio_duracion_minutos",
      "`servicio_duracion_minutos` INT NOT NULL DEFAULT 90 AFTER `servicio_categoria`"
    );
    await ensureColumn(
      conn,
      targetDb,
      "citas",
      "complementos",
      "`complementos` JSON NULL AFTER `servicio_duracion_minutos`"
    );
    await ensureColumn(
      conn,
      targetDb,
      "citas",
      "notas",
      "`notas` TEXT NULL AFTER `comprobante_archivo`"
    );

    // Asegurar compatibilidad con la columna legada servicio_duracion y comprobante_archivo TEXT
    const citasCols = await getColumnNames(conn, targetDb, "citas");
    if (citasCols.includes("servicio_duracion")) {
      await conn.query(
        `ALTER TABLE \`${targetDb}\`.\`citas\` MODIFY COLUMN \`servicio_duracion\` VARCHAR(20) NULL DEFAULT '90 min'`
      );
      const [citasRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, servicio_duracion, servicio_duracion_minutos FROM \`${targetDb}\`.\`citas\` WHERE servicio_duracion IS NOT NULL`
      );
      for (const row of citasRows) {
        const parsed = parseLegacyDurationToMinutes(String(row.servicio_duracion));
        if (Number(row.servicio_duracion_minutos) === 90 && parsed !== 90) {
          await conn.query(
            `UPDATE \`${targetDb}\`.\`citas\` SET servicio_duracion_minutos = ? WHERE id = ?`,
            [parsed, row.id]
          );
        }
      }
    } else {
      await ensureColumn(
        conn,
        targetDb,
        "citas",
        "servicio_duracion",
        "`servicio_duracion` VARCHAR(20) NULL DEFAULT '90 min' AFTER `servicio_categoria`"
      );
    }

    await conn.query(
      `ALTER TABLE \`${targetDb}\`.\`citas\` MODIFY COLUMN \`comprobante_archivo\` TEXT NOT NULL`
    );
    await conn.query(
      `UPDATE \`${targetDb}\`.\`citas\` SET complementos = JSON_ARRAY() WHERE complementos IS NULL`
    );

    // 4. Completar SOLO campos nuevos de Lesley sin sobreescribir datos existentes ni google_refresh_token
    const seed = buildInitialSeedData();
    const lesleySeed = seed.tenants.find((t) => t.slug === "lesleygarciabeauty");
    if (lesleySeed) {
      await conn.query(
        `UPDATE \`${targetDb}\`.\`negocios\`
         SET
           email_notificaciones = COALESCE(NULLIF(email_notificaciones, ''), ?),
           ubicacion_estudio = CASE
             WHEN ubicacion_estudio IS NULL OR ubicacion_estudio = '' OR ubicacion_estudio = 'Guayaquil, Ecuador'
             THEN ?
             ELSE ubicacion_estudio
           END,
           sitio_web_url = COALESCE(sitio_web_url, ?),
           origenes_permitidos = COALESCE(origenes_permitidos, CAST(? AS JSON))
         WHERE slug = 'lesleygarciabeauty'`,
        [
          lesleySeed.emailNotificaciones,
          lesleySeed.ubicacionEstudio,
          lesleySeed.sitioWebUrl,
          JSON.stringify(lesleySeed.origenesPermitidos),
        ]
      );

      if (temaAdded) {
        await conn.query(
          `UPDATE \`${targetDb}\`.\`negocios\` SET tema = ? WHERE slug = 'lesleygarciabeauty'`,
          [lesleySeed.tema]
        );
      }
      console.log("✓ Campos SaaS completados para lesleygarciabeauty (sin alterar datos ni token OAuth).");
    }

    // 5. Insertar de forma idempotente el segundo tenant independiente: ferherrera
    const ferSeed = seed.tenants.find((t) => t.id === TENANT_IDS.FER_HERRERA);
    if (!ferSeed) {
      throw new Error("No se encontró la configuración semilla de ferherrera.");
    }

    const [existingFerRows] = await conn.query<RowDataPacket[]>(
      `SELECT id FROM \`${targetDb}\`.\`negocios\` WHERE slug = ?`,
      [ferSeed.slug]
    );

    let ferNegocioId: string = ferSeed.id;
    if (existingFerRows.length === 0) {
      await conn.query(
        `INSERT INTO \`${targetDb}\`.\`negocios\` (
          id, nombre, slug, slug_agendamiento, dominio_personalizado,
          sitio_web_url, origenes_permitidos, zona_horaria,
          email_notificaciones, telefono_whatsapp, ubicacion_estudio,
          politica_cancelacion, tiempo_buffer, logo_url, tema,
          color_primario, color_secundario, google_refresh_token, google_calendar_email
        ) VALUES (?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
        [
          ferSeed.id,
          ferSeed.nombre,
          ferSeed.slug,
          ferSeed.slugAgendamiento,
          ferSeed.dominioPersonalizado,
          ferSeed.sitioWebUrl,
          JSON.stringify(ferSeed.origenesPermitidos),
          ferSeed.zonaHoraria,
          ferSeed.emailNotificaciones,
          ferSeed.telefonoWhatsapp,
          ferSeed.ubicacionEstudio,
          ferSeed.politicaCancelacion,
          ferSeed.tiempoBuffer,
          ferSeed.logoUrl,
          ferSeed.tema,
          ferSeed.colorPrimario,
          ferSeed.colorSecundario,
        ]
      );
      console.log("  + Tenant insertado: ferherrera");
    } else {
      ferNegocioId = String(existingFerRows[0].id);
      console.log("  = Tenant ferherrera ya existe (idempotente).");
    }

    // 5a. Usuario admin de Fer Herrera
    const ferUsers = seed.users.filter((u) => u.negocioId === TENANT_IDS.FER_HERRERA);
    for (const u of ferUsers) {
      await conn.query(
        `INSERT IGNORE INTO \`${targetDb}\`.\`usuarios\` (id, negocio_id, email, password, nombre)
         VALUES (?, ?, ?, ?, ?)`,
        [u.id, ferNegocioId, u.email, u.password, u.nombre]
      );
    }

    // 5b. Categorías de Fer Herrera
    const ferCategories = seed.categories.filter((c) => c.negocioId === TENANT_IDS.FER_HERRERA);
    for (const cat of ferCategories) {
      await conn.query(
        `INSERT IGNORE INTO \`${targetDb}\`.\`categorias_servicios\` (id, negocio_id, nombre, slug, orden, activo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [cat.id, ferNegocioId, cat.nombre, cat.slug, cat.orden, cat.activo ? 1 : 0]
      );
    }

    // 5c. Servicios de Fer Herrera
    const ferServices = seed.services.filter((s) => s.negocioId === TENANT_IDS.FER_HERRERA);
    for (const svc of ferServices) {
      await conn.query(
        `INSERT IGNORE INTO \`${targetDb}\`.\`servicios\` (
          id, negocio_id, categoria_id, nombre, descripcion,
          precio_total, duracion_minutos, porcentaje_anticipo,
          disponible_domicilio, disponible_estudio, incluye,
          activo, orden, redirige_whatsapp, es_complemento
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?)`,
        [
          svc.id,
          ferNegocioId,
          svc.categoriaId,
          svc.nombre,
          svc.descripcion,
          svc.precioTotal,
          svc.duracionMinutos,
          svc.porcentajeAnticipo,
          svc.disponibleDomicilio ? 1 : 0,
          svc.disponibleEstudio ? 1 : 0,
          JSON.stringify(svc.incluye),
          svc.activo ? 1 : 0,
          svc.orden,
          svc.redirigeWhatsapp ? 1 : 0,
          svc.esComplemento ? 1 : 0,
        ]
      );
    }

    // 5d. Horarios de atención de Fer Herrera (evitando duplicados por negocio_id + dia_semana)
    const ferHours = seed.workingHours.filter((h) => h.negocioId === TENANT_IDS.FER_HERRERA);
    for (const wh of ferHours) {
      const [exists] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM \`${targetDb}\`.\`horarios_atencion\` WHERE negocio_id = ? AND dia_semana = ?`,
        [ferNegocioId, wh.diaSemana]
      );
      if (exists.length === 0) {
        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.\`horarios_atencion\` (id, negocio_id, dia_semana, hora_apertura, hora_cierre, activo)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [wh.id, ferNegocioId, wh.diaSemana, wh.horaApertura, wh.horaCierre, wh.activo ? 1 : 0]
        );
      }
    }

    // 5e. Métodos de pago de Fer Herrera
    const ferPayments = seed.paymentMethods.filter((p) => p.negocioId === TENANT_IDS.FER_HERRERA);
    for (const pm of ferPayments) {
      await conn.query(
        `INSERT IGNORE INTO \`${targetDb}\`.\`metodos_pago\` (
          id, negocio_id, tipo, banco, tipo_cuenta, numero_cuenta, titular, email_cuenta, documento_id, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pm.id,
          ferNegocioId,
          pm.tipo,
          pm.banco,
          pm.tipoCuenta,
          pm.numeroCuenta,
          pm.titular,
          pm.emailCuenta,
          pm.documentoId,
          pm.activo ? 1 : 0,
        ]
      );
    }

    console.log("✓ Tenant ferherrera poblado de forma idempotente.");

    // 6. Resumen final (sin secretos)
    const [summaryRows] = await conn.query<RowDataPacket[]>(
      `SELECT
        n.slug,
        n.nombre,
        n.tema,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`usuarios\` u WHERE u.negocio_id = n.id) AS usuarios,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`categorias_servicios\` cs WHERE cs.negocio_id = n.id) AS categorias,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`servicios\` s WHERE s.negocio_id = n.id) AS servicios,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`horarios_atencion\` h WHERE h.negocio_id = n.id) AS horarios,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`metodos_pago\` mp WHERE mp.negocio_id = n.id) AS metodos_pago,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`clientes\` cl WHERE cl.negocio_id = n.id) AS clientes,
        (SELECT COUNT(*) FROM \`${targetDb}\`.\`citas\` c WHERE c.negocio_id = n.id) AS citas
       FROM \`${targetDb}\`.\`negocios\` n
       ORDER BY n.slug ASC`
    );

    console.log(`\n✅ Migración completada en "${targetDb}":`);
    console.table(summaryRows);
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("❌ Error durante la migración:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
