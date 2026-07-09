#!/usr/bin/env node
/**
 * presentation-king CLI (R8):
 *   presentation-king init [dir] [--set <id>] [--title <t>]
 *   presentation-king serve [dir] [--port <n>] [--no-open]
 *   presentation-king export [dir] [--format bundle|pdf|all] [--out <path>]
 *   presentation-king mcp [dir]   (stdio MCP server for agents)
 */
import path from 'node:path';
import { runInit } from './init.js';
import { runServe } from './serve.js';
import { exportBundle, exportPdf } from './export.js';

const HELP = `presentation-king — agents draft, you finish.

Usage:
  presentation-king init [dir]     Create a new deck (choose a design set)
  presentation-king serve [dir]    Open the local editor for a deck
  presentation-king export [dir]   Export a static bundle and/or PDF
  presentation-king mcp [dir]      Run the MCP stdio server for agents

Options:
  init:    --set <id>        design set (minimal-light | dark-tech | bold-business)
           --title <title>   deck title
  serve:   --port <n>        fixed port (default: auto)
           --no-open         don't open the browser
  export:  --format <f>      bundle | pdf | all (default: all)
           --out <path>      output dir (bundle) / file (pdf)
`;

function flag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  args.splice(idx, 2);
  return value;
}

function boolFlag(args: string[], name: string): boolean {
  const idx = args.indexOf(name);
  if (idx === -1) return false;
  args.splice(idx, 1);
  return true;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args.shift();

  switch (command) {
    case 'init': {
      const set = flag(args, '--set');
      const title = flag(args, '--title');
      const dir = args[0] ?? '.';
      const result = await runInit({ dir, set, title });
      console.log(`\nDeck created at ${result.deckDir} (design set: ${result.setId})`);
      console.log(`Next: presentation-king serve ${args[0] ?? '.'}`);
      return;
    }
    case 'serve': {
      const port = flag(args, '--port');
      const noOpen = boolFlag(args, '--no-open');
      await runServe({ dir: args[0] ?? '.', port: port ? Number(port) : undefined, open: !noOpen });
      return;
    }
    case 'export': {
      const format = flag(args, '--format') ?? 'all';
      const out = flag(args, '--out');
      const dir = path.resolve(args[0] ?? '.');
      if (format === 'bundle' || format === 'all') {
        const outDir = out && format === 'bundle' ? out : path.join(dir, 'export');
        const { indexPath } = await exportBundle(dir, outDir);
        console.log(`bundle: ${indexPath}`);
      }
      if (format === 'pdf' || format === 'all') {
        const outFile =
          out && format === 'pdf' ? out : path.join(dir, 'export', `${path.basename(dir)}.pdf`);
        const { pdfPath, slideCount } = await exportPdf(dir, outFile);
        console.log(`pdf: ${pdfPath} (${slideCount} slides)`);
      }
      return;
    }
    case 'mcp': {
      if (args[0]) process.env.PK_DECK_DIR = path.resolve(args[0]);
      await import('@presentation-king/server/mcp-bin');
      return;
    }
    default:
      console.log(HELP);
      if (command && command !== 'help' && command !== '--help') process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
