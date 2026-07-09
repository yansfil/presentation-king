import { useCallback, useEffect, useState } from 'react';
import { api, type RangeSummary } from '../api';
import { useEditor } from '../state';

const BTN =
  'rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs text-ui-text hover:border-ui-accent';

export function CheckpointsPanel() {
  const editor = useEditor();
  const [checkpoints, setCheckpoints] = useState<{ id: string; ts: number; label: string }[]>([]);

  const load = useCallback(() => {
    api
      .checkpoints()
      .then((r) => setCheckpoints([...r.checkpoints].reverse()))
      .catch(() => undefined);
  }, []);

  useEffect(load, [load, editor.revision]);

  return (
    <div className="flex flex-col gap-2 p-3" data-testid="checkpoints-panel">
      <div className="text-[11px] font-semibold tracking-wide text-ui-text-dim uppercase">
        Agent checkpoints
      </div>
      {checkpoints.length === 0 && (
        <div className="text-xs text-ui-text-dim">No agent changes yet.</div>
      )}
      {checkpoints.map((cp) => (
        <div
          key={cp.id}
          data-testid={`checkpoint-${cp.id}`}
          className="flex items-center justify-between gap-2 rounded-ui-sm border border-ui-border bg-ui-panel-2 p-2"
        >
          <div className="min-w-0">
            <div className="truncate text-xs">{cp.label}</div>
            <div className="text-[10px] text-ui-text-dim">
              {new Date(cp.ts).toLocaleTimeString()}
            </div>
          </div>
          <button
            className={BTN}
            data-testid={`checkpoint-restore-${cp.id}`}
            title="Revert the deck to just before this agent change"
            onClick={() =>
              void api
                .restoreCheckpoint(cp.id)
                .then(() => editor.refresh())
                .then(() => editor.toast('Checkpoint restored'))
                .catch((err: Error) => editor.toast(err.message, 'error'))
            }
          >
            Restore
          </button>
        </div>
      ))}
    </div>
  );
}

export function DiffPanel() {
  const editor = useEditor();
  const { diffView } = editor;
  const [ranges, setRanges] = useState<RangeSummary[]>([]);

  useEffect(() => {
    api
      .ranges()
      .then((r) => setRanges(r.ranges))
      .catch(() => undefined);
  }, [editor.revision]);

  const openRange = async (id: string) => {
    try {
      const { range } = await api.rangeDetail(id);
      editor.setDiffView({
        rangeId: id,
        showBefore: false,
        changedElementIds: range.summary.elements.map((e) => e.elementId),
        changedSlideIds: range.summary.slides.map((s) => s.slideId),
        beforeDeck: range.before,
      });
    } catch (err) {
      editor.toast(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const active = ranges.find((r) => r.id === diffView?.rangeId);

  return (
    <div className="flex flex-col gap-2 p-3" data-testid="diff-panel">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold tracking-wide text-ui-text-dim uppercase">
          Changes
        </div>
        {diffView && (
          <button className={BTN} data-testid="diff-close" onClick={() => editor.setDiffView(null)}>
            clear
          </button>
        )}
      </div>
      {ranges.length === 0 && <div className="text-xs text-ui-text-dim">No changes yet.</div>}
      {ranges.map((r) => (
        <button
          key={r.id}
          data-testid={`range-${r.id}`}
          onClick={() => void openRange(r.id)}
          className={`rounded-ui-sm border p-2 text-left text-xs ${
            diffView?.rangeId === r.id ? 'border-ui-accent bg-ui-accent-soft/40' : 'border-ui-border bg-ui-panel-2'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded px-1 text-[10px] ${
                r.kind === 'checkpoint' ? 'bg-ui-accent-soft text-ui-accent' : 'bg-ui-panel text-ui-warn'
              }`}
            >
              {r.kind === 'checkpoint' ? 'agent' : 'you'}
            </span>
            <span className="truncate">{r.label}</span>
          </div>
          <div className="mt-0.5 text-[10px] text-ui-text-dim">
            {r.summary.elements.length} element / {r.summary.slides.length} slide changes ·{' '}
            {new Date(r.endTs).toLocaleTimeString()}
          </div>
        </button>
      ))}
      {diffView && active && (
        <div className="mt-1 flex flex-col gap-1.5 border-t border-ui-border pt-2" data-testid="diff-detail">
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              data-testid="diff-before-toggle"
              checked={diffView.showBefore}
              onChange={(e) => editor.setDiffView({ ...diffView, showBefore: e.target.checked })}
            />
            Show state before this change
          </label>
          <div className="flex flex-col gap-1" data-testid="diff-change-list">
            {active.summary.deck.map((d, i) => (
              <div key={`d${i}`} className="text-[11px] text-ui-text-dim">
                deck: {d}
              </div>
            ))}
            {active.summary.slides.map((s) => (
              <div key={s.slideId} className="text-[11px] text-ui-text-dim">
                {s.summary}
              </div>
            ))}
            {active.summary.elements.map((e) => (
              <button
                key={e.elementId}
                data-testid={`diff-item-${e.elementId}`}
                className="rounded border border-ui-border px-1.5 py-0.5 text-left text-[11px] hover:border-ui-warn"
                title={e.summary}
                onClick={() => {
                  editor.setCurrentSlideId(e.slideId);
                  editor.setSelectedIds([e.elementId]);
                }}
              >
                <span className="text-ui-warn">{e.kinds.join('+')}</span> {e.elementType}{' '}
                <span className="text-ui-text-dim">{e.elementId}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function GuidePanel() {
  const editor = useEditor();
  const [scope, setScope] = useState<'deck' | 'global'>('deck');
  // Per-scope drafts survive scope switches so unsaved edits are never
  // silently replaced by a refetch (R5-01).
  const [drafts, setDrafts] = useState<
    Partial<Record<'deck' | 'global', { saved: string; value: string }>>
  >({});

  useEffect(() => {
    if (drafts[scope]) return;
    api
      .guide(scope)
      .then((r) =>
        setDrafts((prev) =>
          prev[scope] ? prev : { ...prev, [scope]: { saved: r.content, value: r.content } },
        ),
      )
      .catch(() => setDrafts((prev) => ({ ...prev, [scope]: { saved: '', value: '' } })));
  }, [scope, drafts]);

  const draft = drafts[scope];
  const dirty = draft ? draft.value !== draft.saved : false;

  return (
    <div className="flex h-full flex-col gap-2 p-3" data-testid="guide-panel">
      <div className="text-[11px] font-semibold tracking-wide text-ui-text-dim uppercase">
        User guide (merged into get_guidelines)
      </div>
      <div className="flex gap-1">
        {(['deck', 'global'] as const).map((s) => {
          const scopeDirty = drafts[s] && drafts[s]!.value !== drafts[s]!.saved;
          return (
            <button
              key={s}
              data-testid={`guide-scope-${s}`}
              className={`${BTN} ${scope === s ? 'border-ui-accent' : ''}`}
              onClick={() => setScope(s)}
            >
              {s === 'deck' ? 'This deck' : 'Global'}
              {scopeDirty ? ' *' : ''}
            </button>
          );
        })}
      </div>
      <textarea
        data-testid="guide-content"
        className="min-h-40 flex-1 rounded-ui-sm border border-ui-border bg-ui-panel-2 p-2 font-mono text-xs"
        value={draft?.value ?? ''}
        disabled={!draft}
        onChange={(e) =>
          setDrafts((prev) => ({
            ...prev,
            [scope]: { saved: prev[scope]?.saved ?? '', value: e.target.value },
          }))
        }
        placeholder={
          scope === 'deck'
            ? 'Rules for this deck (audience, tone, content)…'
            : 'Rules for all your presentations…'
        }
      />
      {dirty && (
        <div data-testid="guide-dirty" className="text-[11px] text-ui-warn">
          저장되지 않은 변경이 있어요
        </div>
      )}
      <button
        className={BTN}
        data-testid="guide-save"
        disabled={!draft}
        onClick={() => {
          if (!draft) return;
          void api
            .saveGuide(scope, draft.value)
            .then(() => {
              setDrafts((prev) => ({
                ...prev,
                [scope]: { saved: draft.value, value: draft.value },
              }));
              editor.toast('Guide saved');
            })
            .catch((err: Error) => editor.toast(err.message, 'error'));
        }}
      >
        Save {scope} guide{dirty ? ' *' : ''}
      </button>
    </div>
  );
}
