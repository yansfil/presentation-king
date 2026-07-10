import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  DeckIssue,
  EditorDeck,
  EditorSlide,
  Op,
  PinnedSelection,
} from '@presentation-king/schema';
import type { DesignSet } from '@presentation-king/design-sets';
import { api, connectWs, type DeckPayload, type RangeSummary } from './api';

export interface Toast {
  id: number;
  kind: 'info' | 'error';
  text: string;
}

/** A user prompt shown in the Agent panel's conversation log. */
export interface ChatMessage {
  id: number;
  text: string;
  ts: number;
  delivered: boolean;
}

export type Zoom = 'fit' | number;

export type ViewMode = 'edit' | 'play';

export interface DiffViewState {
  rangeId: string;
  showBefore: boolean;
  changedElementIds: string[];
  changedSlideIds: string[];
  beforeDeck: EditorDeck | null;
}

interface EditorState {
  deck: EditorDeck | null;
  issues: DeckIssue[];
  revision: number;
  designSets: DesignSet[];
  currentSlideId: string | null;
  selectedIds: string[];
  /** Multi-selected slide ids (shift+click in the sidebar). */
  selectedSlideIds: string[];
  pin: PinnedSelection | null;
  agentWaiting: boolean;
  /** MCP clients currently heartbeating against the deck server. */
  agents: { name: string; lastSeen: number }[];
  viewMode: ViewMode;
  diffView: DiffViewState | null;
  toasts: Toast[];
  /** True while an edit is being persisted to the deck server. */
  saving: boolean;
  /** History ranges (agent checkpoints + your edit sessions), newest first. */
  ranges: RangeSummary[];
  /** Prompts you sent this session (Agent panel log). */
  chat: ChatMessage[];
  /** Whether the Agent side panel is open. */
  agentPanelOpen: boolean;
  /** Agent checkpoints that landed while the Agent panel was closed. */
  agentUnread: number;
  zoom: Zoom;

  currentSlide: EditorSlide | null;
  setCurrentSlideId(id: string): void;
  setSelectedIds(ids: string[]): void;
  setSelectedSlideIds(ids: string[]): void;
  applyOps(ops: Op[], label?: string): Promise<boolean>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  setPin(pin: PinnedSelection | null): Promise<void>;
  setViewMode(mode: ViewMode): void;
  setDiffView(state: DiffViewState | null): void;
  setAgentPanelOpen(open: boolean): void;
  setZoom(zoom: Zoom): void;
  sendPrompt(text: string): Promise<boolean>;
  /** Open a range in diff view (canvas highlights + before preview support). */
  openDiff(rangeId: string): Promise<void>;
  toast(text: string, kind?: 'info' | 'error'): void;
  refresh(): Promise<void>;
}

const Ctx = createContext<EditorState | null>(null);

export function useEditor(): EditorState {
  const value = useContext(Ctx);
  if (!value) throw new Error('useEditor outside provider');
  return value;
}

let toastCounter = 0;

export function EditorProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<DeckPayload | null>(null);
  const [designSets, setDesignSets] = useState<DesignSet[]>([]);
  const [currentSlideId, setCurrentSlideId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);
  const [pin, setPinState] = useState<PinnedSelection | null>(null);
  const [agentWaiting, setAgentWaiting] = useState(false);
  const [agents, setAgents] = useState<{ name: string; lastSeen: number }[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [diffView, setDiffView] = useState<DiffViewState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingWrites, setPendingWrites] = useState(0);
  const [ranges, setRanges] = useState<RangeSummary[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [agentPanelOpen, setAgentPanelOpen] = useState(true);
  const [agentUnread, setAgentUnread] = useState(0);
  const [zoom, setZoom] = useState<Zoom>('fit');
  const currentSlideRef = useRef<string | null>(null);
  currentSlideRef.current = currentSlideId;
  const diffViewRef = useRef<DiffViewState | null>(null);
  diffViewRef.current = diffView;
  const agentPanelOpenRef = useRef(agentPanelOpen);
  agentPanelOpenRef.current = agentPanelOpen;
  /** Checkpoint ids already seen — anything new gets surfaced to the user. */
  const knownCheckpointsRef = useRef<Set<string> | null>(null);

  const toast = useCallback((text: string, kind: 'info' | 'error' = 'info') => {
    const id = ++toastCounter;
    setToasts((prev) => [...prev, { id, kind, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const refresh = useCallback(async () => {
    const next = await api.deck();
    setPayload(next);
    const slides = next.deck.slides;
    if (slides.length > 0 && !slides.some((s) => s.id === currentSlideRef.current)) {
      setCurrentSlideId(slides[0]!.id);
    }
    if (slides.length === 0) setCurrentSlideId(null);
  }, []);

  const refreshSelection = useCallback(async () => {
    const sel = await api.selection();
    setPinState(sel.pin);
    setAgentWaiting(sel.agentWaiting);
    setAgents(sel.agents ?? []);
  }, []);

  useEffect(() => {
    refresh().catch((err: Error) => toast(`Failed to load deck: ${err.message}`, 'error'));
    refreshSelection().catch(() => undefined);
    api
      .designSets()
      .then((r) => setDesignSets(r.sets))
      .catch(() => undefined);
    const disconnect = connectWs((event) => {
      if (event.type === 'deck') refresh().catch(() => undefined);
      if (event.type === 'selection' || event.type === 'prompt-state' || event.type === 'agents') {
        refreshSelection().catch(() => undefined);
      }
    });
    // Poll occasionally so disconnected MCP clients age out of the UI.
    const agentPoll = setInterval(() => refreshSelection().catch(() => undefined), 15_000);
    return () => {
      clearInterval(agentPoll);
      disconnect();
    };
  }, [refresh, refreshSelection, toast]);

  // Keep history ranges fresh and surface agent checkpoints that arrive
  // while the user works: agent changes must be visible, never silent.
  const revision = payload?.revision ?? 0;
  useEffect(() => {
    api
      .ranges()
      .then((r) => {
        setRanges(r.ranges);
        const cps = r.ranges.filter((x) => x.kind === 'checkpoint');
        if (knownCheckpointsRef.current === null) {
          knownCheckpointsRef.current = new Set(cps.map((c) => c.id));
          return;
        }
        const fresh = cps.filter((c) => !knownCheckpointsRef.current!.has(c.id));
        if (fresh.length === 0) return;
        for (const c of fresh) knownCheckpointsRef.current.add(c.id);
        if (!agentPanelOpenRef.current) setAgentUnread((n) => n + fresh.length);
        const latest = fresh[0]!;
        toast(`🤖 에이전트가 변경했어요: ${latest.label} — Agent 패널에서 diff 확인`);
      })
      .catch(() => undefined);
  }, [revision, toast]);

  const sendPrompt = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return false;
      try {
        const result = await api.submitPrompt(trimmed);
        setChat((prev) => [
          ...prev,
          { id: ++toastCounter, text: trimmed, ts: Date.now(), delivered: result.delivered },
        ]);
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : String(err), 'error');
        return false;
      }
    },
    [toast],
  );

  const openDiff = useCallback(
    async (rangeId: string) => {
      try {
        const { range } = await api.rangeDetail(rangeId);
        setDiffView({
          rangeId,
          showBefore: false,
          changedElementIds: range.summary.elements.map((e) => e.elementId),
          changedSlideIds: range.summary.slides.map((s) => s.slideId),
          beforeDeck: range.before,
        });
        // Jump to the first changed slide so the highlights are on screen.
        const slideId = range.summary.elements[0]?.slideId ?? range.summary.slides[0]?.slideId;
        if (slideId) setCurrentSlideId(slideId);
      } catch (err) {
        toast(err instanceof Error ? err.message : String(err), 'error');
      }
    },
    [toast],
  );

  const blockedByPreview = useCallback(() => {
    if (diffViewRef.current?.showBefore) {
      toast(
        '이전 상태 미리보기 중에는 편집할 수 없어요 — Changes 패널에서 미리보기를 끄세요',
        'error',
      );
      return true;
    }
    return false;
  }, [toast]);

  const applyOps = useCallback(
    async (ops: Op[], label?: string) => {
      if (ops.length === 0) return true;
      if (blockedByPreview()) return false;
      setPendingWrites((n) => n + 1);
      try {
        await api.applyOps(ops, label);
        await refresh();
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : String(err), 'error');
        return false;
      } finally {
        setPendingWrites((n) => n - 1);
      }
    },
    [refresh, toast, blockedByPreview],
  );

  const undo = useCallback(async () => {
    if (blockedByPreview()) return;
    setPendingWrites((n) => n + 1);
    try {
      const result = await api.undo();
      if (!result.ok && result.skippedReason) toast(result.skippedReason);
      await refresh();
    } finally {
      setPendingWrites((n) => n - 1);
    }
  }, [refresh, toast, blockedByPreview]);

  const redo = useCallback(async () => {
    if (blockedByPreview()) return;
    setPendingWrites((n) => n + 1);
    try {
      const result = await api.redo();
      if (!result.ok && result.skippedReason) toast(result.skippedReason);
      await refresh();
    } finally {
      setPendingWrites((n) => n - 1);
    }
  }, [refresh, toast, blockedByPreview]);

  const setPin = useCallback(
    async (next: PinnedSelection | null) => {
      await api.setPin(next);
      setPinState(next);
    },
    [],
  );

  const value = useMemo<EditorState>(() => {
    const deck = payload?.deck ?? null;
    const currentSlide = deck?.slides.find((s) => s.id === currentSlideId) ?? null;
    return {
      deck,
      issues: payload?.issues ?? [],
      revision: payload?.revision ?? 0,
      designSets,
      currentSlideId,
      selectedIds,
      selectedSlideIds,
      pin,
      agentWaiting,
      agents,
      viewMode,
      diffView,
      toasts,
      saving: pendingWrites > 0,
      ranges,
      chat,
      agentPanelOpen,
      agentUnread,
      zoom,
      currentSlide,
      setCurrentSlideId: (id) => {
        setCurrentSlideId(id);
        setSelectedIds([]);
        setSelectedSlideIds([id]);
      },
      setSelectedIds,
      setSelectedSlideIds,
      applyOps,
      undo,
      redo,
      setPin,
      setViewMode,
      setDiffView,
      setAgentPanelOpen: (open: boolean) => {
        setAgentPanelOpen(open);
        if (open) setAgentUnread(0);
      },
      setZoom,
      sendPrompt,
      openDiff,
      toast,
      refresh,
    };
  }, [
    payload,
    designSets,
    currentSlideId,
    selectedIds,
    selectedSlideIds,
    pin,
    agentWaiting,
    agents,
    viewMode,
    diffView,
    toasts,
    pendingWrites,
    ranges,
    chat,
    agentPanelOpen,
    agentUnread,
    zoom,
    applyOps,
    undo,
    redo,
    setPin,
    sendPrompt,
    openDiff,
    toast,
    refresh,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
