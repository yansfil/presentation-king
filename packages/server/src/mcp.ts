import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

/**
 * MCP server (R5/R13): the primary agent path. A thin client over the deck
 * server HTTP API so every write goes through the single write queue and
 * blast-radius enforcement, whether or not the editor UI is open.
 */

async function api(baseUrl: string, path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${baseUrl}${path}`, init);
  const body = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : `HTTP ${res.status}`);
  }
  return body;
}

function textResult(value: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
      },
    ],
  };
}

function errorResult(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

export function createMcpServer(deckServerUrl: string, deckDir: string): McpServer {
  const server = new McpServer({ name: 'presentation-king', version: '0.1.0' });

  server.tool(
    'get_deck',
    'Read the current deck.json scene graph (slides, elements with stable ids, coordinates, styles) plus validation issues. Use element/slide ids from here as targets for apply_ops.',
    {},
    async () => textResult(await api(deckServerUrl, '/api/deck')),
  );

  server.tool(
    'get_selection',
    'Read the user\'s pinned selection from the editor: pinned element ids / slide ids plus the note the user attached. When a pin exists, apply_ops may only touch pinned targets (blast radius).',
    {},
    async () => textResult(await api(deckServerUrl, '/api/selection')),
  );

  server.tool(
    'apply_ops',
    'Apply a batch of deck operations atomically. Each op must name explicit target ids. Creates an agent checkpoint (undoable by the user only via checkpoint restore). Rejected with no change if any op falls outside the user\'s pinned selection. Op types: add_slide {slide,index?}, remove_slide {slideId}, move_slide {slideId,index}, update_slide {slideId,patch}, add_element {slideId,element,index?}, remove_element {slideId,elementId}, update_element {slideId,elementId,patch}, reorder_element {slideId,elementId,index}, set_theme {theme}, update_meta {patch}. External image URLs in image elements are auto-localized into assets/.',
    {
      ops: z.array(z.record(z.unknown())).describe('Array of op objects (see tool description)'),
      label: z.string().optional().describe('Short human-readable summary of this change'),
    },
    async ({ ops, label }) => {
      try {
        const result = await api(deckServerUrl, '/api/agent/ops', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ops, label }),
        });
        return textResult(result);
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    'get_screenshot',
    'Render a slide to a PNG screenshot (same renderer as the editor and PDF export). Pass a slide id from get_deck; defaults to the first slide.',
    { slide: z.string().optional().describe('Slide id (defaults to first slide)') },
    async ({ slide }) => {
      const params = slide ? `?slide=${encodeURIComponent(slide)}` : '';
      const res = await fetch(`${deckServerUrl}/api/screenshot${params}`);
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return errorResult(body.error ?? `screenshot failed: HTTP ${res.status}`);
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      return {
        content: [
          { type: 'image' as const, data: buffer.toString('base64'), mimeType: 'image/png' },
        ],
      };
    },
  );

  server.tool(
    'get_guidelines',
    'Read merged guidelines: the user\'s global guide (~/.presentation-king/guide.md) + this deck\'s guide.md + the active design set\'s agent instructions (layout choice, tokens, do/don\'t). Read this before composing slides.',
    {},
    async () => {
      const body = (await api(deckServerUrl, '/api/guidelines')) as { merged: string };
      return textResult(body.merged);
    },
  );

  server.tool(
    'get_user_changes',
    'Read the digest of the user\'s manual edits since your last checkpoint or acknowledgement: element ids + change kinds (moved/resized/style/text/added/removed). Non-destructive read; call ack_user_changes to consume.',
    {},
    async () => textResult(await api(deckServerUrl, '/api/digest')),
  );

  server.tool(
    'ack_user_changes',
    'Consume (acknowledge) the user-change digest, closing the current edit session. Returns the consumed digest; a following get_user_changes returns empty.',
    {},
    async () => textResult(await api(deckServerUrl, '/api/digest/ack', { method: 'POST' })),
  );

  server.tool(
    'wait_for_prompt',
    'Block until the user submits a prompt from the web editor\'s prompt bar, then return the prompt text plus the pinned selection. Returns {status:"no_prompt"} after the timeout — call wait_for_prompt again to keep listening (timeout–re-call pattern for long waits).',
    {
      timeout_seconds: z
        .number()
        .min(1)
        .max(600)
        .optional()
        .describe('Seconds to wait before returning no_prompt (default 55)'),
    },
    async ({ timeout_seconds }) => {
      const timeoutMs = Math.round((timeout_seconds ?? 55) * 1000);
      const result = await api(deckServerUrl, `/api/prompt/wait?timeoutMs=${timeoutMs}`);
      return textResult(result);
    },
  );

  server.tool(
    'get_deck_info',
    'Deck folder path, deck server URL, and how to open the editor for this deck.',
    {},
    async () =>
      textResult({
        deckDir,
        deckServerUrl,
        editor: `${deckServerUrl}/ (or "npx presentation-king serve" in the deck folder)`,
      }),
  );

  return server;
}
