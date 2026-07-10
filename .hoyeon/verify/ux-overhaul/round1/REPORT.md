# UX Overhaul — Round 1 chromux Usability Report

- Target: presentation-king editor at http://127.0.0.1:5199 (scratch deck `/tmp/pk-qa-deck`, copy of `examples/agent-generated-deck`)
- Method: real Chrome via chromux (raw CDP mouse/key dispatch), deck state polled through `GET /api/deck`, agent ops via `POST /api/agent/ops`
- Stage geometry: main canvas origin (200,227), scale 0.725 (stage width / 1280). All canvas clicks converted through this.
- Date: 2026-07-10
- Screenshots: `./screenshots/`

## Result counts

- PASS: 28
- PARTIAL / FAIL: 2 (S13, S14 — image aspect-ratio bug; image still inserts and renders)
- SKIPPED: 1 (S15 — cannot synthesize a trusted file-drop in CDP)

No console errors and no failed network requests across the whole session (verified via `watch console` and a network-error sweep after a full reload).

## Scenario table

| ID | User behavior | Expected | Actual | Verdict | Evidence |
|----|---------------|----------|--------|---------|----------|
| S1 | Click an element | Selects, no x/y nudge | Outline appears, Inspector SELECTION(1) X120 Y230; deck unchanged (120,230→120,230) | PASS | s1-select.png |
| S2 | Drag element ≥10px | Moves w/ snap guides, deck updates | 120,230→286,300 (matches screen delta); vertical snap-guide line at shared x=120 (`data-testid="snap-guide"`) | PASS | s2-snap-guide.png |
| S3 | Hover element vs empty | `move` vs default cursor | Element `move`; empty `auto` | PASS | — |
| S4 | Dbl-click text, type, click away | Inline editor, no doubling, commits | contenteditable overlay focused, underlying hidden; "QA EDITED BYLINE" committed to deck | PASS | s4-inline-editor.png |
| S5 | Slide5 html-embed: edit HTML, 적용 | Inspector HTML textarea, re-renders | `적용 (⌘↵)` present; "Surface"→"SURFACE-QA" applied, canvas re-rendered, deck updated | PASS | s5-html-embed-edit.png |
| S6 | Dbl-click html-embed | Textarea focus | activeElement = table `<textarea>` | PASS | — |
| S7 | Right-click element → 복제, 삭제 | Full menu; both work | HTML 편집/복사/잘라내기/복제/맨앞/맨뒤/삭제; 복제 +1, 삭제 −1 | PASS | s7-context-menu.png |
| S8 | Right-click empty → 전체 선택 | 붙여넣기/전체 선택/여기에 텍스트 추가 | Items correct; 전체 선택 → Selection(2) | PASS | — |
| S9 | Cmd+C then Cmd+V | Copy offset ~16px | Copy works (Cmd+C toast + context 복사); context 붙여넣기 pastes; keyboard Cmd+V routes through OS trusted `paste` event (CanvasStage.tsx:614) — not fireable by synthetic CDP keys. pk-elements path applies +16,+16 (code-confirmed :636). | PASS (kbd-V not harness-testable) | — |
| S10 | Drag empty canvas | Marquee (bg no move) | Marquee `border border-ui-accent` renders; nothing enclosed → no selection. NOTE: deck has no full-bleed bg element, so the bg-specific nuance untestable. | PASS (note) | s10-marquee.png |
| S11 | Marquee around 2 elements | Only those selected | kicker+title enclosed → Selection(2) | PASS | — |
| S12 | Escape mid-drag | Cancels, returns | el-t-title stayed 286,300 | PASS | — |
| S13 | Upload ≥500KB PNG | Sized to aspect ratio | Inserts + renders, BUT box fixed 500×350 for a 900×900 source — aspect NOT preserved (root cause below) | PARTIAL/FAIL | s13-image-menu.png, s13-image-uploaded.png |
| S14 | Add image URL | Image appears | URL localized (288×288) + inserted; same 500×350 sizing bug | PARTIAL/FAIL | s14-url-image.png |
| S15 | Drag-drop image file | Added at drop | `onDrop` exists (CanvasStage.tsx:826); CDP cannot synthesize trusted file drop | SKIPPED | — |
| S16 | Click s2, shift+click s4 | 2,3,4 + "3 slides selected" | 슬라이드2/6; "3 slides selected", rings 2/3/4 | PASS | — |
| S17 | Cmd+click s6 | 4 slides | "4 slides selected", rings 2/3/4/6 | PASS | s17-multiselect-slides.png |
| S18 | Multi-bar Duplicate/Delete/Undo | Append/remove/restore | Dup 6→10, Del 10→6, Undo→10, Redo→6 | PASS | — |
| S19 | Drag thumb reorder; plain click no reorder | >5px drag only | Plain click no change; drag reorders | PASS | — |
| S20 | Right-click thumb → 복제 | 아래새슬라이드/복제/맨위/맨아래/삭제 | Items correct; 복제 +1 slide | PASS | — |
| S21 | Arrow/Page keys | Slide nav | Down 2→3→4, Up→3, PgDn→4, PgUp→3 | PASS | — |
| S22 | Type prompt, Enter | idle/MCP status; "대기열에 저장됨" | Status present; bubble "대기열에 저장됨 · time" + "queued for next wait" | PASS | s31-final-overview.png |
| S23 | Select → 📌 Pin; unpin | Pin indicator; unpin | Element "📌 Pin (1)"→"📌 1 element(s)" + blast text; slide "📌 1 slide"; unpin clears | PASS | s23-pin.png |
| S24 | POST agent op | Toast + checkpoint card + Diff/되돌리기 | y300→150; card "🤖 agent · QA agent tweak · 요소1변경 · moved text" + Diff/되돌리기. Toast transient (1s auto-dismiss, not captured). | PASS | s24-agent-checkpoint.png |
| S25 | Diff 보기; 하이라이트 끄기 | Jump to slide, warn box; clear | Slide1, amber `border-2 border-ui-warn` box; 하이라이트 끄기 clears, button reverts | PASS | s25-diff-highlight.png |
| S26 | ↩ 되돌리기 | Agent change reverts | el-t-title y150→300 | PASS | — |
| S27 | Close panel; agent op; reopen | MCP in statusbar; unread badge; clears | Closed→statusbar MCP; op→"🤖 Agent1"; reopen→cleared | PASS | s27-unread-badge.png |
| S28 | Changes: ranges, Show state before, close | Ranges; read-only preview; close restores | Ranges listed; "Show state before this change"→banner "editing disabled", drag blocked; close→editing restored (drag 120,550→230,576) | PASS | s28-changes-panel.png, s28-range-detail.png, s28-before-preview.png |
| S29 | Zoom 100% then Fit | Larger+scrollable; Fit returns | 928px→1280px, scrollW1326>1280; Fit→928px | PASS | — |
| S30 | Cmd+Z / ⇧Cmd+Z | Undo/redo | Undo 230,576→120,550; Redo→230,576 | PASS | — |
| S31 | Overall visual + console | No overlap/clip; no errors | Layout intact post-reload; checkpoints persisted; 0 console msgs; network failureCount 0 | PASS | s31-final-overview.png |

## Findings (blocking > major > minor)

### MAJOR — Uploaded / URL images never sized to aspect ratio (always 500×350)
- Repro: 🖼 이미지 → upload a 900×900 PNG (or add a URL image) → new element box is always 500×350 regardless of source dimensions.
- Impact: every inserted image gets a fixed non-aspect box; with `fit:'cover'` this crops and mis-sizes. Fails S13/S14 "sized to aspect ratio". Affects file upload, URL, and (shared code) paste/drop.
- Root cause: `packages/editor/src/images.ts` `imageDims()` (l.19-26) loads the raw returned `src` ("assets/…") into `new Image()`. That relative path resolves to `/assets/…`, which the server answers with the SPA index.html fallback (HTTP 200 HTML), so `<img>` decode fails → `onerror` → returns fallback `{w:500,h:350}`; `fitBox` yields 500×350.
  - The renderer resolves correctly via `resolveAsset(el.src, {assetBase:'/assets-deck/'})` (`packages/renderer/src/render.ts:53`, used by `CanvasStage.tsx:123`), so the image DISPLAYS fine (natural 900×900). Only dimension-detection uses the wrong URL.
  - Evidence: `fetch('assets/…')`→200 (HTML); `new Image().src='assets/…'`→onerror; `fetch('/assets-deck/assets/…')`→200 and `<img>` natural 900×900.
- Fix: have `imageDims()` load through the same `/assets-deck/` asset base as the renderer, or return true dimensions from the server upload response.

### MINOR / NOTE — keyboard Cmd+V paste not verifiable in harness
- Copy is keydown-handled (Cmd+C works); paste is intentionally on the OS `paste` ClipboardEvent (CanvasStage.tsx:614) for cross-tab + image support. Synthetic CDP keys can't produce a trusted paste event. Context-menu 붙여넣기 works; pk-elements path applies +16 offset in code. Recommend a manual Cmd+V check.

### MINOR / NOTE — no full-bleed background fixture (S10/S11)
- No element spans the full 1280×720 canvas in this deck, so "drag on full-bleed bg → marquee not move" / "plain click selects bg" couldn't be exercised exactly. Marquee-on-empty and marquee-selects-enclosed both pass. Recommend a fixture slide with a full-bleed background.

### NOTE — S24 confirmation toast is transient
- "에이전트가 변경했어요…" auto-dismisses; not captured 1s later. Durable evidence (checkpoint card + Diff/되돌리기) present and correct. Not a defect.

## Test-artifact notes (not product defects)
- A leftover noise test image remains on slide 1 (cleanup click missed it; overlaps title). Harmless.
- Delete key removes selected elements (verified). Earlier apparent "Backspace didn't delete" / "Cmd+C didn't copy" were operator error: wrong CDP modifier bitmask (8=Shift, 4=Meta), corrected mid-session. All keyboard shortcuts work with the correct Meta modifier.

## Round 2 — image aspect fix + full-bleed background

- Fresh server + hard-reloaded tab (cache bypass) on a clean `/tmp/pk-qa-deck`.
- Verifying the MAJOR image-aspect fix (`imageDims()` now prefixes deck-relative srcs with `/assets-deck/`) and the full-bleed background behaviors.

### Result: all verifications PASS. The MAJOR image bug is fixed. One MINOR observation (Escape does not deselect).

| ID | Behavior | Expected | Actual | Verdict | Evidence |
|----|----------|----------|--------|---------|----------|
| R2-S13 | Upload 900×900 PNG | Square box (w==h, ≤640) | el-i9ebcf6x = 480×480 (w==h) | PASS | r2-s13-square-upload.png |
| R2-S14 | Add 288×288 URL image | Square box | el-qe8k2rzz = 288×288 (w==h) | PASS | r2-s14-square-url.png |
| R2-S10a | Drag starting on unselected full-bleed bg | Marquee appears, bg x/y unchanged | Marquee rect rendered; el-qa-bg stayed 0,0 | PASS | r2-s10a-bg-marquee.png |
| R2-S10b | Plain click on bg | bg selected (selection-box-el-qa-bg) | SELECTION(1), selection-box-el-qa-bg present | PASS | r2-s10b-bg-selected.png |
| R2-S10c | Drag the now-selected bg | Moves; Cmd+Z restores | el-qa-bg 0,0→138,100; Cmd+Z→0,0 | PASS | — |
| R2-S10d | Marquee around small elements | Only those selected, bg excluded | SELECTION(3) = el-p-h/el-p-card/el-p-quote; bg NOT included; bg stayed 0,0 | PASS | r2-s10d-marquee-excludes-bg.png |

Fix confirmed: both file-upload and URL images now size to their true aspect ratio (square sources → square boxes, capped at 640). The renderer and `imageDims()` now agree on the `/assets-deck/` asset base.

Full-bleed background behavior is correct end to end: a drag that starts on the unselected background produces a marquee (background does not move); a plain click selects the background; once selected it drags normally (undoable); and a marquee never picks up the oversized background, only fully-enclosed elements.

### MINOR — Escape does not clear the selection
- Repro: select any element(s) → press Escape → selection persists (SELECTION(n) unchanged). Escape does cancel an in-progress drag (verified round 1 S12), but it does not deselect.
- Why it matters here: on a slide fully covered by a full-bleed background element there is no empty canvas region to click, so the only way to deselect is to select a different element. On normal slides, clicking an empty area still deselects, so impact is limited to full-bleed-covered slides. Low severity; consider making Escape also clear selection.

### Cleanup
- Full-bleed `el-qa-bg` fixture was added to `sl-problem` for this round; the scratch deck `/tmp/pk-qa-deck` is deleted at end of run, so no artifact persists.
