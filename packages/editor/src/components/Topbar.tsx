import { activeThemeId } from '@presentation-king/design-sets';
import { useEditor } from '../state';

const BTN =
  'rounded-ui-sm border border-ui-border bg-ui-panel-2 px-2.5 py-1 text-xs text-ui-text hover:border-ui-accent';

export default function Topbar({
  rightPanel,
  setRightPanel,
}: {
  rightPanel: string | null;
  setRightPanel(p: 'checkpoints' | 'diff' | 'guide' | null): void;
}) {
  const editor = useEditor();
  const { deck, designSets, issues } = editor;
  if (!deck) return null;

  const theme = activeThemeId(deck.meta);

  const toggle = (p: 'checkpoints' | 'diff' | 'guide') =>
    setRightPanel(rightPanel === p ? null : p);

  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-ui-border bg-ui-panel px-3">
      <div className="font-semibold text-sm" data-testid="deck-title">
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
      <div className="mx-2 h-5 w-px bg-ui-border" />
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
      <div className="mx-2 h-5 w-px bg-ui-border" />
      <button className={BTN} data-testid="undo-btn" title="Undo (⌘Z)" onClick={() => void editor.undo()}>
        ↺ Undo
      </button>
      <button className={BTN} data-testid="redo-btn" title="Redo (⇧⌘Z)" onClick={() => void editor.redo()}>
        ↻ Redo
      </button>
      <div className="flex-1" />
      <button
        className={`${BTN} ${rightPanel === 'checkpoints' ? 'border-ui-accent' : ''}`}
        data-testid="panel-checkpoints"
        onClick={() => toggle('checkpoints')}
      >
        Checkpoints
      </button>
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
      <div className="mx-2 h-5 w-px bg-ui-border" />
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
    </div>
  );
}
