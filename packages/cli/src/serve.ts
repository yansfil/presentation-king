import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { findRunningServer, startDeckServer } from '@presentation-king/server';

/** Locate the built editor UI (monorepo dev or bundled release). */
export async function findEditorDist(): Promise<string | undefined> {
  const candidates = [
    process.env.PK_EDITOR_DIST,
    // Bundled next to the CLI (npm release layout).
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../editor-dist'),
    // Monorepo layout.
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../editor/dist'),
  ].filter((p): p is string => Boolean(p));
  for (const candidate of candidates) {
    try {
      await fs.access(path.join(candidate, 'index.html'));
      return candidate;
    } catch {
      // try next
    }
  }
  return undefined;
}

export interface ServeOptions {
  dir: string;
  port?: number;
  open?: boolean;
}

export async function runServe(opts: ServeOptions): Promise<void> {
  const deckDir = path.resolve(opts.dir);
  const running = await findRunningServer(deckDir);
  let url: string;
  if (running) {
    url = `http://127.0.0.1:${running.port}`;
    console.log(`[presentation-king] reusing running deck server at ${url}`);
  } else {
    const editorDist = await findEditorDist();
    if (!editorDist) {
      console.warn(
        '[presentation-king] editor build not found — API only. Build it with `pnpm --filter @presentation-king/editor build`.',
      );
    }
    const server = await startDeckServer({ deckDir, port: opts.port, editorDist });
    url = server.url;
    console.log(`[presentation-king] editor at ${url} (deck: ${deckDir})`);
    const shutdown = () => {
      server.close().finally(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }
  if (opts.open !== false) {
    const opener =
      process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
    spawn(opener, [url], { stdio: 'ignore', detached: true }).unref();
  }
  if (!running) {
    // Keep the process alive while serving.
    await new Promise(() => undefined);
  }
}
