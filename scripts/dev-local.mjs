import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { startTransactionAdapter, startPropertyAdapter, startBackOfficeAdapter } from './local-go-adapters.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const pythonExe = path.join(ROOT, 'services/partner-python/.venv/Scripts/python.exe');
const hasGo = spawnSync('go', ['version'], { stdio: 'ignore' }).status === 0;

const processes = [
  { name: 'identity-node', cmd: 'node', args: ['services/identity-node/src/server.js'], env: { PORT: '5001' } },
  { name: 'compliance-node', cmd: 'node', args: ['services/compliance-node/src/server.js'], env: { PORT: '5003' } },
  {
    name: 'partner-python',
    cmd: pythonExe,
    args: ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '5005'],
    cwd: path.join(ROOT, 'services/partner-python'),
    env: { PYTHONPATH: '.' }
  },
  { name: 'commission-node', cmd: 'node', args: ['services/commission-node/src/server.js'], env: { PORT: '5006' } },
  { name: 'api-gateway', cmd: 'node', args: ['platform/gateway/src/server.js'], env: { PORT: '8088' } },
  { name: 'web-server-koa', cmd: 'node', args: ['apps/web-server/src/server.js'], env: { PORT: '4000', GATEWAY_URL: 'http://127.0.0.1:8088' } }
];

if (hasGo) {
  processes.push(
    { name: 'transaction-go', cmd: 'go', args: ['run', './cmd/server'], cwd: path.join(ROOT, 'services/transaction-go'), env: { PORT: '5002' } },
    { name: 'property-go', cmd: 'go', args: ['run', '.'], cwd: path.join(ROOT, 'services/property-go'), env: { PORT: '5004' } },
    { name: 'backoffice-go', cmd: 'go', args: ['run', '.'], cwd: path.join(ROOT, 'services/backoffice-go'), env: { PORT: '5007' } }
  );
} else {
  console.log('[dev-local] Go toolchain not found on host PATH — launching API-compatible local adapters for ports 5002, 5004, 5007.');
  startTransactionAdapter(5002);
  startPropertyAdapter(5004);
  startBackOfficeAdapter(5007);
}

const children = [];

for (const proc of processes) {
  const child = spawn(proc.cmd, proc.args, {
    cwd: proc.cwd || ROOT,
    env: { ...process.env, ...proc.env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', (d) => process.stdout.write(`[${proc.name}] ${d}`));
  child.stderr.on('data', (d) => process.stderr.write(`[${proc.name}] ${d}`));
  child.on('exit', (code) => console.log(`[${proc.name}] exited with code ${code}`));
  children.push(child);
}

const shutdown = () => {
  for (const c of children) c.kill();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
