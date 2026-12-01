import { readFileSync } from "node:fs";
import path from "node:path";
import { connectDB } from "../lib/mongodb";
import { runDatabaseSeed } from "../lib/seedData";

function loadEnvLocal() {
  try {
    const envPath = path.resolve(process.cwd(), ".env.local");
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // Fallback to existing process.env
  }
}

async function main() {
  loadEnvLocal();
  const forceReset = process.argv.includes("--reset");
  await connectDB();
  const result = await runDatabaseSeed(forceReset);
  console.log("Seed concluído:", result);
  process.exit(0);
}

main().catch((err) => {
  console.error("Erro ao executar seed:", err);
  process.exit(1);
});
