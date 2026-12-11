import { spawnSync } from "node:child_process";

const python = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");
const createEnvironment = spawnSync(python, ["-m", "venv", ".venv"], { stdio: "inherit" });
if (createEnvironment.status !== 0) process.exit(createEnvironment.status ?? 1);

const pip = process.platform === "win32" ? ".venv/Scripts/pip.exe" : ".venv/bin/pip";
const installDependencies = spawnSync(pip, ["install", "-r", "requirements.txt"], { stdio: "inherit" });
process.exit(installDependencies.status ?? 1);
