import { applyOps, OpError, type Op } from './ops.js';
import { diffDecks, formatDigest, type DeckChangeSummary } from './diff.js';
import { newCheckpointId } from './ids.js';
import type { Deck } from './types.js';

/**
 * Shared edit event log (structure lock): the human undo lane, agent
 * checkpoints, the user-change digest, and the diff view are all derived
 * from this single log.
 *
 * Lanes never mix (R4/AC4):
 *  - human edits are undone/redone one event at a time (Cmd+Z lane)
 *  - agent batches become checkpoints, reverted only via checkpoint restore
 */

export type Actor = 'human' | 'agent';

export type EditEventKind = 'edit' | 'undo' | 'redo' | 'restore';

export interface EditEvent {
  seq: number;
  ts: number;
  actor: Actor;
  kind: EditEventKind;
  ops: Op[];
  inverseOps: Op[];
  /** For agent 'edit' events: the checkpoint this batch created. */
  checkpointId?: string;
  /** For 'undo'/'redo': the seq of the human edit event affected. */
  targetSeq?: number;
  /** For 'restore': the checkpoint restored. */
  restoredCheckpointId?: string;
  label?: string;
  /** Deck state after this event applied (in-memory acceleration). */
  after: Deck;
}

export interface Checkpoint {
  id: string;
  seq: number;
  ts: number;
  label: string;
  /** Deck state just before the agent batch. Restore returns to this. */
  before: Deck;
  /** Deck state right after the agent batch (diff view). */
  after: Deck;
}

export interface UndoResult {
  ok: boolean;
  deck: Deck;
  /** Set when the target of the undo no longer exists (no-op + notice). */
  skippedReason?: string;
  event?: EditEvent;
}

export interface HistoryRange {
  kind: 'checkpoint' | 'session';
  /** checkpoint id, or "session-<n>" for human edit sessions. */
  id: string;
  label: string;
  startTs: number;
  endTs: number;
  before: Deck;
  after: Deck;
  summary: DeckChangeSummary;
  eventSeqs: number[];
}

export interface HistorySnapshot {
  initialDeck: Deck;
  events: EditEvent[];
  checkpoints: Checkpoint[];
  digestBaseline: Deck;
  seqCounter: number;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

/** History bounds: keeps history.json and memory from growing forever. */
export const MAX_HISTORY_EVENTS = 500;
export const MAX_CHECKPOINTS = 100;

export class HistoryLog {
  private deckState: Deck;
  private initialDeck: Deck;
  private events: EditEvent[] = [];
  private checkpoints: Checkpoint[] = [];
  /** Seqs of human 'edit'/'redo' events available to undo, in order. */
  private undoStack: number[] = [];
  private redoStack: number[] = [];
  /** Digest baseline: deck at the last agent boundary or last ack (D3). */
  private digestBaseline: Deck;
  private seqCounter = 0;

  constructor(deck: Deck) {
    this.deckState = clone(deck);
    this.initialDeck = clone(deck);
    this.digestBaseline = clone(deck);
  }

  get deck(): Deck {
    return this.deckState;
  }

  get allEvents(): readonly EditEvent[] {
    return this.events;
  }

  get allCheckpoints(): readonly Checkpoint[] {
    return this.checkpoints;
  }

  private record(event: Omit<EditEvent, 'seq' | 'ts' | 'after'>, after: Deck): EditEvent {
    const full: EditEvent = {
      ...event,
      seq: ++this.seqCounter,
      ts: Date.now(),
      after: clone(after),
    };
    this.events.push(full);
    this.deckState = after;
    this.trim();
    return full;
  }

  /** Cap history size: advance the initial deck past dropped events. */
  private trim(): void {
    while (this.events.length > MAX_HISTORY_EVENTS) {
      const dropped = this.events.shift()!;
      this.initialDeck = clone(dropped.after);
      this.undoStack = this.undoStack.filter((seq) => seq !== dropped.seq);
      this.redoStack = this.redoStack.filter((seq) => seq !== dropped.seq);
    }
    while (this.checkpoints.length > MAX_CHECKPOINTS) {
      this.checkpoints.shift();
    }
  }

  /** Human edit (editor op batch). Feeds the Cmd+Z lane. */
  applyHuman(ops: Op[], label?: string): { deck: Deck; event: EditEvent } {
    const { deck, inverseOps } = applyOps(this.deckState, ops);
    const event = this.record({ actor: 'human', kind: 'edit', ops, inverseOps, label }, deck);
    this.undoStack.push(event.seq);
    this.redoStack = [];
    return { deck, event };
  }

  /** Agent apply_ops batch: records an event and creates a checkpoint. */
  applyAgent(ops: Op[], label?: string): { deck: Deck; event: EditEvent; checkpoint: Checkpoint } {
    const before = clone(this.deckState);
    const { deck, inverseOps } = applyOps(this.deckState, ops);
    const checkpointId = newCheckpointId();
    const event = this.record(
      { actor: 'agent', kind: 'edit', ops, inverseOps, checkpointId, label },
      deck,
    );
    const checkpoint: Checkpoint = {
      id: checkpointId,
      seq: event.seq,
      ts: event.ts,
      label: label ?? `Agent change (${ops.length} op${ops.length === 1 ? '' : 's'})`,
      before,
      after: clone(deck),
    };
    this.checkpoints.push(checkpoint);
    // An agent boundary closes the current human edit session (D3).
    this.digestBaseline = clone(deck);
    return { deck, event, checkpoint };
  }

  /** Cmd+Z: undo the most recent human edit only (never agent changes). */
  undo(): UndoResult {
    while (this.undoStack.length > 0) {
      const seq = this.undoStack.pop()!;
      const target = this.events.find((e) => e.seq === seq);
      if (!target) continue;
      try {
        const { deck } = applyOps(this.deckState, target.inverseOps);
        const event = this.record(
          {
            actor: 'human',
            kind: 'undo',
            ops: target.inverseOps,
            inverseOps: target.ops,
            targetSeq: seq,
            label: target.label,
          },
          deck,
        );
        this.redoStack.push(seq);
        return { ok: true, deck, event };
      } catch (err) {
        if (err instanceof OpError) {
          // Target no longer exists (e.g. agent replaced it): no-op + notice,
          // then keep this entry consumed (deferred decision in PRD §10).
          return {
            ok: false,
            deck: this.deckState,
            skippedReason: `undo target no longer exists: ${err.message}`,
          };
        }
        throw err;
      }
    }
    return { ok: false, deck: this.deckState, skippedReason: 'nothing to undo' };
  }

  redo(): UndoResult {
    while (this.redoStack.length > 0) {
      const seq = this.redoStack.pop()!;
      const target = this.events.find((e) => e.seq === seq);
      if (!target) continue;
      try {
        const { deck } = applyOps(this.deckState, target.ops);
        const event = this.record(
          {
            actor: 'human',
            kind: 'redo',
            ops: target.ops,
            inverseOps: target.inverseOps,
            targetSeq: seq,
            label: target.label,
          },
          deck,
        );
        this.undoStack.push(seq);
        return { ok: true, deck, event };
      } catch (err) {
        if (err instanceof OpError) {
          return {
            ok: false,
            deck: this.deckState,
            skippedReason: `redo target no longer exists: ${err.message}`,
          };
        }
        throw err;
      }
    }
    return { ok: false, deck: this.deckState, skippedReason: 'nothing to redo' };
  }

  /** Restore the deck to the state just before the given agent checkpoint. */
  restoreCheckpoint(id: string): { deck: Deck; event: EditEvent } {
    const checkpoint = this.checkpoints.find((c) => c.id === id);
    if (!checkpoint) throw new Error(`checkpoint "${id}" not found`);
    const previous = clone(this.deckState);
    const restored = clone(checkpoint.before);
    const event: EditEvent = {
      seq: ++this.seqCounter,
      ts: Date.now(),
      actor: 'agent',
      kind: 'restore',
      ops: [],
      inverseOps: [],
      restoredCheckpointId: id,
      label: `Restore to before "${checkpoint.label}"`,
      after: clone(restored),
    };
    // Stash the pre-restore state so ranges/diffs can still be derived.
    (event as EditEvent & { beforeRestore?: Deck }).beforeRestore = previous;
    this.events.push(event);
    this.deckState = restored;
    // Restore is an agent-lane boundary: close the digest session.
    this.digestBaseline = clone(restored);
    return { deck: restored, event };
  }

  /** User-change digest since the last agent boundary or ack (AC6). */
  digest(): { summary: DeckChangeSummary; lines: string[] } {
    const summary = diffDecks(this.digestBaseline, this.deckState);
    return { summary, lines: formatDigest(summary) };
  }

  /** Consume (acknowledge) the digest: closes the human edit session. */
  ackDigest(): { summary: DeckChangeSummary; lines: string[] } {
    const result = this.digest();
    this.digestBaseline = clone(this.deckState);
    return result;
  }

  /**
   * Ranges for the diff view (R14): each agent checkpoint batch and each
   * human edit session (consecutive human events between agent boundaries),
   * newest first, each with before/after snapshots and a semantic summary.
   */
  ranges(): HistoryRange[] {
    const out: HistoryRange[] = [];
    let sessionEvents: EditEvent[] = [];
    let sessionCounter = 0;

    const flushSession = () => {
      if (sessionEvents.length === 0) return;
      const first = sessionEvents[0]!;
      const last = sessionEvents[sessionEvents.length - 1]!;
      const beforeIdx = this.events.indexOf(first) - 1;
      const before = beforeIdx >= 0 ? this.events[beforeIdx]!.after : this.initialDeck;
      out.push({
        kind: 'session',
        id: `session-${++sessionCounter}`,
        label: `Your edits (${sessionEvents.length} step${sessionEvents.length === 1 ? '' : 's'})`,
        startTs: first.ts,
        endTs: last.ts,
        before: clone(before),
        after: clone(last.after),
        summary: diffDecks(before, last.after),
        eventSeqs: sessionEvents.map((e) => e.seq),
      });
      sessionEvents = [];
    };

    for (const event of this.events) {
      if (event.actor === 'human') {
        sessionEvents.push(event);
        continue;
      }
      flushSession();
      if (event.kind === 'edit' && event.checkpointId) {
        const cp = this.checkpoints.find((c) => c.id === event.checkpointId);
        if (cp) {
          out.push({
            kind: 'checkpoint',
            id: cp.id,
            label: cp.label,
            startTs: cp.ts,
            endTs: cp.ts,
            before: clone(cp.before),
            after: clone(cp.after),
            summary: diffDecks(cp.before, cp.after),
            eventSeqs: [event.seq],
          });
        }
      } else if (event.kind === 'restore') {
        const before =
          (event as EditEvent & { beforeRestore?: Deck }).beforeRestore ?? this.initialDeck;
        out.push({
          kind: 'checkpoint',
          id: `restore-${event.seq}`,
          label: event.label ?? 'Checkpoint restore',
          startTs: event.ts,
          endTs: event.ts,
          before: clone(before),
          after: clone(event.after),
          summary: diffDecks(before, event.after),
          eventSeqs: [event.seq],
        });
      }
    }
    flushSession();
    return out.reverse();
  }

  /** Serializable state for persistence across server restarts. */
  toSnapshot(): HistorySnapshot {
    return {
      initialDeck: clone(this.initialDeck),
      events: clone(this.events),
      checkpoints: clone(this.checkpoints),
      digestBaseline: clone(this.digestBaseline),
      seqCounter: this.seqCounter,
    };
  }

  static fromSnapshot(snapshot: HistorySnapshot): HistoryLog {
    const log = new HistoryLog(snapshot.initialDeck);
    log.events = clone(snapshot.events);
    log.checkpoints = clone(snapshot.checkpoints);
    log.digestBaseline = clone(snapshot.digestBaseline);
    log.seqCounter = snapshot.seqCounter;
    log.deckState =
      snapshot.events.length > 0
        ? clone(snapshot.events[snapshot.events.length - 1]!.after)
        : clone(snapshot.initialDeck);
    // Rebuild the human undo lane: edits/redos not yet undone.
    const undone = new Set<number>();
    for (const e of snapshot.events) {
      if (e.kind === 'undo' && e.targetSeq !== undefined) undone.add(e.targetSeq);
      if (e.kind === 'redo' && e.targetSeq !== undefined) undone.delete(e.targetSeq);
    }
    log.undoStack = snapshot.events
      .filter((e) => e.actor === 'human' && e.kind === 'edit' && !undone.has(e.seq))
      .map((e) => e.seq);
    log.redoStack = [];
    return log;
  }
}
