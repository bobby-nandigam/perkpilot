import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

export const isVercel = Boolean(process.env.VERCEL);
export const bundledDataDir = path.join(root, "data");
export const runtimeDataDir =
  process.env.PERKPILOT_DATA_DIR || (isVercel ? "/tmp/perkpilot-data" : bundledDataDir);

export function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

export function ensureRuntimeData() {
  if (runtimeDataDir === bundledDataDir) return;
  fs.mkdirSync(runtimeDataDir, { recursive: true });
}
