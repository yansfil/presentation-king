import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  HistoryLog,
  type BrokenElement,
  type EditorDeck,
  checkBlastRadius,
  opSchema,
  parseDeckLenient,
  validateDeck,
  type Deck,
  type DeckChangeSummary,
  type DeckIssue,
  type HistoryRange,
  type Op,
  type PinnedSelection,
} from '@presentation-king/schema';
import { activeThemeId, validationContext } from '@presentation-king/design-sets';
import { localizeOpsAssets } from './assets.js';
import { UserInputError } from './errors.js';

/**
 * DeckStore owns the deck state for one deck folder. Every write — human
 * editor ops, agent apply_ops, undo/redo, checkpoint restore — goes through
 * a single serialized queue (decision D1): atomic, in-arrival-order.
 */

export interface AgentApplyResult {
  ok: true;
  checkpointId: string;
  revision: number;
  summary: DeckChangeSummary;
}

export class BlastRadiusError extends Error {
  constructor(readonly violations: { opIndex: number; reason: string }[]) {
    super(
      `apply_ops rejected by blast radius: ${violations
        .map((v) => `op[${v.opIndex}] ${v.reason}`)
        .join('; ')}`,
    );
    this.name = 'BlastRadiusError';
  }
}

export type StoreEvent =
  | { type: 'deck'; revision: number }
  | { type: 'selection' }
  | { type: 'prompt-state'; waiting: boolean }
  | { type: 'agents' };

export class DeckStore {
  private history!: HistoryLog;
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<(event: StoreEvent) => void>();
  private revisionCounter = 0;
  private issuesCache: DeckIssue[] = [];
  private hasBrokenCache = false;
  /**
   * Broken elements quarantined at load (e.g. after a direct file edit).
   * Shown in the editor as visibly broken, excluded from the ops deck, and
   * written back to deck.json on persist so a save never destroys them.
   */
  private brokenBySlide = new Map<string, { view: BrokenElement; raw: unknown }[]>();

  /** Pinned selection + note set from the editor (R6). */
  pin: PinnedSelection | null = null;

  /** MCP clients heartbeating against this server (id -> info). */
  private agentPeers = new Map<string, { name: string; lastSeen: number }>();

  /** Pending prompt from the web editor for wait_for_prompt (R13). */
  private promptWaiters: ((prompt: { text: string; pin: PinnedSelection | null } | null) => void)[] =
    [];
  private promptQueue: { text: string; pin: PinnedSelection | null; ts: number }[] = [];

  private constructor(readonly deckDir: string) {}

  static async open(deckDir: string): Promise<DeckStore> {
    const store = new DeckStore(path.resolve(deckDir));
    await store.load();
    return store;
  }

  get deck(): Deck {
    return this.history.deck;
  }

  get revision(): number {
    return this.revisionCounter;
  }

  get deckPath(): string {
    return path.join(this.deckDir, 'deck.json');
  }

  private get historyPath(): string {
    return path.join(this.deckDir, '.pk', 'history.json');
  }

  private async load(): Promise<void> {
    const raw = await fs.readFile(this.deckPath, 'utf8');
    const data = JSON.parse(raw) as unknown;
    const setId =
      typeof data === 'object' && data !== null
        ? ((data as { meta?: { theme?: string; designSet?: string } }).meta?.theme ??
          (data as { meta?: { designSet?: string } }).meta?.designSet ??
          'minimal-light')
        : 'minimal-light';
    const ctx = validationContext(setId);
    const lenient = parseDeckLenient(data, ctx);
    this.issuesCache = lenient.issues;
    this.hasBrokenCache = lenient.hasBrokenContent;

    // Quarantine broken elements so the editor can render them (AC1) and
    // persist() can write them back untouched.
    this.brokenBySlide = new Map();
    lenient.deck.slides.forEach((slide, si) => {
      const rawSlide = Array.isArray((data as { slides?: unknown[] })?.slides)
        ? ((data as { slides: unknown[] }).slides[si] as { elements?: unknown[] } | undefined)
        : undefined;
      const broken: { view: BrokenElement; raw: unknown }[] = [];
      slide.elements.forEach((el, ei) => {
        if (el.type === '__broken__') {
          broken.push({ view: el, raw: rawSlide?.elements?.[ei] ?? el.raw });
        }
      });
      if (broken.length > 0) this.brokenBySlide.set(slide.id, broken);
    });

    // History only ever holds schema-valid decks; broken elements stay
    // visible in the editor via the lenient view but are not editable ops
    // targets. For the op layer we use the strict-valid subset.
    const strict = validateDeck(data, ctx);
    const opsDeck: Deck = strict.deck ?? {
      version: 1,
      meta: lenient.deck.meta,
      canvas: { width: 1280, height: 720 },
      slides: lenient.deck.slides.map((s) => ({
        ...s,
        elements: s.elements.filter((e) => e.type !== '__broken__'),
      })) as Deck['slides'],
    };

    // Restore history (digest baseline, checkpoints) across restarts when
    // the on-disk deck matches what history last wrote.
    try {
      const snapRaw = await fs.readFile(this.historyPath, 'utf8');
      const snapshot = JSON.parse(snapRaw);
      const revived = HistoryLog.fromSnapshot(snapshot);
      if (JSON.stringify(revived.deck) === JSON.stringify(opsDeck)) {
        this.history = revived;
        return;
      }
    } catch {
      // No usable history snapshot — start fresh.
    }
    this.history = new HistoryLog(opsDeck);
  }

  /** Lenient view for the editor: includes broken elements + issues. */
  editorView() {
    const setId = activeThemeId(this.deck.meta);
    const ctx = validationContext(setId);
    const deck = structuredClone(this.deck) as unknown as EditorDeck;
    for (const slide of deck.slides) {
      const broken = this.brokenBySlide.get(slide.id);
      if (broken) slide.elements.push(...broken.map((b) => structuredClone(b.view)));
    }
    return {
      deck,
      issues: this.issuesCache,
      hasBrokenContent: this.hasBrokenCache,
      revision: this.revisionCounter,
      validation: ctx,
    };
  }

  subscribe(listener: (event: StoreEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: StoreEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  /** Single write queue (D1): serializes every mutation. */
  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private async persist(): Promise<void> {
    // Write back quarantined broken elements so saving never destroys
    // content that failed validation (recovery stays possible).
    const out = structuredClone(this.deck) as unknown as {
      slides: { id: string; elements: unknown[] }[];
    };
    for (const slide of out.slides) {
      const broken = this.brokenBySlide.get(slide.id);
      if (broken) slide.elements.push(...broken.map((b) => structuredClone(b.raw)));
    }
    const deckJson = JSON.stringify(out, null, 2) + '\n';
    const tmp = this.deckPath + '.tmp';
    await fs.writeFile(tmp, deckJson, 'utf8');
    await fs.rename(tmp, this.deckPath);
    await fs.mkdir(path.dirname(this.historyPath), { recursive: true });
    await fs.writeFile(this.historyPath, JSON.stringify(this.history.toSnapshot()), 'utf8');
    // Digest sidecar for the session-start hook snippet (R12): readable
    // without a running server or any package imports.
    const digest = this.history.digest();
    await fs.writeFile(
      path.join(this.deckDir, '.pk', 'digest.json'),
      JSON.stringify(
        {
          updatedAt: new Date().toISOString(),
          deckTitle: this.deck.meta.title,
          lines: digest.lines,
          isEmpty: digest.summary.isEmpty,
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  private afterWrite(): void {
    this.revisionCounter += 1;
    this.prunePin();
    // On-disk file is now writer-owned; broken content from an earlier
    // direct file edit has been superseded by valid in-memory state.
    this.emit({ type: 'deck', revision: this.revisionCounter });
  }

  /**
   * Drop pin entries whose targets no longer exist (deleted element/slide).
   * A stale "ghost" pin would otherwise block every agent write forever.
   */
  private prunePin(): void {
    if (!this.pin) return;
    const slideIds = new Set(this.deck.slides.map((s) => s.id));
    const elementIds = new Set(this.deck.slides.flatMap((s) => s.elements.map((e) => e.id)));
    const elements = this.pin.elements.filter((p) => elementIds.has(p.elementId));
    const pinnedSlides = this.pin.slideIds.filter((id) => slideIds.has(id));
    if (
      elements.length === this.pin.elements.length &&
      pinnedSlides.length === this.pin.slideIds.length
    ) {
      return;
    }
    this.pin =
      elements.length > 0 || pinnedSlides.length > 0
        ? { ...this.pin, elements, slideIds: pinnedSlides }
        : null;
    this.emit({ type: 'selection' });
  }

  parseOps(rawOps: unknown): Op[] {
    if (!Array.isArray(rawOps)) throw new UserInputError('ops must be an array');
    return rawOps.map((raw, i) => {
      const parsed = opSchema.safeParse(raw);
      if (!parsed.success) {
        throw new UserInputError(
          `ops[${i}] invalid: ${parsed.error.issues
            .map((zi) => `${zi.path.join('.')}: ${zi.message}`)
            .join('; ')}`,
        );
      }
      return parsed.data;
    });
  }

  /** Human editor edit. */
  applyHuman(ops: Op[], label?: string): Promise<{ revision: number }> {
    return this.enqueue(async () => {
      const localized = await localizeOpsAssets(this.deckDir, ops);
      this.history.applyHuman(localized, label);
      await this.persist();
      this.afterWrite();
      return { revision: this.revisionCounter };
    });
  }

  /** Agent apply_ops: blast radius enforced at write time (D2/AC5). */
  applyAgent(ops: Op[], label?: string): Promise<AgentApplyResult> {
    return this.enqueue(async () => {
      const violations = checkBlastRadius(ops, this.pin);
      if (violations.length > 0) {
        throw new BlastRadiusError(violations);
      }
      const localized = await localizeOpsAssets(this.deckDir, ops);
      const before = this.deck;
      const { checkpoint } = this.history.applyAgent(localized, label);
      await this.persist();
      this.afterWrite();
      const summary = this.history
        .ranges()
        .find((r) => r.id === checkpoint.id)?.summary ?? {
        elements: [],
        slides: [],
        deck: [],
        isEmpty: JSON.stringify(before) === JSON.stringify(this.deck),
      };
      return { ok: true as const, checkpointId: checkpoint.id, revision: this.revisionCounter, summary };
    });
  }

  undo() {
    return this.enqueue(async () => {
      const result = this.history.undo();
      if (result.ok) {
        await this.persist();
        this.afterWrite();
      }
      return { ok: result.ok, skippedReason: result.skippedReason, revision: this.revisionCounter };
    });
  }

  redo() {
    return this.enqueue(async () => {
      const result = this.history.redo();
      if (result.ok) {
        await this.persist();
        this.afterWrite();
      }
      return { ok: result.ok, skippedReason: result.skippedReason, revision: this.revisionCounter };
    });
  }

  checkpoints() {
    return this.history.allCheckpoints.map((c) => ({
      id: c.id,
      ts: c.ts,
      label: c.label,
    }));
  }

  restoreCheckpoint(id: string): Promise<{ revision: number }> {
    return this.enqueue(async () => {
      this.history.restoreCheckpoint(id);
      await this.persist();
      this.afterWrite();
      return { revision: this.revisionCounter };
    });
  }

  digest() {
    return this.history.digest();
  }

  ackDigest() {
    return this.enqueue(async () => {
      const result = this.history.ackDigest();
      await this.persist();
      return result;
    });
  }

  ranges(): HistoryRange[] {
    return this.history.ranges();
  }

  setPin(pin: PinnedSelection | null): void {
    this.pin = pin;
    this.emit({ type: 'selection' });
  }

  // ---- MCP client presence (heartbeat) ----

  private static readonly AGENT_TTL_MS = 30_000;

  /** Called by MCP clients every ~10s so the editor can show connection state. */
  agentHeartbeat(id: string, name: string): void {
    const isNew = !this.agentPeers.has(id);
    this.agentPeers.set(id, { name, lastSeen: Date.now() });
    if (isNew) this.emit({ type: 'agents' });
  }

  /** Live MCP clients (stale entries pruned). */
  get connectedAgents(): { name: string; lastSeen: number }[] {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.agentPeers) {
      if (now - peer.lastSeen > DeckStore.AGENT_TTL_MS) {
        this.agentPeers.delete(id);
        changed = true;
      }
    }
    if (changed) this.emit({ type: 'agents' });
    return [...this.agentPeers.values()];
  }

  // ---- Prompt queue for wait_for_prompt (R13/AC13) ----

  /** Editor submits a prompt; wakes a waiting agent if any. */
  submitPrompt(text: string): { delivered: boolean } {
    const payload = { text, pin: this.pin ? structuredClone(this.pin) : null };
    const waiter = this.promptWaiters.shift();
    if (waiter) {
      waiter(payload);
      this.emit({ type: 'prompt-state', waiting: this.promptWaiters.length > 0 });
      return { delivered: true };
    }
    this.promptQueue.push({ ...payload, ts: Date.now() });
    return { delivered: false };
  }

  /** True when an agent is currently blocked in wait_for_prompt. */
  get agentWaiting(): boolean {
    return this.promptWaiters.length > 0;
  }

  /**
   * Agent-side blocking wait. Resolves with a prompt, or null on timeout
   * (the timeout–re-call pattern documented for R13).
   */
  waitForPrompt(timeoutMs: number): Promise<{ text: string; pin: PinnedSelection | null } | null> {
    const queued = this.promptQueue.shift();
    if (queued) {
      return Promise.resolve({ text: queued.text, pin: queued.pin });
    }
    return new Promise((resolve) => {
      const waiter = (value: { text: string; pin: PinnedSelection | null } | null) => {
        clearTimeout(timer);
        resolve(value);
      };
      const timer = setTimeout(() => {
        const idx = this.promptWaiters.indexOf(waiter);
        if (idx !== -1) this.promptWaiters.splice(idx, 1);
        this.emit({ type: 'prompt-state', waiting: this.promptWaiters.length > 0 });
        resolve(null);
      }, timeoutMs);
      this.promptWaiters.push(waiter);
      this.emit({ type: 'prompt-state', waiting: true });
    });
  }
}
