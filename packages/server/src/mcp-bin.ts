#!/usr/bin/env node
/**
 * MCP stdio entry (D1 topology): a thin client that reuses the running deck
 * server for the deck folder, or auto-starts one headless, then serves MCP
 * tools over stdio. Editor UI does not need to be open for apply_ops.
 *
 *   presentation-king-mcp [--deck <dir>]
 */
import path from 'node:path';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ensureDeckServer } from './server.js';
import { createMcpServer } from './mcp.js';

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

const deckDir = path.resolve(argValue('--deck') ?? process.env.PK_DECK_DIR ?? process.cwd());

async function main(): Promise<void> {
  const { url, started } = await ensureDeckServer(deckDir);
  // stdout is reserved for the MCP protocol — log to stderr only.
  console.error(
    `[presentation-king-mcp] deck: ${deckDir} — deck server ${started ? 'started headless at' : 'reused at'} ${url}`,
  );
  const server = createMcpServer(url, deckDir);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[presentation-king-mcp] fatal:', err);
  process.exit(1);
});
