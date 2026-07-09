import { CANVAS_HEIGHT, CANVAS_WIDTH, type EditorDeck } from '@presentation-king/schema';
import { escapeHtml, renderSlide, SLIDE_BASE_CSS, type RenderOptions } from './render.js';

/**
 * Standalone HTML documents built on the shared slide renderer:
 *  - export bundle: offline viewer with keyboard navigation + fullscreen
 *  - print page: one slide per PDF page (Chromium print pipeline)
 */

const VIEWER_CSS = `
html, body { margin: 0; height: 100%; background: #101014; }
#pk-viewer { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
.pk-stage { position: relative; width: ${CANVAS_WIDTH}px; height: ${CANVAS_HEIGHT}px; transform-origin: center center; box-shadow: 0 8px 48px rgba(0,0,0,.55); }
.pk-frame { position: absolute; inset: 0; display: none; }
.pk-frame.active { display: block; }
#pk-hud { position: fixed; right: 16px; bottom: 12px; color: #9aa1b0; font: 13px/1 -apple-system, BlinkMacSystemFont, sans-serif; user-select: none; }
`;

const VIEWER_JS = `
(function () {
  var frames = Array.prototype.slice.call(document.querySelectorAll('.pk-frame'));
  var hud = document.getElementById('pk-hud');
  var i = 0;
  function show(n) {
    i = Math.max(0, Math.min(frames.length - 1, n));
    frames.forEach(function (f, k) { f.classList.toggle('active', k === i); });
    if (hud) hud.textContent = (i + 1) + ' / ' + frames.length;
    if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
  }
  function fit() {
    var stage = document.querySelector('.pk-stage');
    if (!stage) return;
    var s = Math.min(window.innerWidth / ${CANVAS_WIDTH}, window.innerHeight / ${CANVAS_HEIGHT});
    stage.style.transform = 'scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { show(i + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { show(i - 1); e.preventDefault(); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(frames.length - 1);
    else if (e.key === 'f' || e.key === 'F') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
  });
  document.addEventListener('click', function (e) {
    if (e.clientX > window.innerWidth / 2) show(i + 1); else show(i - 1);
  });
  var fromHash = parseInt(location.hash.slice(1), 10);
  show(isNaN(fromHash) ? 0 : fromHash - 1);
  fit();
})();
`;

export function renderExportDocument(deck: EditorDeck, opts?: Partial<RenderOptions>): string {
  const renderOpts: RenderOptions = { mode: 'export', assetBase: opts?.assetBase ?? './' };
  const frames = deck.slides
    .map((slide, idx) => `<div class="pk-frame${idx === 0 ? ' active' : ''}">${renderSlide(deck, slide, renderOpts)}</div>`)
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(deck.meta.title || 'Presentation')}</title>
<style>${SLIDE_BASE_CSS}${VIEWER_CSS}</style>
</head>
<body>
<div id="pk-viewer"><div class="pk-stage">
${frames}
</div></div>
<div id="pk-hud"></div>
<script>${VIEWER_JS}</script>
</body>
</html>`;
}

export function renderPrintDocument(deck: EditorDeck, opts?: Partial<RenderOptions>): string {
  const renderOpts: RenderOptions = { mode: 'print', assetBase: opts?.assetBase ?? './' };
  const pages = deck.slides
    .map((slide) => `<div class="pk-page">${renderSlide(deck, slide, renderOpts)}</div>`)
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>${escapeHtml(deck.meta.title || 'Presentation')}</title>
<style>
${SLIDE_BASE_CSS}
html, body { margin: 0; padding: 0; }
@page { size: ${CANVAS_WIDTH}px ${CANVAS_HEIGHT}px; margin: 0; }
.pk-page { width: ${CANVAS_WIDTH}px; height: ${CANVAS_HEIGHT}px; page-break-after: always; break-after: page; overflow: hidden; }
.pk-page:last-child { page-break-after: auto; break-after: auto; }
</style>
</head>
<body>
${pages}
</body>
</html>`;
}
