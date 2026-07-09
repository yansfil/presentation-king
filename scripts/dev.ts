/**
 * `pnpm dev` — starts the deck server (headless) plus the editor Vite dev
 * server on http://localhost:5173. Used directly and by Playwright's
 * webServer for `pnpm test:e2e`.
 *
 * Env:
 *   PK_DECK_DIR     deck folder to serve (default: examples/sample-deck)
 *   PK_SERVER_PORT  deck server port (default: 5177)
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const deckDir = path.resolve(root, process.env.PK_DECK_DIR ?? 'examples/sample-deck');
const serverPort = process.env.PK_SERVER_PORT ?? '5177';

const children: ChildProcess[] = [];

function run(name: string, cmd: string, args: string[], cwd: string, env = {}) {
  const child = spawn(cmd, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  child.on('exit', (code) => {
    console.log(`[dev] ${name} exited (${code})`);
    shutdown(code ?? 0);
  });
  children.push(child);
  return child;
}

function shutdown(code: number) {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const serverEntry = path.join(root, 'packages/server/src/deck-server-bin.ts');
if (existsSync(serverEntry)) {
  run(
    'deck-server',
    'pnpm',
    ['exec', 'tsx', serverEntry, '--deck', deckDir, '--port', serverPort, '--headless'],
    root,
  );
} else {
  console.log('[dev] deck server entry not present yet; starting editor only');
}

run('editor', 'pnpm', ['--filter', '@presentation-king/editor', 'dev'], root, {
  PK_SERVER_PORT: serverPort,
});
