// Creates tables, an admin account, and the Annamayi kitchen with its pickles and cookies.
// Run with: npm run db:setup   (reads DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD from .env.local)
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { syncLineup } from "./lineup.mts";
import { migrate } from "../lib/migrate.ts";
import { databaseUrl } from "../lib/db-url.ts";

const url = databaseUrl();
if (!url) {
  console.error("DATABASE_URL is missing. Copy .env.example to .env.local and set it (on a host, add it to the app's environment variables).");
  process.exit(1);
}

// Create the database itself if it doesn't exist yet.
const parsed = new URL(url);
const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
  console.error(`Database name "${dbName}" in DATABASE_URL should only use letters, numbers and _.`);
  process.exit(1);
}
const serverUrl = new URL(url);
serverUrl.pathname = "/";
try {
  const admin = await mysql.createConnection({ uri: serverUrl.toString() });
  try {
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally { await admin.end(); }
  console.log(`✓ Database ${dbName} ready`);
} catch (e) {
  // Hosted MySQL often doesn't let apps create databases. That's fine if it already exists; the next step will tell.
  const err = e as { code?: string; message: string };
  console.log(`• Skipped creating database ${dbName} (${err.code ?? err.message})`);
}

const db = await mysql.createConnection({ uri: url, multipleStatements: true, charset: "utf8mb4" }).catch((e: { code?: string; message: string }) => {
  console.error(e.code === "ER_ACCESS_DENIED_ERROR" ? "MySQL refused the username or password in DATABASE_URL. Check them and try again."
    : e.code === "ER_BAD_DB_ERROR" ? `Database ${dbName} doesn't exist. Create it in MySQL (or your host's database panel) first.`
    : e.code === "ECONNREFUSED" || e.code === "ENOTFOUND" || e.code === "ETIMEDOUT" ? `Couldn't reach MySQL (${e.code}). Is it running, and is the host in DATABASE_URL right?`
    : `Couldn't connect to MySQL: ${e.message}`);
  process.exit(1);
});
const sql = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
await db.query(sql);
for (const d of await migrate((s, p) => db.query(s, p as never[]))) console.log(`✓ Upgraded: ${d}`);
console.log("✓ Tables ready");

const count = async (t: string) => ((await db.query(`SELECT COUNT(*) AS n FROM ${t}`))[0] as { n: number }[])[0].n;

// Admin
const adminEmail = (process.env.ADMIN_EMAIL || "admin@annamayi.local").toLowerCase();
const [adminRows] = await db.query("SELECT id FROM users WHERE email = ?", [adminEmail]);
if (!(adminRows as unknown[]).length) {
  const generated = !process.env.ADMIN_PASSWORD;
  const pw = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
  await db.query("INSERT INTO users (email, name, password_hash, role) VALUES (?, 'Annamayi Admin', ?, 'admin')", [adminEmail, await bcrypt.hash(pw, 11)]);
  console.log(`✓ Admin account: ${adminEmail}${generated ? `  password: ${pw}  (shown once, change it or set ADMIN_PASSWORD)` : " (password from ADMIN_PASSWORD)"}`);
} else {
  console.log(`• Admin ${adminEmail} already exists`);
}

// The Annamayi kitchen and its launch range (pickles and cookies). Safe to run again: only adds what's missing.
for (const line of await syncLineup((sql, params) => db.query(sql, params as never[]))) console.log(`✓ ${line}`);

await db.end();
console.log("Done.");
