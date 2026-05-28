import fs from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

async function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  try {
    const text = await fs.readFile(envPath, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const [key, ...rest] = trimmed.split("=");
      const value = rest.join("=").trim().replace(/^["']|["']$/g, "");
      process.env[key.trim()] ??= value;
    }
  } catch {
    // .env.local is optional for CI; DATABASE_URL can also come from the shell.
  }
}

await loadEnvLocal();

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/run-sql.mjs <sql-file>");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add it to .env.local or your shell environment.");
  process.exit(1);
}

const sql = await fs.readFile(path.resolve(process.cwd(), file), "utf8");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes("sslmode=require")
    ? undefined
    : { rejectUnauthorized: false }
});

try {
  await pool.query(sql);
  console.log(`Executed ${file}`);
} finally {
  await pool.end();
}
