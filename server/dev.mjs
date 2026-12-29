import "./load-env.mjs";
import { spawn } from "node:child_process";

const children = [
  spawn(process.execPath, ["server/index.mjs"], { stdio: "inherit", env: process.env }),
  spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "0.0.0.0"], { stdio: "inherit", env: process.env }),
];
let shuttingDown = false;

function stopChildren(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }
  process.exitCode = code;
}

for (const child of children) child.on("exit", (code) => stopChildren(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => stopChildren(0));
