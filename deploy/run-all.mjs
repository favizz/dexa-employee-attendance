// Starts the four services in one container. If any of them exits, stop the rest and exit,
// so the host (Render) restarts the whole container instead of leaving it half-working.
import { spawn } from 'node:child_process';

const port = process.env.PORT ?? '10000';
const env = {
  ...process.env,
  GATEWAY_PORT: port,
  AUTH_HOST: '127.0.0.1', AUTH_PORT: '4001',
  EMPLOYEE_HOST: '127.0.0.1', EMPLOYEE_PORT: '4002',
  ATTENDANCE_HOST: '127.0.0.1', ATTENDANCE_PORT: '4003',
};
// The free instance has 512 MB for all four processes.
const heap = { auth: 96, employee: 96, attendance: 128, gateway: 128 };

const children = Object.entries(heap).map(([name, mb]) => {
  const child = spawn('node', [`--max-old-space-size=${mb}`, `dist/apps/${name}/main.js`], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  const prefix = (stream, out) => stream.on('data', (d) => out.write(String(d).replace(/^(?=.)/gm, `[${name}] `)));
  prefix(child.stdout, process.stdout);
  prefix(child.stderr, process.stderr);
  child.on('exit', (code, signal) => {
    console.error(`[run-all] ${name} exited (${signal ?? code}); stopping the container`);
    shutdown(1);
  });
  return child;
});

let stopping = false;
function shutdown(code) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.exitCode === null) c.kill('SIGTERM');
  setTimeout(() => process.exit(code), 3000).unref();
}
process.on('SIGTERM', () => shutdown(0));
process.on('SIGINT', () => shutdown(0));
