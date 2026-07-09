#!/usr/bin/env node
/**
 * Headless deck server entry:
 *   deck-server-bin --deck <dir> [--port <port>] [--editor-dist <dir>]
 */
import { startDeckServer } from './server.js';

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

const deckDir = argValue('--deck') ?? process.env.PK_DECK_DIR ?? process.cwd();
const port = argValue('--port');
const editorDist = argValue('--editor-dist');

startDeckServer({
  deckDir,
  port: port ? Number(port) : undefined,
  editorDist,
})
  .then((server) => {
    console.log(`[presentation-king] deck server on ${server.url} (deck: ${deckDir})`);
    const shutdown = () => {
      server.close().finally(() => process.exit(0));
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  })
  .catch((err) => {
    console.error('[presentation-king] failed to start deck server:', err);
    process.exit(1);
  });
