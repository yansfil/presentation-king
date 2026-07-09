import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { Deck } from '@presentation-king/schema';

/**
 * V4 — deck server + MCP integration over the real D1 topology:
 * the MCP stdio process auto-starts a headless deck server (no editor open)
 * and every tool goes through the single write queue.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const mcpBin = path.join(repoRoot, 'packages/server/src/mcp-bin.ts');

function fixtureDeck(): Deck {
  return {
    version: 1,
    meta: { title: 'MCP test deck', designSet: 'minimal-light' },
    canvas: { width: 1280, height: 720 },
    slides: [
      {
        id: 'sl-a',
        elements: [
          { id: 'el-1', type: 'text', x: 100, y: 100, w: 400, h: 80, text: 'One' },
          { id: 'el-2', type: 'text', x: 100, y: 300, w: 400, h: 80, text: 'Two' },
        ],
      },
      {
        id: 'sl-b',
        elements: [{ id: 'el-3', type: 'text', x: 100, y: 100, w: 400, h: 80, text: 'Three' }],
      },
    ],
  };
}

let deckDir: string;
let homeDir: string;
let client: Client;
let serverUrl: string;

function toolText(result: Awaited<ReturnType<Client['callTool']>>): string {
  const content = result.content as { type: string; text?: string }[];
  return content
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('\n');
}

async function httpApi(pathname: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${serverUrl}${pathname}`, init);
  return res.json();
}

beforeAll(async () => {
  deckDir = mkdtempSync(path.join(os.tmpdir(), 'pk-mcp-deck-'));
  homeDir = mkdtempSync(path.join(os.tmpdir(), 'pk-mcp-home-'));
  writeFileSync(path.join(deckDir, 'deck.json'), JSON.stringify(fixtureDeck(), null, 2));
  writeFileSync(path.join(deckDir, 'guide.md'), 'Deck guide: keep it terse.');
  mkdirSync(path.join(homeDir, '.presentation-king'), { recursive: true });
  writeFileSync(
    path.join(homeDir, '.presentation-king', 'guide.md'),
    'Global guide: Korean labels preferred.',
  );

  const transport = new StdioClientTransport({
    command: 'pnpm',
    args: ['exec', 'tsx', mcpBin, '--deck', deckDir],
    cwd: repoRoot,
    env: { ...process.env, PK_HOME_DIR: homeDir } as Record<string, string>,
    stderr: 'pipe',
  });
  client = new Client({ name: 'vitest', version: '0.0.0' });
  await client.connect(transport);

  // The MCP process auto-started a headless deck server; find it.
  for (let i = 0; i < 50; i++) {
    try {
      const info = JSON.parse(readFileSync(path.join(deckDir, '.pk', 'server.json'), 'utf8'));
      serverUrl = `http://127.0.0.1:${info.port}`;
      const health = (await httpApi('/api/health')) as { ok: boolean };
      if (health.ok) break;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  expect(serverUrl).toBeDefined();
}, 60_000);

afterAll(async () => {
  await client?.close();
});

describe('D1 topology', () => {
  test('headless auto-start: apply_ops works with no editor open', async () => {
    const result = await client.callTool({
      name: 'apply_ops',
      arguments: {
        ops: [
          { type: 'update_element', slideId: 'sl-a', elementId: 'el-1', patch: { x: 200 } },
        ],
        label: 'Move One right',
      },
    });
    const body = JSON.parse(toolText(result));
    expect(body.ok).toBe(true);
    expect(body.checkpointId).toMatch(/^cp-/);
    // Persisted to deck.json on disk.
    const onDisk = JSON.parse(readFileSync(path.join(deckDir, 'deck.json'), 'utf8')) as Deck;
    expect(onDisk.slides[0]!.elements[0]!.x).toBe(200);
  });

  test('get_deck returns the scene graph', async () => {
    const result = await client.callTool({ name: 'get_deck', arguments: {} });
    const body = JSON.parse(toolText(result));
    expect(body.deck.slides).toHaveLength(2);
    expect(body.deck.slides[0].elements[0].id).toBe('el-1');
  });
});

describe('blast radius (D2/AC5)', () => {
  test('pinned selection rejects out-of-pin ops and deck stays unchanged', async () => {
    await httpApi('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pin: { elements: [{ slideId: 'sl-a', elementId: 'el-1' }], slideIds: [], note: 'fix this title' },
      }),
    });
    const before = readFileSync(path.join(deckDir, 'deck.json'), 'utf8');

    const result = await client.callTool({
      name: 'apply_ops',
      arguments: {
        ops: [{ type: 'update_element', slideId: 'sl-a', elementId: 'el-2', patch: { x: 999 } }],
      },
    });
    expect(result.isError).toBe(true);
    expect(toolText(result)).toContain('blast radius');

    const after = readFileSync(path.join(deckDir, 'deck.json'), 'utf8');
    expect(after).toBe(before);
  });

  test('ops inside the pin are allowed', async () => {
    const result = await client.callTool({
      name: 'apply_ops',
      arguments: {
        ops: [{ type: 'update_element', slideId: 'sl-a', elementId: 'el-1', patch: { y: 150 } }],
      },
    });
    expect(JSON.parse(toolText(result)).ok).toBe(true);
  });

  test('deck-level ops are rejected while pinned', async () => {
    const result = await client.callTool({
      name: 'apply_ops',
      arguments: { ops: [{ type: 'set_theme', theme: 'dark-tech' }] },
    });
    expect(result.isError).toBe(true);
  });

  test('without a pin the whole deck is writable', async () => {
    await httpApi('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pin: null }),
    });
    const result = await client.callTool({
      name: 'apply_ops',
      arguments: {
        ops: [
          { type: 'update_element', slideId: 'sl-b', elementId: 'el-3', patch: { x: 50 } },
          { type: 'set_theme', theme: 'dark-tech' },
        ],
      },
    });
    expect(JSON.parse(toolText(result)).ok).toBe(true);
    // Reset theme for later assertions.
    await client.callTool({
      name: 'apply_ops',
      arguments: { ops: [{ type: 'set_theme', theme: 'minimal-light' }] },
    });
  });
});

describe('selection + note exposure (R6/AC7)', () => {
  test('get_selection returns pinned ids and the user note verbatim', async () => {
    await httpApi('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pin: {
          elements: [{ slideId: 'sl-a', elementId: 'el-2' }],
          slideIds: ['sl-b'],
          note: '이 박스만 더 크게',
        },
      }),
    });
    const result = await client.callTool({ name: 'get_selection', arguments: {} });
    const body = JSON.parse(toolText(result));
    expect(body.pin.elements).toEqual([{ slideId: 'sl-a', elementId: 'el-2' }]);
    expect(body.pin.slideIds).toEqual(['sl-b']);
    expect(body.pin.note).toBe('이 박스만 더 크게');
    await httpApi('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pin: null }),
    });
  });
});

describe('guidelines merge (R7/AC8)', () => {
  test('get_guidelines merges global + deck + design set instructions', async () => {
    const result = await client.callTool({ name: 'get_guidelines', arguments: {} });
    const text = toolText(result);
    expect(text).toContain('Global guide: Korean labels preferred.');
    expect(text).toContain('Deck guide: keep it terse.');
    expect(text).toContain('Minimal Light — agent guidelines');
  });
});

describe('user-change digest (AC6)', () => {
  test('human edits show up in digest; consume empties it', async () => {
    // Simulate the editor: human op through the same write queue.
    await httpApi('/api/ops', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ops: [{ type: 'update_element', slideId: 'sl-a', elementId: 'el-2', patch: { x: 300, y: 310 } }],
      }),
    });

    const digest = await client.callTool({ name: 'get_user_changes', arguments: {} });
    const digestBody = JSON.parse(toolText(digest));
    expect(digestBody.summary.isEmpty).toBe(false);
    const el2 = digestBody.summary.elements.find(
      (e: { elementId: string }) => e.elementId === 'el-2',
    );
    expect(el2.kinds).toContain('moved');

    const ack = await client.callTool({ name: 'ack_user_changes', arguments: {} });
    expect(JSON.parse(toolText(ack)).summary.isEmpty).toBe(false);

    const again = await client.callTool({ name: 'get_user_changes', arguments: {} });
    expect(JSON.parse(toolText(again)).summary.isEmpty).toBe(true);
  });
});

describe('wait_for_prompt (R13/AC13)', () => {
  test('returns no_prompt after timeout to invite re-call', async () => {
    const result = await client.callTool({
      name: 'wait_for_prompt',
      arguments: { timeout_seconds: 1 },
    });
    expect(JSON.parse(toolText(result)).status).toBe('no_prompt');
  });

  test('round-trip: editor prompt reaches the waiting agent with pin info', async () => {
    await httpApi('/api/selection', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        pin: { elements: [{ slideId: 'sl-a', elementId: 'el-1' }], slideIds: [], note: 'attach' },
      }),
    });

    const waiting = client.callTool({
      name: 'wait_for_prompt',
      arguments: { timeout_seconds: 30 },
    });
    // Give the wait a moment to register, then submit from the "editor".
    await new Promise((r) => setTimeout(r, 500));
    const submit = (await httpApi('/api/prompt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '제목을 더 강하게 바꿔줘' }),
    })) as { delivered: boolean };
    expect(submit.delivered).toBe(true);

    const result = await waiting;
    const body = JSON.parse(toolText(result));
    expect(body.status).toBe('prompt');
    expect(body.text).toBe('제목을 더 강하게 바꿔줘');
    expect(body.pin.elements[0].elementId).toBe('el-1');
  });
});

describe('screenshot (R5)', () => {
  test('get_screenshot returns a PNG image', async () => {
    const result = await client.callTool({
      name: 'get_screenshot',
      arguments: { slide: 'sl-a' },
    });
    const content = result.content as { type: string; data?: string; mimeType?: string }[];
    const image = content.find((c) => c.type === 'image');
    expect(image).toBeDefined();
    expect(image!.mimeType).toBe('image/png');
    const buffer = Buffer.from(image!.data!, 'base64');
    // PNG magic bytes
    expect(buffer.subarray(0, 4).toString('hex')).toBe('89504e47');
  }, 60_000);
});
