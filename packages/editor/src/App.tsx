import { useState } from 'react';
import { EditorProvider, useEditor } from './state';
import Topbar from './components/Topbar';
import SlideSidebar from './components/SlideSidebar';
import CanvasStage from './components/CanvasStage';
import Inspector from './components/Inspector';
import AgentPanel from './components/AgentPanel';
import PlayMode from './components/PlayMode';
import PresenterView from './components/PresenterView';
import { DiffPanel, GuidePanel } from './components/Panels';

function Toasts() {
  const { toasts } = useEditor();
  return (
    <div className="pointer-events-none fixed bottom-10 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-1.5">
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

const ZOOMS: { label: string; value: 'fit' | number }[] = [
  { label: 'Fit', value: 'fit' },
  { label: '50%', value: 0.5 },
  { label: '75%', value: 0.75 },
  { label: '100%', value: 1 },
];

function StatusBar() {
  const editor = useEditor();
  const { deck, currentSlideId, zoom, agents, agentWaiting } = editor;
  const index = deck ? deck.slides.findIndex((s) => s.id === currentSlideId) : -1;
  return (
    <div className="flex h-7 shrink-0 items-center gap-3 border-t border-ui-border bg-ui-panel px-3 text-[11px] text-ui-text-dim">
      <span data-testid="slide-position">
        {deck && index >= 0 ? `슬라이드 ${index + 1} / ${deck.slides.length}` : '슬라이드 없음'}
      </span>
      <div className="h-4 w-px bg-ui-border" />
      <div className="flex items-center gap-1" data-testid="zoom-control">
        {ZOOMS.map((z) => (
          <button
            key={z.label}
            data-testid={`zoom-${z.label}`}
            className={`rounded px-1.5 py-0.5 hover:text-ui-text ${
              zoom === z.value ? 'bg-ui-panel-2 text-ui-accent' : ''
            }`}
            onClick={() => editor.setZoom(z.value)}
          >
            {z.label}
          </button>
        ))}
      </div>
      <div className="flex-1" />
      {!editor.agentPanelOpen && (
        <button
          className={agents.length > 0 ? 'text-ui-ok' : 'text-ui-text-dim'}
          data-testid="statusbar-mcp"
          title="Agent 패널 열기"
          onClick={() => editor.setAgentPanelOpen(true)}
        >
          {agents.length > 0 ? `● MCP connected (${agents.length})` : '○ MCP not connected'}
          {agentWaiting ? ' · waiting' : ''}
        </button>
      )}
    </div>
  );
}

function EditorShell() {
  const editor = useEditor();
  const [rightPanel, setRightPanel] = useState<'diff' | 'guide' | null>(null);

  // Leaving the Changes panel must also leave diff mode — otherwise the
  // before-preview keeps the canvas read-only with no visible way out.
  const changePanel = (p: 'diff' | 'guide' | null) => {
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
            {rightPanel === 'diff' && <DiffPanel />}
            {rightPanel === 'guide' && <GuidePanel />}
          </div>
        )}
        <Inspector />
        {editor.agentPanelOpen && <AgentPanel />}
      </div>
      <StatusBar />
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
