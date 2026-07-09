import { useState } from 'react';
import { api } from '../api';
import { useEditor } from '../state';

/**
 * Selection pin + note (R6/AC7) and the waiting-mode prompt input
 * (R13/AC13): pinned selection scopes agent writes (blast radius) and rides
 * along with prompts delivered to a waiting wait_for_prompt call.
 */
export default function PromptBar() {
  const editor = useEditor();
  const { currentSlide, selectedIds, selectedSlideIds, pin, agentWaiting, agents } = editor;
  const [note, setNote] = useState('');
  const [prompt, setPrompt] = useState('');
  const [sent, setSent] = useState<null | 'delivered' | 'queued'>(null);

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
            // Multi-selected slides (shift+click) pin as a slide range.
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

  const clearPin = async () => {
    await editor.setPin(null);
    setNote('');
  };

  const send = async () => {
    if (!prompt.trim()) return;
    try {
      const result = await api.submitPrompt(prompt.trim());
      setSent(result.delivered ? 'delivered' : 'queued');
      setPrompt('');
      setTimeout(() => setSent(null), 3000);
    } catch (err) {
      editor.toast(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const pinCount = pin ? pin.elements.length + pin.slideIds.length : 0;

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-t border-ui-border bg-ui-panel px-3">
      <div className="flex items-center gap-1.5">
        {pin ? (
          <>
            <span
              data-testid="pin-indicator"
              className="rounded bg-ui-accent-soft px-2 py-0.5 text-xs text-ui-accent"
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
              onClick={() => void clearPin()}
            >
              unpin
            </button>
          </>
        ) : (
          <>
            <input
              data-testid="pin-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="note for agent…"
              className="w-40 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs"
            />
            <button
              data-testid="pin-btn"
              className="rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs hover:border-ui-accent"
              onClick={() => void pinSelection()}
              title={
                selectedIds.length > 0
                  ? 'Pin selected elements for the agent'
                  : 'Pin the current slide for the agent'
              }
            >
              📌 Pin{' '}
              {selectedIds.length > 0
                ? `selection (${selectedIds.length})`
                : selectedSlideIds.length > 1
                  ? `slides (${selectedSlideIds.length})`
                  : 'slide'}
            </button>
          </>
        )}
      </div>
      <div className="mx-1 h-5 w-px bg-ui-border" />
      <div className="relative flex min-w-0 flex-1 items-center gap-2">
        <input
          data-testid="prompt-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void send();
          }}
          placeholder={
            agentWaiting
              ? 'Agent is waiting — type a prompt and press Enter…'
              : 'Prompt for your agent (delivered when it calls wait_for_prompt)…'
          }
          className={`min-w-0 flex-1 rounded-ui border px-3 py-1.5 text-sm ${
            agentWaiting ? 'border-ui-ok bg-ui-panel-2' : 'border-ui-border bg-ui-panel-2'
          }`}
        />
        <button
          data-testid="prompt-send"
          onClick={() => void send()}
          className="rounded-ui border border-ui-border bg-ui-accent-soft px-3 py-1.5 text-sm text-ui-accent hover:border-ui-accent"
        >
          Send
        </button>
        {sent && (
          <span data-testid="prompt-sent" className="absolute right-20 text-xs text-ui-ok">
            {sent === 'delivered' ? 'delivered to agent' : 'queued for next wait'}
          </span>
        )}
      </div>
      <span
        data-testid="mcp-status"
        title={
          agents.length > 0
            ? agents.map((a) => a.name).join('\n')
            : 'MCP 클라이언트가 이 덱에 연결하면 여기 표시됩니다'
        }
        className={`text-xs ${agents.length > 0 ? 'text-ui-ok' : 'text-ui-text-dim'}`}
      >
        {agents.length > 0 ? `● MCP connected (${agents.length})` : '○ MCP not connected'}
      </span>
      <span
        data-testid="agent-status"
        className={`text-xs ${agentWaiting ? 'text-ui-ok' : 'text-ui-text-dim'}`}
      >
        {agentWaiting ? '● agent waiting' : '○ idle'}
      </span>
      {pinCount > 0 && (
        <span className="text-[11px] text-ui-text-dim">blast radius: pinned only</span>
      )}
    </div>
  );
}
