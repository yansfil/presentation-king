import { useEffect, useMemo, useRef, useState } from 'react';
import { api, type RangeSummary } from '../api';
import { useEditor } from '../state';

const BTN =
  'rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs text-ui-text hover:border-ui-accent';

function timeOf(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** An agent checkpoint rendered as a chat card: what changed + diff/restore. */
function CheckpointCard({ range }: { range: RangeSummary }) {
  const editor = useEditor();
  const { diffView } = editor;
  const active = diffView?.rangeId === range.id;
  const restorable = !range.id.startsWith('restore-');
  const counts = [
    range.summary.elements.length > 0 ? `요소 ${range.summary.elements.length}` : null,
    range.summary.slides.length > 0 ? `슬라이드 ${range.summary.slides.length}` : null,
    range.summary.deck.length > 0 ? `덱 ${range.summary.deck.length}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      data-testid={`checkpoint-${range.id}`}
      className={`flex flex-col gap-1.5 rounded-ui border p-2 ${
        active ? 'border-ui-accent bg-ui-accent-soft/20' : 'border-ui-border bg-ui-panel-2'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className="rounded bg-ui-accent-soft px-1 text-[10px] text-ui-accent">🤖 agent</span>
        <span className="min-w-0 truncate text-xs">{range.label}</span>
        <span className="ml-auto shrink-0 text-[10px] text-ui-text-dim">{timeOf(range.endTs)}</span>
      </div>
      {counts && <div className="text-[10px] text-ui-text-dim">{counts} 변경</div>}
      <div className="flex flex-col gap-0.5">
        {range.summary.slides.slice(0, 3).map((s) => (
          <div key={s.slideId} className="truncate text-[11px] text-ui-text-dim">
            · {s.summary}
          </div>
        ))}
        {range.summary.elements.slice(0, 4).map((e) => (
          <button
            key={e.elementId}
            className="truncate rounded px-0.5 text-left text-[11px] text-ui-text-dim hover:text-ui-accent"
            title={e.summary}
            onClick={() => {
              editor.setCurrentSlideId(e.slideId);
              editor.setSelectedIds([e.elementId]);
            }}
          >
            · <span className="text-ui-warn">{e.kinds.join('+')}</span> {e.elementType}
          </button>
        ))}
        {range.summary.elements.length > 4 && (
          <div className="text-[10px] text-ui-text-dim">…외 {range.summary.elements.length - 4}건</div>
        )}
      </div>
      <div className="flex gap-1">
        <button
          className={`${BTN} flex-1 ${active ? 'border-ui-accent text-ui-accent' : ''}`}
          data-testid={`checkpoint-diff-${range.id}`}
          onClick={() => (active ? editor.setDiffView(null) : void editor.openDiff(range.id))}
        >
          {active ? '하이라이트 끄기' : '🔍 Diff 보기'}
        </button>
        {restorable && (
          <button
            className={`${BTN} flex-1 hover:border-ui-danger hover:text-ui-danger`}
            data-testid={`checkpoint-restore-${range.id}`}
            title="이 에이전트 변경 직전 상태로 되돌립니다"
            onClick={() =>
              void api
                .restoreCheckpoint(range.id)
                .then(() => editor.refresh())
                .then(() => editor.toast('Checkpoint restored'))
                .catch((err: Error) => editor.toast(err.message, 'error'))
            }
          >
            ↩ 되돌리기
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Right-side agent chat panel (Gamma-style): conversation with the agent,
 * agent checkpoints as diff cards, selection pin (blast radius), and the
 * waiting-mode prompt input.
 */
export default function AgentPanel() {
  const editor = useEditor();
  const { currentSlide, selectedIds, selectedSlideIds, pin, agentWaiting, agents, ranges, chat } =
    editor;
  const [note, setNote] = useState('');
  const [prompt, setPrompt] = useState('');
  const [sent, setSent] = useState<null | 'delivered' | 'queued'>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // Conversation = your prompts + agent checkpoints, oldest → newest.
  const entries = useMemo(() => {
    const cps = ranges
      .filter((r) => r.kind === 'checkpoint')
      .map((r) => ({ ts: r.endTs, key: `cp-${r.id}`, range: r as RangeSummary, msg: null }));
    const msgs = chat.map((m) => ({ ts: m.ts, key: `msg-${m.id}`, range: null, msg: m }));
    return [...cps, ...msgs].sort((a, b) => a.ts - b.ts);
  }, [ranges, chat]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [entries.length]);

  const pinSelection = async () => {
    if (!currentSlide) return;
    const next =
      selectedIds.length > 0
        ? {
            elements: selectedIds.map((elementId) => ({ slideId: currentSlide.id, elementId })),
            slideIds: [],
            note: note || undefined,
          }
        : {
            elements: [],
            slideIds: selectedSlideIds.length > 0 ? selectedSlideIds : [currentSlide.id],
            note: note || undefined,
          };
    await editor.setPin(next);
    editor.toast(
      selectedIds.length > 0
        ? `Pinned ${selectedIds.length} element${selectedIds.length > 1 ? 's' : ''}`
        : `Pinned ${next.slideIds.length} slide${next.slideIds.length > 1 ? 's' : ''}`,
    );
  };

  const send = async () => {
    if (!prompt.trim()) return;
    const queuedBefore = !agentWaiting;
    const ok = await editor.sendPrompt(prompt);
    if (ok) {
      setSent(queuedBefore ? 'queued' : 'delivered');
      setPrompt('');
      setTimeout(() => setSent(null), 3000);
    }
  };

  return (
    <div
      data-testid="agent-panel"
      className="flex w-80 shrink-0 flex-col border-l border-ui-border bg-ui-panel"
    >
      {/* Header: connection status */}
      <div className="flex items-center gap-2 border-b border-ui-border px-3 py-2">
        <span className="text-xs font-semibold">Agent</span>
        <span
          data-testid="mcp-status"
          title={
            agents.length > 0
              ? agents.map((a) => a.name).join('\n')
              : 'MCP 클라이언트가 이 덱에 연결하면 여기 표시됩니다'
          }
          className={`text-[11px] ${agents.length > 0 ? 'text-ui-ok' : 'text-ui-text-dim'}`}
        >
          {agents.length > 0 ? `● MCP connected (${agents.length})` : '○ MCP not connected'}
        </span>
        <span
          data-testid="agent-status"
          className={`ml-auto text-[11px] ${agentWaiting ? 'text-ui-ok' : 'text-ui-text-dim'}`}
        >
          {agentWaiting ? '● waiting' : '○ idle'}
        </span>
      </div>

      {/* Conversation log */}
      <div ref={logRef} data-testid="agent-log" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5">
        {entries.length === 0 && (
          <div className="mt-4 flex flex-col gap-1 px-2 text-center text-xs text-ui-text-dim">
            <span>아직 대화가 없어요.</span>
            <span>
              에이전트가 만든 변경(체크포인트)이 여기 diff 카드로 표시되고, 아래 입력창의
              프롬프트는 대기 중인 에이전트에게 전달돼요.
            </span>
          </div>
        )}
        {entries.map((entry) =>
          entry.range ? (
            <CheckpointCard key={entry.key} range={entry.range} />
          ) : (
            <div key={entry.key} className="flex flex-col items-end gap-0.5">
              <div className="max-w-[85%] rounded-ui bg-ui-accent-soft px-2.5 py-1.5 text-xs text-ui-text">
                {entry.msg!.text}
              </div>
              <div className="text-[10px] text-ui-text-dim">
                {entry.msg!.delivered ? '전달됨' : '대기열에 저장됨'} · {timeOf(entry.msg!.ts)}
              </div>
            </div>
          ),
        )}
      </div>

      {/* Pin (blast radius) */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-ui-border px-2.5 py-2">
        {pin ? (
          <>
            <span
              data-testid="pin-indicator"
              className="min-w-0 truncate rounded bg-ui-accent-soft px-2 py-0.5 text-xs text-ui-accent"
              title={pin.note ?? ''}
            >
              📌{' '}
              {pin.elements.length > 0
                ? `${pin.elements.length} element(s)`
                : `${pin.slideIds.length} slide${pin.slideIds.length > 1 ? 's' : ''}`}
              {pin.note ? ` — “${pin.note}”` : ''}
            </span>
            <button
              data-testid="pin-clear"
              className="text-xs text-ui-text-dim hover:text-ui-danger"
              onClick={() => {
                void editor.setPin(null);
                setNote('');
              }}
            >
              unpin
            </button>
            <span className="w-full text-[10px] text-ui-text-dim">
              에이전트는 핀 범위 밖을 수정할 수 없어요 (blast radius)
            </span>
          </>
        ) : (
          <>
            <input
              data-testid="pin-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="note for agent…"
              className="min-w-0 flex-1 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs"
            />
            <button
              data-testid="pin-btn"
              className={BTN}
              onClick={() => void pinSelection()}
              title={
                selectedIds.length > 0
                  ? 'Pin selected elements for the agent'
                  : 'Pin the current slide for the agent'
              }
            >
              📌 Pin{' '}
              {selectedIds.length > 0
                ? `(${selectedIds.length})`
                : selectedSlideIds.length > 1
                  ? `slides (${selectedSlideIds.length})`
                  : 'slide'}
            </button>
          </>
        )}
      </div>

      {/* Prompt input */}
      <div className="relative flex items-end gap-1.5 border-t border-ui-border p-2.5">
        <textarea
          data-testid="prompt-input"
          value={prompt}
          rows={2}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={
            agentWaiting
              ? '에이전트가 기다리는 중 — 요청을 입력하고 Enter…'
              : '에이전트에게 보낼 요청… (wait_for_prompt 호출 시 전달)'
          }
          className={`min-w-0 flex-1 resize-none rounded-ui border px-2.5 py-1.5 text-xs ${
            agentWaiting ? 'border-ui-ok bg-ui-panel-2' : 'border-ui-border bg-ui-panel-2'
          }`}
        />
        <button data-testid="prompt-send" onClick={() => void send()} className={BTN}>
          Send
        </button>
        {sent && (
          <span
            data-testid="prompt-sent"
            className="absolute -top-5 right-3 rounded bg-ui-panel px-1 text-[10px] text-ui-ok"
          >
            {sent === 'delivered' ? 'delivered to agent' : 'queued for next wait'}
          </span>
        )}
      </div>
    </div>
  );
}
