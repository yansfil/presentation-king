# CLAUDE.md

Agent-facing notes for working on this codebase. Product/user docs are README.md and INSTALL.md — read those for what the tool does and how to install it. This file is about how to work on the code itself.

## What this is

A BYO-agent presentation editor. `deck.json` is the source-of-truth scene graph; one deck server per deck folder owns all writes; one renderer draws the editor canvas, the export bundle, and the PDF. See README.md "How it works".

## Commands

```sh
pnpm install
pnpm dev                          # editor (5173) + deck server on examples/sample-deck (PK_DECK_DIR to override)
pnpm build && pnpm typecheck && pnpm lint
pnpm test                         # all vitest suites
pnpm test:schema                  # validator fixtures
pnpm test:history                 # undo lanes, checkpoints, diff, history cap
pnpm test:mcp                     # deck server + MCP integration (blast radius, digest, wait_for_prompt)
pnpm test:export                  # bundle/PDF/asset localization + sample-deck overflow guard
pnpm test:hook                    # session-start hook snippet
pnpm test:e2e                     # Playwright; webServer auto-starts `pnpm dev` with e2e/.deck-run
```

Node 20+, pnpm. `pnpm exec playwright install chromium` once for PDF/screenshots/e2e.

## Structure locks (from the approved PRD — do not change without re-approval)

- **Single renderer**: `packages/renderer` `renderSlide` is consumed by the editor canvas, export bundle, PDF print, and MCP screenshots. Never fork rendering.
- **Single deck server + single write queue**: every mutation (human op, agent `apply_ops`, undo, restore) goes through `DeckStore.enqueue` in `packages/server/src/deck-store.ts`. Any new mutation path must too.
- **MCP is the agent's primary path**; direct `deck.json` edits are detect/quarantine-only (broken elements are rendered visibly and written back on save — never destroyed, never auto-merged).
- **Two undo lanes**: Cmd+Z walks only the human lane; agent changes revert only via checkpoint restore. Both derive from the one `HistoryLog` event log (capped: 500 events / 100 checkpoints).
- **Blast radius**: enforced at write time in `applyAgent` — a pinned selection rejects out-of-pin agent ops atomically. Pins referencing deleted targets are pruned after every write.
- Non-goals (don't sneak in): hosting/sharing, PPTX, realtime collab, animations, freeform pen, table cell editing (html-embed instead), desktop app, built-in AI, layout-reflow theme switching.

Monorepo: `packages/schema` (types, zod validator, ops, history, diff) · `design-sets` (3 sets × 4 layers; color token names identical across sets so themes swap safely) · `renderer` · `server` (+MCP stdio) · `editor` (React+Tailwind+Vite) · `cli` (init/serve/export/mcp + hooks/inject-digest.mjs). `e2e/` and `examples/` are top-level.

## Hard-won patterns (violating these reintroduced real bugs)

- **Keyboard shortcuts match `e.code` (physical key), not `e.key`** — with a Korean IME, `e.key` for Cmd+Z arrives as 'ㅋ'. See `isKey()` in `CanvasStage.tsx`.
- **Interaction handlers must survive their target being deleted mid-gesture** (agent op or another tab): re-check existence at every commit point (mousemove, mouseup, blur), never `find(...)!`. This one root cause produced three major bugs (drag crash, editing freeze, play/presenter stale-index crash).
- **Server-synced inputs use draft state + commit on Enter/blur**, never commit-per-keystroke (`NumberField` in `Inspector.tsx`). Rapid arrow-key nudges accumulate locally and flush once idle (`nudgeRef`/`flushNudge`).
- **Never define a React component inside another component's body** — new identity every render remounts it and wipes input state (the original `ColorPicker` bug).
- **contentEditable emptied by the user leaves `"\n"` in `innerText`** — normalize before committing (`commitText`).
- **Transient mode state must be cleaned on every exit path**: the diff before-preview lives in global state; closing the Changes panel must clear it (`changePanel` in `App.tsx`) and all mutations are blocked while it's active (`blockedByPreview` in `state.tsx`).
- The inline text editor **hides the underlying rendered element** while open (`useLayoutEffect` in `CanvasStage.tsx`) — otherwise text doubles up.
- User-input failures return **400 via `UserInputError`** (`packages/server/src/errors.ts`), never 500.
- **Drag needs a threshold** (4 screen px in `CanvasStage`, 5 in `SlideSidebar`) — without it every click nudges the element / starts a reorder. Slide reorder must end on a **window** mouseup, or the drag state sticks when released outside the sidebar.
- **Marquee selects by containment, not intersection** — a full-bleed background element joins every intersection marquee. Same reason: mousedown on an *unselected* full-bleed element starts a marquee (a plain click still selects it via `clickId`).
- **Image file upload must not use `btoa(String.fromCharCode(...bytes))`** — stack overflow past ~100KB. Use `FileReader.readAsDataURL` (`src/images.ts`).
- The agent surface is `AgentPanel.tsx` (right sidebar): chat log + checkpoint diff cards; it owns testids `prompt-input`, `pin-btn`, `mcp-status`, `checkpoint-restore-*`. There is no bottom PromptBar anymore. New checkpoints are detected in `state.tsx` by diffing range ids (toast + unread badge).

## E2E / verification gotchas

- Screen px ≠ canvas px: always convert via `stageGeom`/`toScreen` in `e2e/helpers.ts` (stage boundingBox.width / 1280). Skipping this caused multiple false-positive "bug" reports.
- Playwright `page.mouse.click(x, y, { modifiers })` silently ignores modifiers — wrap with `keyboard.down('Shift')` / `keyboard.up` (see `clickElement` helper).
- Ops apply async: poll `/api/deck` (`expectElement` helper) instead of asserting immediately; allow 300–600ms.
- `pnpm test:e2e` needs no running dev server (webServer starts its own with a fresh `e2e/.deck-run` deck; `reuseExistingServer: false` on purpose — don't flip it, a stale deck breaks the serial specs).
- Playwright the *library* resolves only from packages with it as a dependency — ad-hoc browser scripts must live under `packages/server/` (or `packages/cli/`).
- When spawning QA subagents, make them **write reports to a file before their final message** — final messages get lost. Past loop evidence: `.hoyeon/verify/persona-rounds/`, summary in `.hoyeon/verify/latest-report.md`.

## Known deferred items

- CLI publishes nothing yet: `workspace:*` deps + editor dist resolved via monorepo path — bundling work needed before npm publish (also naming is undecided, H4).
- MCP-started headless deck server lives and dies with the MCP process (in-process start in `ensureDeckServer`) — detached spawn is a follow-up.
- D6 performance envelope (50 slides / 100 elements, PDF < 30s) is a PRD target, unmeasured.
- History is capped by drop-oldest, no compaction.

## Deeper history

- PRD: `.hoyeon/prd/agent-native-slides-editor/prd.md` · implementation receipt/reviews: `.hoyeon/implement/agent-native-slides-editor/`
- Human gates still open: H1 design-set quality, H2 editing feel, H3 finish `examples/agent-generated-deck` without prompts, H4 naming.
