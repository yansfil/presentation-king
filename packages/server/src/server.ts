import { promises as fs } from 'node:fs';
import path from 'node:path';
import { DeckStore } from './deck-store.js';
import { createHttpServer } from './http.js';
import { closeScreenshotBrowser } from './screenshot.js';

/**
 * The single deck server (decision D1): owns the deck state and the write
 * queue; serves the editor UI (HTTP/WS) and the agent API. There is one per
 * deck folder, discovered via <deck>/.pk/server.json.
 */

export interface DeckServer {
  store: DeckStore;
  port: number;
  url: string;
  close(): Promise<void>;
}

export interface DeckServerOptions {
  deckDir: string;
  port?: number;
  /** Editor production build directory to serve at /. */
  editorDist?: string;
}

export function serverInfoPath(deckDir: string): string {
  return path.join(deckDir, '.pk', 'server.json');
}

export interface ServerInfo {
  port: number;
  pid: number;
  startedAt: string;
}

export async function readServerInfo(deckDir: string): Promise<ServerInfo | null> {
  try {
    const raw = await fs.readFile(serverInfoPath(deckDir), 'utf8');
    return JSON.parse(raw) as ServerInfo;
  } catch {
    return null;
  }
}

/** Health-check an advertised server; stale files are ignored. */
export async function findRunningServer(deckDir: string): Promise<ServerInfo | null> {
  const info = await readServerInfo(deckDir);
  if (!info) return null;
  try {
    const res = await fetch(`http://127.0.0.1:${info.port}/api/health`, {
      signal: AbortSignal.timeout(1_500),
    });
    if (res.ok) {
      const body = (await res.json()) as { ok?: boolean; deckDir?: string };
      if (body.ok && path.resolve(body.deckDir ?? '') === path.resolve(deckDir)) return info;
    }
  } catch {
    // Not reachable — stale.
  }
  return null;
}

export async function startDeckServer(opts: DeckServerOptions): Promise<DeckServer> {
  const deckDir = path.resolve(opts.deckDir);
  const store = await DeckStore.open(deckDir);
  const server = createHttpServer({ store, editorDist: opts.editorDist });

  const port = await new Promise<number>((resolve, reject) => {
    server.once('error', reject);
    server.listen(opts.port ?? 0, '127.0.0.1', () => {
      const address = server.address();
      resolve(typeof address === 'object' && address ? address.port : 0);
    });
  });

  const infoFile = serverInfoPath(deckDir);
  await fs.mkdir(path.dirname(infoFile), { recursive: true });
  await fs.writeFile(
    infoFile,
    JSON.stringify({ port, pid: process.pid, startedAt: new Date().toISOString() }, null, 2),
    'utf8',
  );

  return {
    store,
    port,
    url: `http://127.0.0.1:${port}`,
    async close() {
      await closeScreenshotBrowser();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      try {
        const info = await readServerInfo(deckDir);
        if (info && info.pid === process.pid) await fs.unlink(infoFile);
      } catch {
        // best-effort cleanup
      }
    },
  };
}

/**
 * Thin-client entry (D1): reuse a running deck server for this deck, or
 * start one headless in-process. Returns the base URL either way.
 */
export async function ensureDeckServer(
  deckDir: string,
  opts: { editorDist?: string } = {},
): Promise<{ url: string; started: DeckServer | null }> {
  const running = await findRunningServer(deckDir);
  if (running) {
    return { url: `http://127.0.0.1:${running.port}`, started: null };
  }
  const started = await startDeckServer({ deckDir, editorDist: opts.editorDist });
  return { url: started.url, started };
}
