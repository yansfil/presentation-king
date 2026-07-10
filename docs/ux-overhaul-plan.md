# Editor UX Overhaul Plan

Benchmarks: Gamma 3.0 (agent chat sidebar, card list nav, top toolbar), Canva / Google Slides / Keynote
(context menus, drag threshold, clipboard, paste-image, slide multi-select semantics).
Driven by user feedback on 2026-07-10 (9 items).

## Target layout

```
┌─────────────────────────────────────────────────────────────────────┐
│ Topbar: title · saved │ undo redo │ Insert: T ▭ ◯ ─ 🖼 │ theme │ … │ ▶ │
├───────┬─────────────────────────────────────┬──────────┬────────────┤
│ Slides│              Canvas                 │ Inspector│ Agent panel│
│ (nav, │  (drag threshold, cursor feedback,  │ (props   │ (chat log, │
│ multi-│   context menu, drop/paste image,   │  only)   │ checkpoints│
│ select│   zoom)                             │          │ as diff    │
│ , ctx │                                     │          │ cards, pin,│
│ menu) │                                     │          │ prompt)    │
├───────┴─────────────────────────────────────┴──────────┴────────────┤
│ Status bar: slide n/m · zoom · MCP status · agent waiting            │
└─────────────────────────────────────────────────────────────────────┘
```

The bottom PromptBar is removed. The agent conversation moves to a right sidebar
(Gamma-style), which also hosts agent checkpoints rendered as diff cards — this is
the primary surface for "what did the agent just change?".

## Workstreams

### A. Input correctness (user bugs)

- **A1 image file upload**: replace `btoa(String.fromCharCode(...))` (stack overflow
  on >~100KB files) with `FileReader.readAsDataURL`; add error toasts; size the new
  element to the image's aspect ratio; add canvas drag-&-drop and Cmd+V paste of
  image files/URLs.
- **A2 drag feel**: 4px drag threshold before a move/reorder starts (click never
  nudges); `move` cursor over elements, `grabbing` during drag; zero-delta drags
  commit nothing.
- **A3 html-embed editing**: Inspector "HTML" section (draft textarea + Apply) for
  `html-embed` elements; double-click and context-menu "Edit HTML" select it.
- **A4 context menu**: right-click on canvas elements (edit / duplicate / copy /
  paste / z-order / delete), on empty canvas (paste / select all / insert), and on
  slide thumbnails (add / duplicate / delete, multi-aware).
- **A5 slide multi-select**: click = select, shift+click = contiguous range from
  current, cmd+click = toggle; selection ring always visible; reorder drag only
  starts after the threshold and always ends on global mouseup.

### B. Agent surface (Gamma-style)

- **B1 Agent panel** (right sidebar, toggleable, default open): MCP/waiting status
  header, message log (user prompts + agent checkpoints), pin controls, prompt
  input at the bottom.
- **B2 checkpoint diff cards**: every agent checkpoint appears in the log as a card
  with change counts and `View diff` (opens canvas highlights + change list) and
  `Restore` actions. New checkpoints arriving over WS raise a toast and an unread
  badge — agent changes are always visualized, never silent.

### C. Editor polish

- **C1 topbar**: insert tools promoted to the topbar (Text / Rect / Ellipse / Line /
  Image), panels consolidated (Changes, Guide, Agent toggle).
- **C2 clipboard**: internal element clipboard with Cmd+C/X/V (paste offsets, works
  across slides).
- **C3 slide navigation keys**: PageUp/PageDown (and arrow up/down with nothing
  selected) switch slides.
- **C4 status bar**: slide position, zoom control (fit / 100%), MCP + waiting status.
- **C5 zoom**: fit-to-window default plus manual zoom levels with scrollable canvas.

## Non-goals (unchanged from PRD)

Hosting/sharing, PPTX, realtime collab, animations, freeform pen, table cell
editing beyond html-embed source editing, desktop app, built-in AI.

## Verification

Playwright e2e keeps existing testids (`prompt-input`, `pin-btn`, `mcp-status`, …)
which move into the Agent panel/status bar. A persona-driven usability pass runs
against the real browser (chromux) with a written behavior → expectation table;
findings loop back into fixes until clean.
