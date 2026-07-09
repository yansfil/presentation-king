import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  isBrokenElement,
  type EditorDeck,
  type EditorElement,
  type EditorSlide,
} from '@presentation-king/schema';
import {
  activeThemeId,
  getDesignSet,
  listDesignSets,
  resolveColor,
  resolveTextStyle,
  type DesignSet,
} from '@presentation-king/design-sets';

/**
 * The single renderer (structure lock): the editor canvas, the exported
 * bundle, and the PDF print page all render slides through this module, so
 * their output cannot drift apart.
 */

export type RenderMode = 'editor' | 'export' | 'print';

export interface RenderOptions {
  mode: RenderMode;
  /** Prefix for deck-relative asset paths (e.g. "/assets-deck/" or "./"). */
  assetBase?: string;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function styleAttr(styles: Record<string, string | number | undefined>): string {
  const body = Object.entries(styles)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
  return `style="${body}"`;
}

function px(n: number): string {
  return `${n}px`;
}

function resolveAsset(src: string, opts: RenderOptions): string {
  if (/^(data:|https?:)/.test(src)) return src;
  const base = opts.assetBase ?? './';
  return base + src.replace(/^\.\//, '');
}

function renderBroken(el: EditorElement & { type: '__broken__' }, opts: RenderOptions): string {
  if (opts.mode !== 'editor') return '';
  const errors = escapeHtml(el.errors.slice(0, 3).join('\n'));
  return `<div class="pk-el pk-broken" data-el-id="${escapeHtml(el.id)}" data-el-type="__broken__" ${styleAttr(
    {
      position: 'absolute',
      left: px(el.x),
      top: px(el.y),
      width: px(el.w),
      height: px(el.h),
      border: '2px dashed #ff5d5d',
      background: 'rgba(255,93,93,0.08)',
      color: '#ff5d5d',
      font: '12px/1.4 monospace',
      padding: '8px',
      overflow: 'hidden',
      'box-sizing': 'border-box',
      'white-space': 'pre-wrap',
    },
  )}><strong>Broken element</strong>\n${errors}</div>`;
}

export function renderElement(el: EditorElement, set: DesignSet, opts: RenderOptions): string {
  if (isBrokenElement(el)) {
    return renderBroken(el, opts);
  }
  const base: Record<string, string | number | undefined> = {
    position: 'absolute',
    left: px(el.x),
    top: px(el.y),
    width: px(el.w),
    height: px(el.h),
    opacity: el.opacity,
    'box-sizing': 'border-box',
  };
  const id = escapeHtml(el.id);

  switch (el.type) {
    case 'text': {
      const rs = resolveTextStyle(set, el.style);
      return `<div class="pk-el pk-text" data-el-id="${id}" data-el-type="text" ${styleAttr({
        ...base,
        color: rs.color,
        'font-family': rs.fontFamily,
        'font-size': px(rs.fontSize),
        'font-weight': rs.fontWeight,
        'font-style': rs.italic ? 'italic' : undefined,
        'line-height': String(rs.lineHeight),
        'letter-spacing': rs.letterSpacing !== undefined ? px(rs.letterSpacing) : undefined,
        'text-align': rs.align,
        'white-space': 'pre-wrap',
        'overflow-wrap': 'break-word',
      })}>${escapeHtml(el.text)}</div>`;
    }
    case 'image': {
      const src = escapeHtml(resolveAsset(el.src, opts));
      return `<div class="pk-el pk-image" data-el-id="${id}" data-el-type="image" ${styleAttr({
        ...base,
        'border-radius': el.radius !== undefined ? px(el.radius) : undefined,
        overflow: 'hidden',
      })}><img src="${src}" alt="${escapeHtml(el.alt ?? '')}" draggable="false" ${styleAttr({
        width: '100%',
        height: '100%',
        'object-fit': el.fit ?? 'cover',
        display: 'block',
      })}/></div>`;
    }
    case 'shape': {
      const fill = resolveColor(set, el.fill) ?? 'transparent';
      const stroke = el.stroke
        ? `${el.stroke.width}px solid ${resolveColor(set, el.stroke.color) ?? '#000'}`
        : undefined;
      if (el.shape === 'line') {
        const color = el.stroke ? resolveColor(set, el.stroke.color) : fill;
        const width = el.stroke?.width ?? 2;
        return `<div class="pk-el pk-shape" data-el-id="${id}" data-el-type="shape" ${styleAttr(base)}><div ${styleAttr(
          {
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            height: px(width),
            background: color ?? '#000',
          },
        )}></div></div>`;
      }
      return `<div class="pk-el pk-shape" data-el-id="${id}" data-el-type="shape" ${styleAttr({
        ...base,
        background: fill,
        border: stroke,
        'border-radius': el.shape === 'ellipse' ? '50%' : px(el.radius ?? 0),
      })}></div>`;
    }
    case 'html-embed': {
      // Badge sits inside the element box — the wrapper clips overflow, so
      // anything positioned outside it would be invisible.
      const badge =
        opts.mode === 'editor'
          ? `<div class="pk-embed-badge" ${styleAttr({
              position: 'absolute',
              top: '4px',
              right: '4px',
              font: '11px/1.6 monospace',
              color: '#8a6d1f',
              background: 'rgba(255,243,196,0.95)',
              border: '1px solid #e3c95c',
              'border-radius': '4px',
              padding: '0 6px',
              'pointer-events': 'none',
              'z-index': 5,
            })}>theme not applied</div>`
          : '';
      return `<div class="pk-el pk-embed" data-el-id="${id}" data-el-type="html-embed" ${styleAttr({
        ...base,
        overflow: 'hidden',
      })}>${badge}<div class="pk-embed-content" style="width:100%;height:100%">${el.html}</div></div>`;
    }
  }
}

export function slideBackground(slide: EditorSlide, set: DesignSet): string {
  return resolveColor(set, slide.background) ?? set.tokens.colors[set.background] ?? '#ffffff';
}

export function renderSlide(deck: EditorDeck, slide: EditorSlide, opts: RenderOptions): string {
  const set = getDesignSet(activeThemeId(deck.meta)) ?? listDesignSets()[0]!;
  const elements = slide.elements.map((el) => renderElement(el, set, opts)).join('\n');
  return `<div class="pk-slide" data-slide-id="${escapeHtml(slide.id)}" ${styleAttr({
    position: 'relative',
    width: px(CANVAS_WIDTH),
    height: px(CANVAS_HEIGHT),
    background: slideBackground(slide, set),
    overflow: 'hidden',
  })}>${elements}</div>`;
}

/** Minimal reset shared by editor canvas, export bundle, and PDF page. */
export const SLIDE_BASE_CSS = `
.pk-slide, .pk-slide * { margin: 0; box-sizing: border-box; }
.pk-slide { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
.pk-slide img { user-select: none; }
`;
