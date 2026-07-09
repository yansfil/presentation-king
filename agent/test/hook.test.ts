import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

/** V7 — R12/AC12: the hook snippet runs standalone on a fixture digest. */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const hookScript = path.join(repoRoot, 'packages/cli/hooks/inject-digest.mjs');

function runHook(deckDir: string): string {
  return execFileSync(process.execPath, [hookScript, deckDir], { encoding: 'utf8' });
}

function makeDeckDir(digest?: unknown): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pk-hook-'));
  if (digest !== undefined) {
    mkdirSync(path.join(dir, '.pk'), { recursive: true });
    writeFileSync(path.join(dir, '.pk', 'digest.json'), JSON.stringify(digest));
  }
  return dir;
}

describe('session-start hook snippet', () => {
  test('prints a summary for an unconsumed digest', () => {
    const dir = makeDeckDir({
      updatedAt: new Date().toISOString(),
      deckTitle: 'Quarterly review',
      isEmpty: false,
      lines: [
        'element el-title (text, slide sl-one): moved, resized',
        'element el-box (shape, slide sl-one): style',
      ],
    });
    const out = runHook(dir);
    expect(out).toContain('Quarterly review');
    expect(out).toContain('el-title');
    expect(out).toContain('moved, resized');
    expect(out).toContain('ack_user_changes');
  });

  test('stays silent when the digest is consumed/empty', () => {
    const dir = makeDeckDir({ updatedAt: '', deckTitle: 'x', isEmpty: true, lines: [] });
    expect(runHook(dir)).toBe('');
  });

  test('stays silent (exit 0) when no digest file exists', () => {
    const dir = makeDeckDir();
    expect(runHook(dir)).toBe('');
  });

  test('end-to-end: a real human edit produces a digest the hook reports', async () => {
    const { DeckStore } = await import('@presentation-king/server');
    const dir = makeDeckDir();
    writeFileSync(
      path.join(dir, 'deck.json'),
      JSON.stringify({
        version: 1,
        meta: { title: 'Hook e2e', designSet: 'minimal-light' },
        canvas: { width: 1280, height: 720 },
        slides: [
          {
            id: 'sl-h',
            elements: [{ id: 'el-h', type: 'text', x: 10, y: 10, w: 100, h: 40, text: 'hi' }],
          },
        ],
      }),
    );
    const store = await DeckStore.open(dir);
    await store.applyHuman(
      store.parseOps([
        { type: 'update_element', slideId: 'sl-h', elementId: 'el-h', patch: { x: 99 } },
      ]),
    );
    const out = runHook(dir);
    expect(out).toContain('Hook e2e');
    expect(out).toContain('el-h');
    expect(out).toContain('moved');
  });
});
