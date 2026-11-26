// Production start: `npm start`.
// 1. Builds the site if no build exists yet (some hosts only run `npm install` and `npm start`).
// 2. Starts Next.js on the host's PORT straight away (so health checks pass), listening on all interfaces.
// 3. Meanwhile creates / upgrades the database tables (safe every time), so no terminal is needed on the host.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const node = process.execPath;
const nextBin = "node_modules/next/dist/bin/next";
const envFile = existsSync(".env.local") ? ["--env-file=.env.local"] : [];

if (!existsSync(".next/BUILD_ID")) {
  console.log("[start] No build found, running next build…");
  const b = spawnSync(node, [nextBin, "build", "--webpack"], { stdio: "inherit" });
  if (b.status !== 0) process.exit(b.status ?? 1);
}

const port = process.env.PORT || "3000";
console.log(`[start] Starting Annamayi on port ${port}`);
// Start listening straight away so the host's health check gets an answer; set up the database alongside.
const app = spawn(node, [nextBin, "start", "-H", "0.0.0.0", "-p", port], { stdio: "inherit", env: { ...process.env, NODE_ENV: "production" } });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => app.kill(sig));
app.on("exit", (code) => process.exit(code ?? 0));

if (process.env.SKIP_DB_SETUP !== "1") {
  const setup = spawn(node, ["--experimental-strip-types", "--no-warnings", ...envFile, "db/setup.mts"], { stdio: "inherit" });
  setup.on("exit", (code) => {
    if (code !== 0) console.error("[start] Database setup didn't finish (see above). The site is running but can't show the shop until the database settings are fixed.");
  });
}
