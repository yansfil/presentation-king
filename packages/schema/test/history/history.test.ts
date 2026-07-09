import { describe, expect, test } from 'vitest';
import { HistoryLog, type Op } from '@presentation-king/schema';
import { validDeck } from '../fixtures.js';

const moveTitle = (x: number): Op => ({
  type: 'update_element',
  slideId: 'sl-one',
  elementId: 'el-title',
  patch: { x },
});

describe('human undo lane (R4/AC4)', () => {
  test('Cmd+Z undoes only the last human edit', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(200)]);
    log.applyHuman([moveTitle(300)]);
    const result = log.undo();
    expect(result.ok).toBe(true);
    expect(log.deck.slides[0]!.elements[0]!.x).toBe(200);
  });

  test('undo does not touch agent changes (lane separation)', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(200)]);
    // Agent moves the box afterwards.
    log.applyAgent([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-box', patch: { y: 500 } },
    ]);
    const result = log.undo();
    expect(result.ok).toBe(true);
    // Human edit reverted...
    expect(log.deck.slides[0]!.elements[0]!.x).toBe(120);
    // ...agent change untouched.
    expect(log.deck.slides[0]!.elements[1]!.y).toBe(500);
  });

  test('redo restores the undone human edit', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(200)]);
    log.undo();
    const result = log.redo();
    expect(result.ok).toBe(true);
    expect(log.deck.slides[0]!.elements[0]!.x).toBe(200);
  });

  test('new human edit clears the redo stack', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(200)]);
    log.undo();
    log.applyHuman([moveTitle(400)]);
    const result = log.redo();
    expect(result.ok).toBe(false);
  });

  test('undo whose target was deleted by the agent is a no-op with notice', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(200)]);
    log.applyAgent([{ type: 'remove_element', slideId: 'sl-one', elementId: 'el-title' }]);
    const result = log.undo();
    expect(result.ok).toBe(false);
    expect(result.skippedReason).toContain('no longer exists');
    // Deck unchanged by the failed undo.
    expect(log.deck.slides[0]!.elements.some((e) => e.id === 'el-title')).toBe(false);
  });
});

describe('agent checkpoints (R4/AC4)', () => {
  test('agent batch creates a checkpoint; restore reverts to before the batch', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(250)]);
    const { checkpoint } = log.applyAgent(
      [
        { type: 'update_element', slideId: 'sl-one', elementId: 'el-box', patch: { x: 700 } },
        {
          type: 'add_element',
          slideId: 'sl-two',
          element: { id: 'el-new', type: 'text', x: 10, y: 10, w: 100, h: 40, text: 'hi' },
        },
      ],
      'Restyle box',
    );
    expect(log.allCheckpoints).toHaveLength(1);

    const { deck } = log.restoreCheckpoint(checkpoint.id);
    // Agent changes reverted…
    expect(deck.slides[0]!.elements[1]!.x).toBe(100);
    expect(deck.slides[1]!.elements.some((e) => e.id === 'el-new')).toBe(false);
    // …human edit made before the checkpoint is preserved.
    expect(deck.slides[0]!.elements[0]!.x).toBe(250);
  });
});

describe('user-change digest (AC6)', () => {
  test('digest reports element ids and change kinds since last checkpoint', () => {
    const log = new HistoryLog(validDeck());
    log.applyAgent([moveTitle(130)], 'Initial layout');
    log.applyHuman([moveTitle(320)]);
    log.applyHuman([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-box', patch: { fill: '#123456' } },
    ]);
    const { summary, lines } = log.digest();
    const ids = summary.elements.map((e) => e.elementId).sort();
    expect(ids).toEqual(['el-box', 'el-title']);
    const title = summary.elements.find((e) => e.elementId === 'el-title')!;
    expect(title.kinds).toContain('moved');
    const box = summary.elements.find((e) => e.elementId === 'el-box')!;
    expect(box.kinds).toContain('style');
    expect(lines.length).toBe(2);
  });

  test('after consume, re-query returns empty', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(320)]);
    const first = log.ackDigest();
    expect(first.summary.isEmpty).toBe(false);
    const second = log.digest();
    expect(second.summary.isEmpty).toBe(true);
  });

  test('agent checkpoint closes the session (digest resets)', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([moveTitle(320)]);
    log.applyAgent([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-box', patch: { y: 410 } },
    ]);
    expect(log.digest().summary.isEmpty).toBe(true);
  });
});

describe('diff computation (R14/AC14)', () => {
  test('classifies add/remove/move/style precisely', () => {
    const log = new HistoryLog(validDeck());
    const { checkpoint } = log.applyAgent([
      {
        type: 'add_element',
        slideId: 'sl-one',
        element: { id: 'el-added', type: 'text', x: 20, y: 20, w: 200, h: 40, text: 'new' },
      },
      { type: 'remove_element', slideId: 'sl-two', elementId: 'el-img' },
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { x: 500, y: 210 } },
      {
        type: 'update_element',
        slideId: 'sl-one',
        elementId: 'el-box',
        patch: { fill: 'token:accent' },
      },
    ]);
    const range = log.ranges().find((r) => r.id === checkpoint.id)!;
    const byId = new Map(range.summary.elements.map((e) => [e.elementId, e.kinds]));
    expect(byId.get('el-added')).toEqual(['added']);
    expect(byId.get('el-img')).toEqual(['removed']);
    expect(byId.get('el-title')).toEqual(['moved']);
    expect(byId.get('el-box')).toEqual(['style']);
  });

  test('resize vs move vs text are distinguished', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { w: 900, h: 140 } },
    ]);
    log.applyHuman([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-title', patch: { text: 'Hi!' } },
    ]);
    const session = log.ranges().find((r) => r.kind === 'session')!;
    const title = session.summary.elements.find((e) => e.elementId === 'el-title')!;
    expect(title.kinds).toContain('resized');
    expect(title.kinds).toContain('text');
    expect(title.kinds).not.toContain('moved');
  });

  test('slide operations are classified', () => {
    const log = new HistoryLog(validDeck());
    log.applyHuman([
      {
        type: 'add_slide',
        slide: { id: 'sl-three', elements: [] },
        index: 1,
      },
    ]);
    log.applyHuman([{ type: 'move_slide', slideId: 'sl-two', index: 0 }]);
    const session = log.ranges().find((r) => r.kind === 'session')!;
    const kindsById = new Map(session.summary.slides.map((s) => [s.slideId, s.kinds]));
    expect(kindsById.get('sl-three')).toEqual(['added']);
    expect(kindsById.get('sl-two')).toContain('moved');
  });

  test('ranges alternate checkpoint/session with before/after snapshots', () => {
    const log = new HistoryLog(validDeck());
    log.applyAgent([moveTitle(140)], 'Agent pass 1');
    log.applyHuman([moveTitle(500)]);
    log.applyHuman([
      { type: 'update_element', slideId: 'sl-one', elementId: 'el-box', patch: { x: 140 } },
    ]);
    log.applyAgent([moveTitle(600)], 'Agent pass 2');

    const ranges = log.ranges();
    expect(ranges.map((r) => r.kind)).toEqual(['checkpoint', 'session', 'checkpoint']);
    const session = ranges[1]!;
    expect(session.before.slides[0]!.elements[0]!.x).toBe(140);
    expect(session.after.slides[0]!.elements[0]!.x).toBe(500);
    expect(session.eventSeqs).toHaveLength(2);
  });
});

describe('persistence round-trip', () => {
  test('snapshot/restore preserves deck, checkpoints, digest, and undo lane', () => {
    const log = new HistoryLog(validDeck());
    log.applyAgent([moveTitle(150)], 'Agent');
    log.applyHuman([moveTitle(350)]);
    const revived = HistoryLog.fromSnapshot(log.toSnapshot());
    expect(revived.deck.slides[0]!.elements[0]!.x).toBe(350);
    expect(revived.allCheckpoints).toHaveLength(1);
    expect(revived.digest().summary.isEmpty).toBe(false);
    const undo = revived.undo();
    expect(undo.ok).toBe(true);
    expect(revived.deck.slides[0]!.elements[0]!.x).toBe(150);
  });
});

describe('history bounds (R5-03)', () => {
  test('event log is capped and undo still works near the horizon', async () => {
    const { MAX_HISTORY_EVENTS } = await import('@presentation-king/schema');
    const log = new HistoryLog(validDeck());
    for (let i = 0; i < MAX_HISTORY_EVENTS + 150; i++) {
      log.applyHuman([moveTitle(120 + i)]);
    }
    const snapshot = log.toSnapshot();
    expect(snapshot.events.length).toBeLessThanOrEqual(MAX_HISTORY_EVENTS);
    // Recent edits remain undoable.
    const result = log.undo();
    expect(result.ok).toBe(true);
    expect(log.deck.slides[0]!.elements[0]!.x).toBe(120 + MAX_HISTORY_EVENTS + 148);
    // Snapshot round-trips after trimming.
    const revived = HistoryLog.fromSnapshot(log.toSnapshot());
    expect(revived.deck.slides[0]!.elements[0]!.x).toBe(log.deck.slides[0]!.elements[0]!.x);
  });
});
