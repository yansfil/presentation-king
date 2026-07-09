import type {
  DeckChangeSummary,
  DeckIssue,
  EditorDeck,
  Op,
  PinnedSelection,
} from '@presentation-king/schema';
import type { DesignSet } from '@presentation-king/design-sets';

export interface DeckPayload {
  deck: EditorDeck;
  issues: DeckIssue[];
  hasBrokenContent: boolean;
  revision: number;
}

export interface RangeSummary {
  kind: 'checkpoint' | 'session';
  id: string;
  label: string;
  startTs: number;
  endTs: number;
  summary: DeckChangeSummary;
  eventSeqs: number[];
}

export interface RangeDetail extends RangeSummary {
  before: EditorDeck;
  after: EditorDeck;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const body = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const api = {
  deck: () => request<DeckPayload>('/api/deck'),
  designSets: () => request<{ sets: DesignSet[] }>('/api/design-sets'),
  applyOps: (ops: Op[], label?: string) =>
    post<{ revision: number }>('/api/ops', { ops, label }),
  undo: () => post<{ ok: boolean; skippedReason?: string }>('/api/undo'),
  redo: () => post<{ ok: boolean; skippedReason?: string }>('/api/redo'),
  checkpoints: () =>
    request<{ checkpoints: { id: string; ts: number; label: string }[] }>('/api/checkpoints'),
  restoreCheckpoint: (id: string) =>
    post<{ revision: number }>(`/api/checkpoints/${encodeURIComponent(id)}/restore`),
  ranges: () => request<{ ranges: RangeSummary[] }>('/api/ranges'),
  rangeDetail: (id: string) =>
    request<{ range: RangeDetail }>(`/api/ranges/${encodeURIComponent(id)}`),
  selection: () =>
    request<{
      pin: PinnedSelection | null;
      agentWaiting: boolean;
      agents: { name: string; lastSeen: number }[];
    }>('/api/selection'),
  setPin: (pin: PinnedSelection | null) =>
    request<{ ok: boolean }>('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pin }),
    }),
  guide: (scope: 'global' | 'deck') =>
    request<{ content: string }>(`/api/guide?scope=${scope}`),
  saveGuide: (scope: 'global' | 'deck', content: string) =>
    request<{ ok: boolean }>('/api/guide', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scope, content }),
    }),
  submitPrompt: (text: string) => post<{ delivered: boolean }>('/api/prompt', { text }),
  uploadAssetUrl: (url: string) => post<{ src: string }>('/api/assets', { url }),
  uploadAssetFile: (name: string, dataBase64: string) =>
    post<{ src: string }>('/api/assets', { name, dataBase64 }),
};

/** Subscribe to server pushes; reconnects with backoff. */
export function connectWs(onEvent: (event: { type: string; [k: string]: unknown }) => void): () => void {
  let closed = false;
  let socket: WebSocket | null = null;
  let retry = 500;

  const open = () => {
    if (closed) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    socket = new WebSocket(`${proto}://${location.host}/ws`);
    socket.onmessage = (e) => {
      try {
        onEvent(JSON.parse(e.data as string));
      } catch {
        // ignore malformed pushes
      }
    };
    socket.onopen = () => {
      retry = 500;
    };
    socket.onclose = () => {
      if (!closed) setTimeout(open, (retry = Math.min(retry * 2, 8000)));
    };
  };
  open();
  return () => {
    closed = true;
    if (socket) {
      if (socket.readyState === WebSocket.CONNECTING) {
        // Closing a still-connecting socket logs a browser warning; wait
        // for open (or error) before closing.
        socket.onopen = () => socket?.close();
        socket.onerror = () => socket?.close();
      } else {
        socket.close();
      }
    }
  };
}
