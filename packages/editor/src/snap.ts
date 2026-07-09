import { CANVAS_HEIGHT, CANVAS_WIDTH, type EditorElement } from '@presentation-king/schema';

export interface SnapGuide {
  orientation: 'v' | 'h';
  pos: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

const THRESHOLD = 5;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function vEdges(box: Box): number[] {
  return [box.x, box.x + box.w / 2, box.x + box.w];
}

function hEdges(box: Box): number[] {
  return [box.y, box.y + box.h / 2, box.y + box.h];
}

/**
 * Snap a moving bounding box against slide edges/center and other elements'
 * edges/centers. Returns the adjusted delta and the guide lines to draw.
 */
export function snapMove(
  bounds: Box,
  dx: number,
  dy: number,
  others: EditorElement[],
): SnapResult {
  const moved: Box = { ...bounds, x: bounds.x + dx, y: bounds.y + dy };

  const vTargets = [0, CANVAS_WIDTH / 2, CANVAS_WIDTH];
  const hTargets = [0, CANVAS_HEIGHT / 2, CANVAS_HEIGHT];
  for (const el of others) {
    vTargets.push(...vEdges(el));
    hTargets.push(...hEdges(el));
  }

  let bestV: { adjust: number; pos: number } | null = null;
  for (const edge of vEdges(moved)) {
    for (const target of vTargets) {
      const diff = target - edge;
      if (Math.abs(diff) <= THRESHOLD && (!bestV || Math.abs(diff) < Math.abs(bestV.adjust))) {
        bestV = { adjust: diff, pos: target };
      }
    }
  }
  let bestH: { adjust: number; pos: number } | null = null;
  for (const edge of hEdges(moved)) {
    for (const target of hTargets) {
      const diff = target - edge;
      if (Math.abs(diff) <= THRESHOLD && (!bestH || Math.abs(diff) < Math.abs(bestH.adjust))) {
        bestH = { adjust: diff, pos: target };
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (bestV) guides.push({ orientation: 'v', pos: bestV.pos });
  if (bestH) guides.push({ orientation: 'h', pos: bestH.pos });

  return {
    dx: dx + (bestV?.adjust ?? 0),
    dy: dy + (bestH?.adjust ?? 0),
    guides,
  };
}

/**
 * Keep at least `margin` px of an element inside the fixed canvas so nothing
 * can be dragged/nudged/typed fully off-screen and become unrecoverable.
 */
export function clampToCanvas(
  x: number,
  y: number,
  w: number,
  h: number,
  margin = 24,
): { x: number; y: number } {
  const keep = Math.min(margin, w, h);
  return {
    x: Math.round(Math.min(Math.max(x, keep - w), CANVAS_WIDTH - keep)),
    y: Math.round(Math.min(Math.max(y, keep - h), CANVAS_HEIGHT - keep)),
  };
}

export function boundsOf(elements: { x: number; y: number; w: number; h: number }[]): Box {
  const x1 = Math.min(...elements.map((e) => e.x));
  const y1 = Math.min(...elements.map((e) => e.y));
  const x2 = Math.max(...elements.map((e) => e.x + e.w));
  const y2 = Math.max(...elements.map((e) => e.y + e.h));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}
