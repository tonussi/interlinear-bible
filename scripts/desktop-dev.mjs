#!/usr/bin/env node
// Runs `tauri dev` on its own dev-server port, so this app can run side by side
// with another Tauri/Next app (or another worktree of this one) that already
// holds port 3000.
//
//   npm run desktop:dev              # first free port from 3000 up
//   PORT=4100 npm run desktop:dev    # first free port from 4100 up
//   npm run desktop:dev -- --release # extra args go to `tauri dev`
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function isFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    // no host: binds the same wildcard address `next dev` uses
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

async function findPort(start) {
  for (let port = start; port < start + 100; port++) {
    if (await isFree(port)) return port;
  }
  throw new Error(`no free port between ${start} and ${start + 99}`);
}

const start = Number(process.env.PORT) || 3000;
const port = await findPort(start);

const config = {
  build: {
    devUrl: `http://localhost:${port}`,
    beforeDevCommand: `npm run dev -- --port ${port}`,
  },
};

console.log(`[desktop:dev] dev server on http://localhost:${port}`);

const tauri = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "tauri.cmd" : "tauri");
const child = spawn(tauri, ["dev", "--config", JSON.stringify(config), ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
