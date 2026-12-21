import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import electron from 'electron';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const devUrl = 'http://127.0.0.1:5173';

const vite = spawn(npmCommand, ['run', 'dev:renderer', '--', '--host', '127.0.0.1'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

let electronProcess = null;
let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  if (electronProcess && !electronProcess.killed) electronProcess.kill();
  if (!vite.killed) vite.kill();
  process.exitCode = exitCode;
}

async function waitForServer() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(devUrl);
      if (response.ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Vite development server did not start within 30 seconds');
}

async function startElectron() {
  await waitForServer();
  const compile = spawnSync(npmCommand, ['run', 'build:electron'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (compile.status !== 0) {
    stop(1);
    return;
  }
  const electronEnvironment = { ...process.env, VITE_DEV_SERVER_URL: devUrl };
  delete electronEnvironment.ELECTRON_RUN_AS_NODE;
  electronProcess = spawn(String(electron), [root], {
    cwd: root,
    stdio: 'inherit',
    env: electronEnvironment,
  });
  electronProcess.on('exit', (code) => stop(code ?? 0));
}

vite.on('exit', (code) => {
  if (!stopping) stop(code ?? 0);
});
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

startElectron().catch((error) => {
  console.error(error);
  stop(1);
});
