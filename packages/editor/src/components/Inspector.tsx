import { useEffect, useState } from 'react';
import {
  isBrokenElement,
  newElementId,
  type DeckElement,
  type Op,
  type TextStyle,
} from '@presentation-king/schema';
import { activeThemeId } from '@presentation-king/design-sets';
import { useEditor } from '../state';
import { boundsOf, clampToCanvas } from '../snap';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-ui-border p-3">
      <div className="mb-2 text-[11px] font-semibold tracking-wide text-ui-text-dim uppercase">
        {title}
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

const BTN =
  'rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2 py-1 text-xs text-ui-text hover:border-ui-accent';

/**
 * Numeric field that edits a local draft and commits on Enter/blur, so the
 * element doesn't jump around while the user is still typing (R4-02).
 */
function NumberField({
  value,
  onCommit,
  testid,
}: {
  value: number;
  onCommit: (n: number) => void;
  testid: string;
}) {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(String(value));
  }, [value, focused]);
  const commit = () => {
    setFocused(false);
    const n = Number(draft);
    if (Number.isFinite(n) && n !== value) onCommit(n);
    else setDraft(String(value));
  };
  return (
    <input
      data-testid={testid}
      type="number"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setDraft(String(value));
          setFocused(false);
          (e.target as HTMLInputElement).blur();
        }
        e.stopPropagation();
      }}
      className="w-full min-w-0 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
    />
  );
}

/**
 * html-embed source editor: drafts locally, commits on Apply/Cmd+Enter so a
 * half-typed table never hits the server (same draft rule as NumberField).
 */
function HtmlField({ value, onCommit }: { value: string; onCommit: (html: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const dirty = draft !== value;
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        data-testid="embed-html-input"
        value={draft}
        rows={10}
        spellCheck={false}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            if (dirty) onCommit(draft);
          }
          e.stopPropagation();
        }}
        className="min-h-32 rounded-ui-sm border border-ui-border bg-ui-panel-2 p-1.5 font-mono text-[11px] leading-snug"
      />
      <div className="flex items-center gap-1.5">
        <button
          data-testid="embed-html-apply"
          className={`${BTN} ${dirty ? 'border-ui-accent text-ui-accent' : 'opacity-50'}`}
          disabled={!dirty}
          onClick={() => onCommit(draft)}
        >
          적용 (⌘↵)
        </button>
        {dirty && (
          <button className="text-[11px] text-ui-text-dim hover:text-ui-text" onClick={() => setDraft(value)}>
            되돌리기
          </button>
        )}
      </div>
      <div className="text-[10px] leading-snug text-ui-text-dim">
        표/차트 같은 임베드 HTML을 직접 수정할 수 있어요. 셀 단위 편집은 에이전트에게 요청하는
        게 더 편해요.
      </div>
    </div>
  );
}

function ColorPicker({
  value,
  onPick,
  label,
  swatches,
}: {
  value?: string;
  onPick: (v: string) => void;
  label: string;
  swatches: [string, string][];
}) {
  return (
    <div>
      <div className="mb-1 text-[11px] text-ui-text-dim">{label}</div>
      <div className="flex flex-wrap gap-1">
        {swatches.map(([name, hex]) => (
          <button
            key={name}
            title={`token:${name}`}
            data-testid={`swatch-${label}-${name}`}
            onClick={() => onPick(`token:${name}`)}
            className={`h-5 w-5 rounded border ${value === `token:${name}` ? 'border-ui-accent ring-1 ring-ui-accent' : 'border-ui-border'}`}
            style={{ background: hex }}
          />
        ))}
      </div>
      <input
        className="mt-1 w-full rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1.5 py-0.5 text-xs"
        placeholder="#hex escape hatch"
        defaultValue={value && !value.startsWith('token:') ? value : ''}
        data-testid={`hex-input-${label}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            const v = (e.target as HTMLInputElement).value.trim();
            if (/^#[0-9a-fA-F]{3,8}$/.test(v)) onPick(v);
          }
        }}
      />
    </div>
  );
}

export default function Inspector() {
  const editor = useEditor();
  const { deck, currentSlide, selectedIds, applyOps, designSets } = editor;

  if (!deck || !currentSlide) return <div className="w-64 shrink-0 border-l border-ui-border bg-ui-panel" />;

  const set = designSets.find((s) => s.id === activeThemeId(deck.meta)) ?? designSets[0];
  const elements = currentSlide.elements.filter((e) => !isBrokenElement(e)) as DeckElement[];
  const selected = elements.filter((e) => selectedIds.includes(e.id));
  const single = selected.length === 1 ? selected[0] : null;

  const patchSelected = (patch: Record<string, unknown>, label: string) => {
    const ops: Op[] = selected.map((el) => ({
      type: 'update_element',
      slideId: currentSlide.id,
      elementId: el.id,
      patch: patch as never,
    }));
    void applyOps(ops, label);
  };

  const patchStyle = (stylePatch: Partial<TextStyle>, label: string) => {
    const ops: Op[] = selected
      .filter((el) => el.type === 'text')
      .map((el) => ({
        type: 'update_element',
        slideId: currentSlide.id,
        elementId: el.id,
        patch: { style: { ...(el as { style?: TextStyle }).style, ...stylePatch } } as never,
      }));
    void applyOps(ops, label);
  };

  // ---- z-order ----
  const zIndexOf = (id: string) => currentSlide.elements.findIndex((e) => e.id === id);
  const reorder = (index: number, label: string) => {
    if (!single) return;
    void applyOps(
      [{ type: 'reorder_element', slideId: currentSlide.id, elementId: single.id, index }],
      label,
    );
  };

  // ---- align / distribute ----
  const align = (mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (selected.length < 2) return;
    const b = boundsOf(selected);
    const ops: Op[] = selected.map((el) => {
      const patch: Record<string, number> = {};
      if (mode === 'left') patch.x = b.x;
      if (mode === 'center') patch.x = Math.round(b.x + (b.w - el.w) / 2);
      if (mode === 'right') patch.x = b.x + b.w - el.w;
      if (mode === 'top') patch.y = b.y;
      if (mode === 'middle') patch.y = Math.round(b.y + (b.h - el.h) / 2);
      if (mode === 'bottom') patch.y = b.y + b.h - el.h;
      return {
        type: 'update_element',
        slideId: currentSlide.id,
        elementId: el.id,
        patch: patch as never,
      };
    });
    void applyOps(ops, `Align ${mode}`);
  };

  const distribute = (axis: 'h' | 'v') => {
    if (selected.length < 3) return;
    const sorted = [...selected].sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y));
    const first = sorted[0]!;
    const last = sorted[sorted.length - 1]!;
    const span =
      axis === 'h' ? last.x + last.w - first.x : last.y + last.h - first.y;
    const total = sorted.reduce((acc, el) => acc + (axis === 'h' ? el.w : el.h), 0);
    const gap = (span - total) / (sorted.length - 1);
    let cursor = axis === 'h' ? first.x : first.y;
    const ops: Op[] = sorted.map((el) => {
      const patch = axis === 'h' ? { x: Math.round(cursor) } : { y: Math.round(cursor) };
      cursor += (axis === 'h' ? el.w : el.h) + gap;
      return {
        type: 'update_element',
        slideId: currentSlide.id,
        elementId: el.id,
        patch: patch as never,
      };
    });
    void applyOps(ops, 'Distribute');
  };

  const colorSwatches = (set ? Object.entries(set.tokens.colors) : []) as [string, string][];

  return (
    <div
      data-testid="inspector"
      className="flex w-64 shrink-0 flex-col overflow-y-auto border-l border-ui-border bg-ui-panel text-sm"
    >
      {selected.length === 0 && (
        <Section title="Slide">
          {elements.length > 0 && (
            <button
              className={BTN}
              data-testid="select-all"
              title="Select every element on this slide (Cmd+A)"
              onClick={() => editor.setSelectedIds(elements.map((e) => e.id))}
            >
              Select all elements ({elements.length})
            </button>
          )}
          <label className="text-[11px] text-ui-text-dim">Speaker notes</label>
          <textarea
            data-testid="slide-notes"
            key={currentSlide.id}
            defaultValue={currentSlide.notes ?? ''}
            rows={4}
            className="rounded-ui-sm border border-ui-border bg-ui-panel-2 p-1.5 text-xs"
            onBlur={(e) => {
              const notes = e.target.value;
              if (notes !== (currentSlide.notes ?? '')) {
                void applyOps(
                  [{ type: 'update_slide', slideId: currentSlide.id, patch: { notes } }],
                  'Edit notes',
                );
              }
            }}
          />
          <ColorPicker
            swatches={colorSwatches}
            label="background"
            value={currentSlide.background}
            onPick={(v) =>
              void applyOps(
                [{ type: 'update_slide', slideId: currentSlide.id, patch: { background: v } }],
                'Slide background',
              )
            }
          />
        </Section>
      )}

      {selected.length > 0 && (
        <Section title={`Selection (${selected.length})`}>
          <div className="flex flex-wrap gap-1">
            <button
              className={BTN}
              data-testid="el-duplicate"
              title="Duplicate selection (Cmd+D)"
              onClick={() => {
                const copies = selected.map((el) => ({
                  ...structuredClone(el),
                  id: newElementId(),
                  x: el.x + 16,
                  y: el.y + 16,
                }));
                void applyOps(
                  copies.map((element) => ({
                    type: 'add_element',
                    slideId: currentSlide.id,
                    element: element as never,
                  })),
                  'Duplicate',
                ).then((ok) => ok && editor.setSelectedIds(copies.map((c) => c.id)));
              }}
            >
              ⧉ Duplicate
            </button>
            <button
              className={`${BTN} hover:border-ui-danger hover:text-ui-danger`}
              data-testid="el-delete"
              title="Delete selection (Delete)"
              onClick={() => {
                const ops: Op[] = selected.map((el) => ({
                  type: 'remove_element',
                  slideId: currentSlide.id,
                  elementId: el.id,
                }));
                editor.setSelectedIds([]);
                void applyOps(ops, 'Delete');
              }}
            >
              ✕ Delete
            </button>
          </div>
          {single && (
            <div className="grid grid-cols-2 gap-1.5">
              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                <label key={k} className="flex items-center gap-1 text-[11px] text-ui-text-dim">
                  {k.toUpperCase()}
                  <NumberField
                    testid={`pos-${k}`}
                    value={Math.round(single[k])}
                    onCommit={(raw) => {
                      if (k === 'w' || k === 'h') {
                        // Sizes must stay >= 1 (schema rule) — clamp instead
                        // of letting the server reject the edit.
                        patchSelected({ [k]: Math.max(1, raw) }, 'Set size');
                      } else {
                        const next = clampToCanvas(
                          k === 'x' ? raw : single.x,
                          k === 'y' ? raw : single.y,
                          single.w,
                          single.h,
                        );
                        patchSelected({ [k]: next[k] }, 'Set position');
                      }
                    }}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            <button className={BTN} data-testid="z-front" onClick={() => reorder(currentSlide.elements.length - 1, 'Bring to front')}>
              Front
            </button>
            <button
              className={BTN}
              data-testid="z-forward"
              onClick={() => single && reorder(Math.min(zIndexOf(single.id) + 1, currentSlide.elements.length - 1), 'Bring forward')}
            >
              +1
            </button>
            <button
              className={BTN}
              data-testid="z-backward"
              onClick={() => single && reorder(Math.max(zIndexOf(single.id) - 1, 0), 'Send backward')}
            >
              −1
            </button>
            <button className={BTN} data-testid="z-back" onClick={() => reorder(0, 'Send to back')}>
              Back
            </button>
          </div>
          {selected.length >= 2 && (
            <div className="flex flex-wrap gap-1">
              {(['left', 'center', 'right', 'top', 'middle', 'bottom'] as const).map((m) => (
                <button key={m} className={BTN} data-testid={`align-${m}`} onClick={() => align(m)}>
                  {m}
                </button>
              ))}
              <button className={BTN} data-testid="distribute-h" onClick={() => distribute('h')}>
                dist H
              </button>
              <button className={BTN} data-testid="distribute-v" onClick={() => distribute('v')}>
                dist V
              </button>
            </div>
          )}
        </Section>
      )}

      {single?.type === 'text' && (
        <Section title="Text style">
          <select
            data-testid="style-token"
            className="rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1.5 py-1 text-xs"
            value={single.style?.token ?? 'body'}
            onChange={(e) => patchStyle({ token: e.target.value }, 'Style token')}
          >
            {set &&
              Object.keys(set.styles).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
          </select>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="flex items-center gap-1 text-[11px] text-ui-text-dim">
              Size
              <input
                data-testid="font-size"
                type="number"
                placeholder="auto"
                value={single.style?.fontSize ?? ''}
                onChange={(e) =>
                  patchStyle(
                    { fontSize: e.target.value ? Number(e.target.value) : undefined },
                    'Font size',
                  )
                }
                className="w-full min-w-0 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
              />
            </label>
            <label className="flex items-center gap-1 text-[11px] text-ui-text-dim">
              Weight
              <select
                data-testid="font-weight"
                value={single.style?.fontWeight ?? ''}
                onChange={(e) =>
                  patchStyle(
                    { fontWeight: e.target.value ? Number(e.target.value) : undefined },
                    'Font weight',
                  )
                }
                className="w-full rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
              >
                <option value="">auto</option>
                {[300, 400, 500, 600, 700, 800].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-1">
            {(['left', 'center', 'right'] as const).map((a) => (
              <button
                key={a}
                data-testid={`text-align-${a}`}
                className={`${BTN} ${single.style?.align === a ? 'border-ui-accent' : ''}`}
                onClick={() => patchStyle({ align: a }, 'Text align')}
              >
                {a}
              </button>
            ))}
          </div>
          <ColorPicker
            swatches={colorSwatches}
            label="color"
            value={single.style?.color}
            onPick={(v) => patchStyle({ color: v }, 'Text color')}
          />
        </Section>
      )}

      {single?.type === 'shape' && (
        <Section title="Shape">
          <ColorPicker
            swatches={colorSwatches}
            label="fill"
            value={single.fill}
            onPick={(v) => patchSelected({ fill: v }, 'Fill')}
          />
          <label className="flex items-center gap-1 text-[11px] text-ui-text-dim">
            Radius
            <input
              type="number"
              value={single.radius ?? 0}
              onChange={(e) => patchSelected({ radius: Number(e.target.value) }, 'Radius')}
              className="w-full min-w-0 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
            />
          </label>
        </Section>
      )}

      {single?.type === 'html-embed' && (
        <Section title="HTML embed">
          <HtmlField
            key={single.id}
            value={single.html}
            onCommit={(html) => patchSelected({ html }, 'Edit HTML')}
          />
        </Section>
      )}

      {single?.type === 'image' && (
        <Section title="Image">
          <label className="flex items-center gap-1 text-[11px] text-ui-text-dim">
            Fit
            <select
              value={single.fit ?? 'cover'}
              onChange={(e) => patchSelected({ fit: e.target.value }, 'Image fit')}
              className="w-full rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
            >
              {['cover', 'contain', 'fill'].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1 text-[11px] text-ui-text-dim">
            Radius
            <input
              type="number"
              value={single.radius ?? 0}
              onChange={(e) => patchSelected({ radius: Number(e.target.value) }, 'Radius')}
              className="w-full min-w-0 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1 py-0.5 text-xs text-ui-text"
            />
          </label>
        </Section>
      )}
    </div>
  );
}
