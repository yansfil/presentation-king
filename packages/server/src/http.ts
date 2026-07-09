import { promises as fs } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { OpError, type PinnedSelection } from '@presentation-king/schema';
import { listDesignSets } from '@presentation-king/design-sets';
import { BlastRadiusError, type DeckStore } from './deck-store.js';
import { UserInputError } from './errors.js';
import { localizeImageUrl, saveAsset } from './assets.js';
import { mergedGuidelines, readGuide, writeGuide } from './guidelines.js';
import { screenshotSlide } from './screenshot.js';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(payload);
}

async function readBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw);
}

async function serveFile(res: http.ServerResponse, filePath: string): Promise<boolean> {
  try {
    const data = await fs.readFile(filePath);
    res.writeHead(200, {
      'content-type': MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

export interface HttpServerOptions {
  store: DeckStore;
  /** Editor production build to serve at / (optional in dev). */
  editorDist?: string;
}

export function createHttpServer(opts: HttpServerOptions): http.Server {
  const { store, editorDist } = opts;

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      if (err instanceof BlastRadiusError) {
        json(res, 409, { error: message, violations: err.violations, blastRadius: true });
      } else if (err instanceof OpError) {
        json(res, 400, { error: message, opIndex: err.opIndex });
      } else if (err instanceof UserInputError) {
        json(res, 400, { error: message });
      } else if (!res.headersSent) {
        json(res, 500, { error: message });
      } else {
        res.end();
      }
    });
  });

  async function handle(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const route = `${req.method} ${url.pathname}`;

    // ---- API ----
    if (route === 'GET /api/health') {
      return json(res, 200, { ok: true, deckDir: store.deckDir, revision: store.revision });
    }
    if (route === 'GET /api/deck') {
      return json(res, 200, store.editorView());
    }
    if (route === 'GET /api/design-sets') {
      return json(res, 200, {
        sets: listDesignSets().map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          tokens: s.tokens,
          styles: s.styles,
          layouts: s.layouts,
          shapeDefaults: s.shapeDefaults,
          background: s.background,
        })),
      });
    }
    if (route === 'POST /api/ops') {
      const body = (await readBody(req)) as { ops?: unknown; label?: string };
      const ops = store.parseOps(body.ops);
      const result = await store.applyHuman(ops, body.label);
      return json(res, 200, result);
    }
    if (route === 'POST /api/agent/ops') {
      const body = (await readBody(req)) as { ops?: unknown; label?: string };
      const ops = store.parseOps(body.ops);
      const result = await store.applyAgent(ops, body.label);
      return json(res, 200, result);
    }
    if (route === 'POST /api/undo') return json(res, 200, await store.undo());
    if (route === 'POST /api/redo') return json(res, 200, await store.redo());
    if (route === 'GET /api/checkpoints') return json(res, 200, { checkpoints: store.checkpoints() });
    if (req.method === 'POST' && /^\/api\/checkpoints\/[^/]+\/restore$/.test(url.pathname)) {
      const id = url.pathname.split('/')[3]!;
      return json(res, 200, await store.restoreCheckpoint(id));
    }
    if (route === 'GET /api/digest') return json(res, 200, store.digest());
    if (route === 'POST /api/digest/ack') return json(res, 200, await store.ackDigest());
    if (route === 'GET /api/ranges') {
      // List without deck snapshots (kept light for the sidebar).
      const ranges = store.ranges().map(({ before: _b, after: _a, ...rest }) => rest);
      return json(res, 200, { ranges });
    }
    if (req.method === 'GET' && /^\/api\/ranges\/[^/]+$/.test(url.pathname)) {
      const id = decodeURIComponent(url.pathname.split('/')[3]!);
      const range = store.ranges().find((r) => r.id === id);
      if (!range) return json(res, 404, { error: `range "${id}" not found` });
      return json(res, 200, { range });
    }
    if (route === 'GET /api/selection') {
      return json(res, 200, {
        pin: store.pin,
        agentWaiting: store.agentWaiting,
        agents: store.connectedAgents,
      });
    }
    if (route === 'POST /api/agent/heartbeat') {
      const body = (await readBody(req)) as { id?: string; name?: string };
      if (!body.id) return json(res, 400, { error: 'id required' });
      store.agentHeartbeat(body.id, body.name ?? 'agent');
      return json(res, 200, { ok: true });
    }
    if (route === 'PUT /api/selection') {
      const body = (await readBody(req)) as { pin?: PinnedSelection | null };
      store.setPin(body.pin ?? null);
      return json(res, 200, { ok: true });
    }
    if (route === 'GET /api/guidelines') {
      return json(res, 200, { merged: await mergedGuidelines(store.deckDir, store.deck) });
    }
    if (route === 'GET /api/guide') {
      const scope = url.searchParams.get('scope') === 'global' ? 'global' : 'deck';
      return json(res, 200, { scope, content: await readGuide(store.deckDir, scope) });
    }
    if (route === 'PUT /api/guide') {
      const body = (await readBody(req)) as { scope?: string; content?: string };
      const scope = body.scope === 'global' ? 'global' : 'deck';
      await writeGuide(store.deckDir, scope, body.content ?? '');
      return json(res, 200, { ok: true });
    }
    if (route === 'POST /api/prompt') {
      const body = (await readBody(req)) as { text?: string };
      if (!body.text || !body.text.trim()) return json(res, 400, { error: 'text required' });
      return json(res, 200, store.submitPrompt(body.text.trim()));
    }
    if (route === 'GET /api/prompt/wait') {
      const timeoutMs = Math.min(
        Math.max(Number(url.searchParams.get('timeoutMs') ?? 55_000), 1_000),
        10 * 60_000,
      );
      const prompt = await store.waitForPrompt(timeoutMs);
      return json(res, 200, prompt ? { status: 'prompt', ...prompt } : { status: 'no_prompt' });
    }
    if (route === 'GET /api/screenshot') {
      const slideId = url.searchParams.get('slide') ?? store.deck.slides[0]?.id;
      if (!slideId) return json(res, 400, { error: 'deck has no slides' });
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      const png = await screenshotSlide(
        store.editorView().deck,
        slideId,
        `http://127.0.0.1:${port}/assets-deck/`,
      );
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(png);
      return;
    }
    if (route === 'POST /api/assets') {
      const body = (await readBody(req)) as { url?: string; name?: string; dataBase64?: string };
      if (body.url) {
        const src = await localizeImageUrl(store.deckDir, body.url);
        return json(res, 200, { src });
      }
      if (body.dataBase64 && body.name) {
        const src = await saveAsset(store.deckDir, body.name, Buffer.from(body.dataBase64, 'base64'));
        return json(res, 200, { src });
      }
      return json(res, 400, { error: 'url or dataBase64+name required' });
    }

    // ---- Deck assets ----
    if (req.method === 'GET' && url.pathname.startsWith('/assets-deck/')) {
      const rel = decodeURIComponent(url.pathname.slice('/assets-deck/'.length));
      const filePath = path.resolve(store.deckDir, rel);
      if (!filePath.startsWith(path.resolve(store.deckDir))) {
        return json(res, 403, { error: 'forbidden' });
      }
      if (await serveFile(res, filePath)) return;
      return json(res, 404, { error: 'asset not found' });
    }

    // ---- Editor static build (production serve) ----
    if (req.method === 'GET' && editorDist) {
      const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const filePath = path.resolve(editorDist, rel);
      if (filePath.startsWith(path.resolve(editorDist)) && (await serveFile(res, filePath))) return;
      // SPA fallback
      if (await serveFile(res, path.join(editorDist, 'index.html'))) return;
    }

    json(res, 404, { error: `no route: ${route}` });
  }

  // ---- WebSocket: push deck/selection/prompt-state updates ----
  const wss = new WebSocketServer({ server, path: '/ws' });
  const unsubscribe = store.subscribe((event) => {
    const payload = JSON.stringify(event);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    }
  });
  server.on('close', () => {
    unsubscribe();
    wss.close();
  });

  return server;
}
