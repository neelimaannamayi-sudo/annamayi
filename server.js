// Startup file for cPanel "Setup Node.js App" (Phusion Passenger) and other hosts that run one JS file.
// Set "Application startup file" to server.js. It serves the ready-built site in .next on the port the host gives,
// and creates / upgrades the database tables in the background (safe every time), so no terminal is needed.
const { createServer } = require("node:http");
const { existsSync } = require("node:fs");
const { spawn } = require("node:child_process");
const path = require("node:path");

process.chdir(__dirname);
process.env.NODE_ENV = "production";
const port = Number(process.env.PORT) || 3000;

if (!existsSync(path.join(__dirname, ".next", "BUILD_ID"))) {
  console.error("[server] No build found (.next folder missing). Run the \"build\" script (npm run build) first, then restart the app.");
}

const next = require("next");
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => console.log(`[server] Annamayi ready on port ${port}`));

  if (process.env.SKIP_DB_SETUP !== "1") {
    const envFile = existsSync(path.join(__dirname, ".env.local")) ? ["--env-file=.env.local"] : [];
    const setup = spawn(process.execPath, ["--experimental-strip-types", "--no-warnings", ...envFile, "db/setup.mts"], { cwd: __dirname, stdio: "inherit" });
    setup.on("exit", (code) => { if (code !== 0) console.error("[server] Database setup didn't finish (see above). Check the DB_* settings."); });
  }
}).catch((e) => {
  console.error("[server] Couldn't start:", e);
  process.exit(1);
});
