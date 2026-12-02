import { Sequelize } from "sequelize";
import { initModels } from "./models";

let sequelizeInstance: Sequelize | null = null;

export function getDbMode(): "mysql" | "local" {
  const mode = (process.env.DB_MODE || "auto").toLowerCase();
  if (mode === "local") return "local";
  if (mode === "mysql") return "mysql";
  const hasMysqlConfig = Boolean(process.env.DB_HOST?.trim() && process.env.DB_NAME?.trim());
  return hasMysqlConfig ? "mysql" : "local";
}

export function isMysqlMode(): boolean {
  return getDbMode() === "mysql";
}

export function getDb(): Sequelize {
  if (!sequelizeInstance) {
    sequelizeInstance = new Sequelize(
      process.env.DB_NAME || "",
      process.env.DB_USER || "",
      process.env.DB_PASS || "",
      {
        host: process.env.DB_HOST || "localhost",
        port: Number.parseInt(process.env.DB_PORT || "3306", 10),
        dialect: "mysql",
        logging: process.env.NODE_ENV === "development" ? console.log : false,
        pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
        define: { timestamps: true, underscored: false },
      }
    );
    initModels(sequelizeInstance);
  }
  return sequelizeInstance;
}
