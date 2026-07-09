/**
 * H3 human-verification prep: builds examples/agent-generated-deck exactly
 * the way an agent would — batched apply_ops through the deck server's
 * agent lane (checkpoints, blast radius, single write queue).
 *
 * Usage: node scripts/make-verification-deck.mjs
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const deckDir = path.join(root, 'examples/agent-generated-deck');

const { startDeckServer } = await import(
  path.join(root, 'packages/server/dist/index.js')
);

await fs.rm(deckDir, { recursive: true, force: true });
await fs.mkdir(deckDir, { recursive: true });
await fs.writeFile(
  path.join(deckDir, 'deck.json'),
  JSON.stringify(
    {
      version: 1,
      meta: { title: 'presentation-king — v1 walkthrough', designSet: 'dark-tech' },
      canvas: { width: 1280, height: 720 },
      slides: [],
    },
    null,
    2,
  ),
);
await fs.writeFile(
  path.join(deckDir, 'guide.md'),
  '# Deck guide\n\n- Audience: developers who already use coding agents\n- Tone: confident, technical, no hype\n- Must include: the blast radius guarantee\n',
);

const server = await startDeckServer({ deckDir });
const api = async (p, body) => {
  const res = await fetch(`${server.url}${p}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json;
};

const text = (id, x, y, w, h, text, token, extra = {}) => ({
  type: 'add_element',
  slideId: id.split('/')[0],
  element: {
    id: id.split('/')[1],
    type: 'text',
    x,
    y,
    w,
    h,
    text,
    style: { token, ...extra },
  },
});
const panel = (id, x, y, w, h, extra = {}) => ({
  type: 'add_element',
  slideId: id.split('/')[0],
  element: {
    id: id.split('/')[1],
    type: 'shape',
    shape: 'rect',
    x,
    y,
    w,
    h,
    fill: 'token:surface',
    radius: 8,
    ...extra,
  },
});

// Batch 1: opening + agenda
await api('/api/agent/ops', {
  label: 'Draft opening slides',
  ops: [
    {
      type: 'add_slide',
      slide: { id: 'sl-title', name: 'Title', layout: 'title', notes: 'Open with the one-liner. Pause after "finish."', elements: [] },
    },
    text('sl-title/el-t-kicker', 120, 170, 1040, 36, 'PRESENTATION-KING · V1', 'label'),
    text('sl-title/el-t-title', 120, 230, 1040, 210, 'Agents draft.\nYou finish.', 'display'),
    text('sl-title/el-t-sub', 120, 470, 900, 80, 'A local slide editor for decks your coding agent writes over MCP.', 'body-large'),
    text('sl-title/el-t-byline', 120, 620, 700, 36, 'v1 walkthrough · dark tech set', 'caption'),
    {
      type: 'add_slide',
      slide: { id: 'sl-problem', name: 'Problem', layout: 'content', notes: 'The pain: prose-driven pixel pushing.', elements: [] },
    },
    text('sl-problem/el-p-h', 80, 60, 1120, 80, 'Editing slides through chat is miserable', 'heading-2'),
    panel('sl-problem/el-p-card', 80, 190, 1120, 300),
    text('sl-problem/el-p-quote', 130, 240, 1020, 200, '"Move that box left. No, the other box.\nA bit more. Now the title overlaps — undo. UNDO."', 'quote'),
    text('sl-problem/el-p-cap', 80, 540, 1120, 60, 'Every deck iteration burns tokens and patience on pixel nudges.', 'body'),
  ],
});

// Batch 2: how it works + guarantees
await api('/api/agent/ops', {
  label: 'Draft mechanism slides',
  ops: [
    {
      type: 'add_slide',
      slide: { id: 'sl-loop', name: 'The loop', layout: 'two-column', notes: 'Left: agent lane. Right: human lane.', elements: [] },
    },
    text('sl-loop/el-l-h', 80, 60, 1120, 80, 'Two lanes, one deck', 'heading-2'),
    panel('sl-loop/el-l-left', 80, 180, 540, 440),
    text('sl-loop/el-l-lh', 120, 220, 460, 44, 'Your agent', 'heading-3'),
    text('sl-loop/el-l-lb', 120, 290, 460, 290, 'Writes deck.json over MCP\n\napply_ops → atomic checkpoints\n\nReads your manual edits as a digest before touching anything', 'body'),
    panel('sl-loop/el-l-right', 660, 180, 540, 440),
    text('sl-loop/el-l-rh', 700, 220, 460, 44, 'You', 'heading-3'),
    text('sl-loop/el-l-rb', 700, 290, 460, 290, 'Drag, snap, restyle in the editor\n\nCmd+Z only undoes your edits\n\nPin a selection — the agent cannot write outside it', 'body'),
    {
      type: 'add_slide',
      slide: { id: 'sl-blast', name: 'Blast radius', layout: 'section', notes: 'The core guarantee — this is why MCP is the primary path.', elements: [] },
    },
    text('sl-blast/el-b-kicker', 120, 250, 1040, 36, 'THE GUARANTEE', 'label'),
    text('sl-blast/el-b-h', 120, 310, 1040, 140, 'Pinned means untouchable', 'heading-1'),
    text('sl-blast/el-b-b', 120, 470, 1000, 80, 'apply_ops outside your pinned selection is rejected at write time — the deck does not change.', 'body-large'),
  ],
});

// Batch 3: data slide (html-embed) + closing
await api('/api/agent/ops', {
  label: 'Draft data + closing slides',
  ops: [
    {
      type: 'add_slide',
      slide: { id: 'sl-data', name: 'Surface', layout: 'full-bleed-data', notes: 'Feature surface at a glance. Table is html-embed — cell edits go through the agent.', elements: [] },
    },
    text('sl-data/el-d-h', 80, 40, 1120, 60, 'v1 surface', 'heading-3'),
    {
      type: 'add_element',
      slideId: 'sl-data',
      element: {
        id: 'el-d-table',
        type: 'html-embed',
        x: 80,
        y: 130,
        w: 1120,
        h: 520,
        html: '<table style="width:100%;border-collapse:collapse;font-family:SF Mono,Menlo,monospace;font-size:20px;color:#e6edf3"><thead><tr style="color:#22d3ee;text-align:left"><th style="padding:14px;border-bottom:1px solid #2d333c">Surface</th><th style="padding:14px;border-bottom:1px solid #2d333c">You get</th></tr></thead><tbody><tr><td style="padding:14px;border-bottom:1px solid #21262e">Editor</td><td style="padding:14px;border-bottom:1px solid #21262e">12 editing features, snap guides, two undo lanes</td></tr><tr><td style="padding:14px;border-bottom:1px solid #21262e">MCP</td><td style="padding:14px;border-bottom:1px solid #21262e">9 tools incl. wait_for_prompt and change digest</td></tr><tr><td style="padding:14px;border-bottom:1px solid #21262e">Design</td><td style="padding:14px;border-bottom:1px solid #21262e">3 sets × 4 layers, theme switch preserves layout</td></tr><tr><td style="padding:14px">Export</td><td style="padding:14px">Offline static bundle + pixel-identical PDF</td></tr></tbody></table>',
      },
    },
    {
      type: 'add_slide',
      slide: { id: 'sl-close', name: 'Close', layout: 'quote', notes: 'Call to action: npx presentation-king init', elements: [] },
    },
    text('sl-close/el-c-q', 160, 240, 960, 160, '"Stop describing pixel nudges in prose."', 'quote', { align: 'center' }),
    text('sl-close/el-c-cta', 160, 460, 960, 50, 'npx presentation-king init my-talk', 'code', { align: 'center' }),
  ],
});

const deck = await (await fetch(`${server.url}/api/deck`)).json();
console.log(`deck: ${deckDir}`);
console.log(`slides: ${deck.deck.slides.length}, checkpoints: 3 (agent lane)`);
await server.close();
