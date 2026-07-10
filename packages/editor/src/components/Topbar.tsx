import { useRef, useState } from 'react';
import { isBrokenElement, newElementId, type DeckElement } from '@presentation-king/schema';
import { activeThemeId } from '@presentation-king/design-sets';
import { useEditor } from '../state';
import { imageElementFromFile, imageElementFromUrl } from '../images';

const BTN =
  'rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2.5 py-1 text-xs text-ui-text hover:border-ui-accent';

export default function Topbar({
  rightPanel,
  setRightPanel,
}: {
  rightPanel: string | null;
  setRightPanel(p: 'diff' | 'guide' | null): void;
}) {
  const editor = useEditor();
  const { deck, currentSlide, designSets, issues, applyOps } = editor;
  const fileInput = useRef<HTMLInputElement>(null);
  const [imagePopover, setImagePopover] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  // Positions inserted moments ago: the deck refresh may not have landed
  // yet when a second rapid click arrives, so `elements` alone can't see
  // the first insert (double-click race).
  const recentInsertsRef = useRef<{ x: number; y: number }[]>([]);
  if (!deck) return null;

  const theme = activeThemeId(deck.meta);
  const set = designSets.find((s) => s.id === theme) ?? designSets[0];
  const elements = (currentSlide?.elements ?? []).filter((e) => !isBrokenElement(e));

  const addElement = (element: DeckElement) => {
    if (!currentSlide) {
      editor.toast('슬라이드를 먼저 추가하세요', 'error');
      return;
    }
    // Cascade away from any element sitting at exactly the same spot so a
    // double-clicked Insert button doesn't create an invisible duplicate.
    let { x, y } = element;
    const occupied = (px: number, py: number) =>
      elements.some((e) => e.x === px && e.y === py) ||
      recentInsertsRef.current.some((e) => e.x === px && e.y === py);
    while (occupied(x, y)) {
      x += 16;
      y += 16;
    }
    const marker = { x, y };
    recentInsertsRef.current.push(marker);
    setTimeout(() => {
      recentInsertsRef.current = recentInsertsRef.current.filter((m) => m !== marker);
    }, 2000);
    const placed = { ...element, x, y };
    void applyOps(
      [{ type: 'add_element', slideId: currentSlide.id, element: placed as never }],
      'Add element',
    ).then((ok) => ok && editor.setSelectedIds([placed.id]));
  };

  const addText = () =>
    addElement({
      id: newElementId(),
      type: 'text',
      x: 440,
      y: 320,
      w: 400,
      h: 60,
      text: 'New text',
      style: { token: 'body' },
    });

  const addShape = (shape: 'rect' | 'ellipse' | 'line') =>
    addElement({
      id: newElementId(),
      type: 'shape',
      x: 490,
      y: 285,
      w: 300,
      h: shape === 'line' ? 8 : 150,
      shape,
      ...(shape === 'line'
        ? { stroke: { color: 'token:accent', width: 3 } }
        : { fill: `token:${set?.shapeDefaults.fill ?? 'surface'}`, radius: set?.shapeDefaults.radius }),
    } as DeckElement);

  const addImageFile = (file: File) => {
    editor.toast('이미지 업로드 중…');
    imageElementFromFile(file)
      .then((el) => addElement(el))
      .catch((err: Error) => editor.toast(`이미지를 추가하지 못했어요 — ${err.message}`, 'error'));
  };

  const addImageUrl = () => {
    if (!imageUrl.trim()) return;
    editor.toast('이미지 가져오는 중…');
    imageElementFromUrl(imageUrl)
      .then((el) => {
        addElement(el);
        setImageUrl('');
        setImagePopover(false);
      })
      .catch((err: Error) => editor.toast(`이미지를 추가하지 못했어요 — ${err.message}`, 'error'));
  };

  const toggle = (p: 'diff' | 'guide') => setRightPanel(rightPanel === p ? null : p);

  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-ui-border bg-ui-panel px-3">
      <div className="max-w-48 truncate text-sm font-semibold" data-testid="deck-title">
        {deck.meta.title || 'Untitled'}
      </div>
      <span
        data-testid="save-indicator"
        className={`text-[11px] ${editor.saving ? 'text-ui-warn' : 'text-ui-text-dim'}`}
        title="Every change is saved to deck.json automatically"
      >
        {editor.saving ? '● Saving…' : '✓ Saved'}
      </span>
      {issues.length > 0 && (
        <span
          data-testid="issues-badge"
          title={issues.map((i) => `${i.path}: ${i.message}`).join('\n')}
          className="rounded bg-ui-danger/20 px-1.5 py-0.5 text-[11px] text-ui-danger"
        >
          {issues.length} issue{issues.length > 1 ? 's' : ''}
        </span>
      )}
      <div className="mx-1 h-5 w-px bg-ui-border" />
      <button className={BTN} data-testid="undo-btn" title="Undo (⌘Z)" onClick={() => void editor.undo()}>
        ↺
      </button>
      <button className={BTN} data-testid="redo-btn" title="Redo (⇧⌘Z)" onClick={() => void editor.redo()}>
        ↻
      </button>
      <div className="mx-1 h-5 w-px bg-ui-border" />

      {/* Insert tools */}
      <div className="flex items-center gap-1">
        <button data-testid="add-text" className={BTN} title="텍스트 추가" onClick={addText}>
          T 텍스트
        </button>
        <button data-testid="add-rect" className={BTN} title="사각형 추가" onClick={() => addShape('rect')}>
          ▭
        </button>
        <button data-testid="add-ellipse" className={BTN} title="원 추가" onClick={() => addShape('ellipse')}>
          ◯
        </button>
        <button data-testid="add-line" className={BTN} title="선 추가" onClick={() => addShape('line')}>
          —
        </button>
        <div className="relative">
          <button
            data-testid="add-image"
            className={`${BTN} ${imagePopover ? 'border-ui-accent' : ''}`}
            title="이미지 추가 (파일/URL — 캔버스에 드래그하거나 ⌘V 붙여넣기도 돼요)"
            onClick={() => setImagePopover((v) => !v)}
          >
            🖼 이미지
          </button>
          {imagePopover && (
            <div className="absolute top-9 left-0 z-40 flex w-64 flex-col gap-1.5 rounded-ui border border-ui-border bg-ui-panel p-2 shadow-ui-pop">
              <button
                data-testid="add-image-file"
                className={BTN}
                onClick={() => {
                  fileInput.current?.click();
                  setImagePopover(false);
                }}
              >
                파일에서 업로드…
              </button>
              <div className="flex gap-1">
                <input
                  data-testid="image-url-input"
                  value={imageUrl}
                  autoFocus
                  onChange={(e) => setImageUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addImageUrl();
                    if (e.key === 'Escape') setImagePopover(false);
                  }}
                  placeholder="이미지 URL 붙여넣기"
                  className="min-w-0 flex-1 rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1.5 py-1 text-xs"
                />
                <button data-testid="image-url-add" className={BTN} onClick={addImageUrl}>
                  Add
                </button>
              </div>
              <span className="text-[10px] text-ui-text-dim">
                캔버스에 파일을 드래그하거나 이미지를 ⌘V로 붙여넣어도 돼요
              </span>
            </div>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) addImageFile(file);
            e.target.value = '';
          }}
        />
      </div>

      <div className="mx-1 h-5 w-px bg-ui-border" />
      <label className="flex items-center gap-1.5 text-xs text-ui-text-dim">
        Theme
        <select
          data-testid="theme-select"
          className="rounded-ui-sm border border-ui-border bg-ui-panel-2 px-1.5 py-1 text-xs text-ui-text"
          value={theme}
          onChange={(e) => void editor.applyOps([{ type: 'set_theme', theme: e.target.value }], 'Switch theme')}
        >
          {designSets.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex-1" />
      <button
        className={`${BTN} ${rightPanel === 'diff' ? 'border-ui-accent' : ''}`}
        data-testid="panel-diff"
        onClick={() => toggle('diff')}
      >
        Changes
      </button>
      <button
        className={`${BTN} ${rightPanel === 'guide' ? 'border-ui-accent' : ''}`}
        data-testid="panel-guide"
        onClick={() => toggle('guide')}
      >
        Guide
      </button>
      <div className="mx-1 h-5 w-px bg-ui-border" />
      <button
        className={`${BTN} disabled:cursor-not-allowed disabled:opacity-40`}
        data-testid="presenter-btn"
        disabled={deck.slides.length === 0}
        title={deck.slides.length === 0 ? 'No slides to present' : 'Open presenter view'}
        onClick={() => window.open('/?presenter=1', 'pk-presenter', 'width=1100,height=700')}
      >
        Presenter
      </button>
      <button
        className={`${BTN} border-ui-accent bg-ui-accent-soft disabled:cursor-not-allowed disabled:opacity-40`}
        data-testid="play-btn"
        disabled={deck.slides.length === 0}
        title={deck.slides.length === 0 ? 'No slides to play' : 'Play (fullscreen)'}
        onClick={() => editor.setViewMode('play')}
      >
        ▶ Play
      </button>
      <button
        className={`${BTN} relative ${editor.agentPanelOpen ? 'border-ui-accent' : ''}`}
        data-testid="panel-agent"
        title="에이전트 채팅/체크포인트 패널"
        onClick={() => editor.setAgentPanelOpen(!editor.agentPanelOpen)}
      >
        🤖 Agent
        {editor.agentUnread > 0 && (
          <span
            data-testid="agent-unread"
            className="absolute -top-1.5 -right-1.5 rounded-full bg-ui-danger px-1 text-[10px] font-bold text-white"
          >
            {editor.agentUnread}
          </span>
        )}
      </button>
    </div>
  );
}
