import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const virtualEnvPython = process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python";
const python = process.env.PYTHON ?? (existsSync(virtualEnvPython) ? virtualEnvPython : process.platform === "win32" ? "python" : "python3");
const invoiceApi = spawn(python, ["api/invoice.py"], { stdio: "inherit" });
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "dev", ...process.argv.slice(2)], { stdio: "inherit" });
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  invoiceApi.kill();
  vite.kill();
  process.exitCode = code;
}

invoiceApi.on("error", (error) => {
  process.stderr.write(`Could not start Python invoice API: ${error.message}\n`);
  stop(1);
});

invoiceApi.on("exit", (code) => {
  if (!stopping && code !== 0 && code !== null) {
    process.stderr.write("Python invoice API stopped. Install requirements.txt and restart the dev server.\n");
    stop(code);
  }
});

vite.on("error", (error) => {
  process.stderr.write(`Could not start Vite: ${error.message}\n`);
  stop(1);
});

vite.on("exit", (code) => stop(code ?? 0));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
