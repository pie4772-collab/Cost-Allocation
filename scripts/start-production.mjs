import { spawn } from "child_process";
import { randomBytes } from "crypto";
import { existsSync } from "fs";
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
const port = process.env.PORT || "3000";

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const host = process.env.DB_HOST;
  const name = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD ?? "";
  if (!host || !name || !user) {
    throw new Error("DATABASE_URL 또는 DB_HOST / DB_NAME / DB_USER 가 필요합니다.");
  }
  const dbPort = process.env.DB_PORT ?? "5432";
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${dbPort}/${name}?schema=public`;
}

process.env.CI = "true";
process.env.NODE_ENV = "production";
process.env.NEXT_TELEMETRY_DISABLED = "1";
process.env.DATABASE_URL = resolveDatabaseUrl();
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 16) {
  process.env.SESSION_SECRET = randomBytes(32).toString("base64");
}

function run(bin, args, timeoutMs = 0) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], {
      cwd: root,
      env: process.env,
      stdio: "inherit",
    });
    const timer = timeoutMs
      ? setTimeout(() => {
          child.kill("SIGKILL");
          reject(new Error(`${path.basename(bin)} timed out after ${timeoutMs}ms`));
        }, timeoutMs)
      : null;
    child.on("error", (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.on("exit", (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(bin)} exited ${code}`));
    });
  });
}

async function ensureAdditiveColumns() {
  const { Client } = require("pg");
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,
  });
  await client.connect();
  try {
    await client.query(`
      ALTER TABLE companies
        ADD COLUMN IF NOT EXISTS contact_name TEXT,
        ADD COLUMN IF NOT EXISTS contact_title TEXT
    `);
    await client.query(`
      ALTER TABLE invoices
        ADD COLUMN IF NOT EXISTS emailed_at TIMESTAMP(3),
        ADD COLUMN IF NOT EXISTS emailed_to TEXT
    `);
  } finally {
    await client.end();
  }
}

if (existsSync(prismaCli)) {
  console.log("startup: applying database schema");
  try {
    await run(prismaCli, ["db", "push", "--skip-generate"], 120000);
  } catch (err) {
    console.error("startup: prisma db push failed", err?.message || err);
  }
}

try {
  await ensureAdditiveColumns();
  console.log("startup: additive columns checked");
} catch (err) {
  console.error("startup: additive column check failed", err?.message || err);
}

if (!existsSync(nextBin)) {
  console.error("next is not installed. Run npm install.");
  process.exit(1);
}

if (!existsSync(path.join(root, ".next", "BUILD_ID"))) {
  console.error("startup: .next build is missing");
  process.exit(1);
}

const child = spawn(
  process.execPath,
  ["--max-old-space-size=256", nextBin, "start", "--hostname", "0.0.0.0", "--port", port],
  { cwd: root, stdio: "inherit", env: process.env }
);

process.exit(
  await new Promise((resolve) => {
    child.on("exit", (code) => resolve(code ?? 1));
  })
);
