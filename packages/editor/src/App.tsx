import { useState } from 'react';
import { EditorProvider, useEditor } from './state';
import Topbar from './components/Topbar';
import SlideSidebar from './components/SlideSidebar';
import CanvasStage from './components/CanvasStage';
import Inspector from './components/Inspector';
import PromptBar from './components/PromptBar';
import PlayMode from './components/PlayMode';
import PresenterView from './components/PresenterView';
import { CheckpointsPanel, DiffPanel, GuidePanel } from './components/Panels';

function Toasts() {
  const { toasts } = useEditor();
  return (
    <div className="pointer-events-none fixed bottom-16 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-1.5">
      {toasts.map((t) => (
        <div
          key={t.id}
          data-testid={`toast-${t.kind}`}
          className={`rounded-ui px-3 py-1.5 text-xs shadow-ui-pop ${
            t.kind === 'error' ? 'bg-ui-danger text-white' : 'bg-ui-panel-2 text-ui-text'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

function EditorShell() {
  const editor = useEditor();
  const [rightPanel, setRightPanel] = useState<'checkpoints' | 'diff' | 'guide' | null>(null);

  // Leaving the Changes panel must also leave diff mode — otherwise the
  // before-preview keeps the canvas read-only with no visible way out.
  const changePanel = (p: 'checkpoints' | 'diff' | 'guide' | null) => {
    setRightPanel(p);
    if (p !== 'diff' && editor.diffView) editor.setDiffView(null);
  };

  if (!editor.deck) {
    return (
      <div className="flex h-screen items-center justify-center bg-ui-bg text-ui-text-dim">
        <span data-testid="app-title">presentation-king — loading deck…</span>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-ui-bg text-ui-text" data-testid="app-title">
      <Topbar rightPanel={rightPanel} setRightPanel={changePanel} />
      <div className="flex min-h-0 flex-1">
        <SlideSidebar />
        <CanvasStage />
        {rightPanel && (
          <div className="w-72 shrink-0 overflow-y-auto border-l border-ui-border bg-ui-panel">
            {rightPanel === 'checkpoints' && <CheckpointsPanel />}
            {rightPanel === 'diff' && <DiffPanel />}
            {rightPanel === 'guide' && <GuidePanel />}
          </div>
        )}
        <Inspector />
      </div>
      <PromptBar />
      {editor.viewMode === 'play' && <PlayMode />}
      <Toasts />
    </div>
  );
}

export default function App() {
  const isPresenter = new URLSearchParams(location.search).has('presenter');
  return (
    <EditorProvider>
      {isPresenter ? <PresenterView /> : <EditorShell />}
    </EditorProvider>
  );
}
