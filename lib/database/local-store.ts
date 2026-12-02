import fs from "fs";
import path from "path";
import { buildInitialSeedData, type LocalStoreSchema } from "./seed-data";

function getStorePath(): string {
  if (process.env.LOCAL_STORE_PATH) {
    return path.resolve(process.env.LOCAL_STORE_PATH);
  }
  return path.join(process.cwd(), "data", "saas-store.json");
}

function ensureStoreFile(): string {
  const storePath = getStorePath();
  const dir = path.dirname(storePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(storePath)) {
    const seed = buildInitialSeedData();
    fs.writeFileSync(storePath, JSON.stringify(seed, null, 2), "utf-8");
  }
  return storePath;
}

export function readLocalStore(): LocalStoreSchema {
  const storePath = ensureStoreFile();
  const raw = fs.readFileSync(storePath, "utf-8");
  return JSON.parse(raw) as LocalStoreSchema;
}

export function writeLocalStore(data: LocalStoreSchema): void {
  const storePath = ensureStoreFile();
  fs.writeFileSync(storePath, JSON.stringify(data, null, 2), "utf-8");
}

export function mutateLocalStore<T>(fn: (store: LocalStoreSchema) => T): T {
  const store = readLocalStore();
  const result = fn(store);
  writeLocalStore(store);
  return result;
}
