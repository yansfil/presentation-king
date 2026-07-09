#!/usr/bin/env node
/**
 * presentation-king session-start hook (R12/AC12).
 *
 * Prints a summary of the user's unconsumed manual deck edits so a coding
 * agent starts its session knowing what the human changed since the last
 * agent checkpoint. Silent (exit 0, no output) when there is nothing to say.
 *
 * Standalone: reads <deck>/.pk/digest.json — no server or deps required.
 *
 * Claude Code snippet (.claude/settings.json in your project):
 * {
 *   "hooks": {
 *     "SessionStart": [{
 *       "hooks": [{
 *         "type": "command",
 *         "command": "node node_modules/presentation-king/hooks/inject-digest.mjs <deck-dir>"
 *       }]
 *     }]
 *   }
 * }
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const deckDir = path.resolve(process.argv[2] ?? '.');

let digest;
try {
  digest = JSON.parse(readFileSync(path.join(deckDir, '.pk', 'digest.json'), 'utf8'));
} catch {
  process.exit(0); // no deck / no digest — stay silent
}

if (!digest || digest.isEmpty || !Array.isArray(digest.lines) || digest.lines.length === 0) {
  process.exit(0);
}

const lines = digest.lines.map((line) => `- ${line}`).join('\n');
console.log(
  `[presentation-king] The user manually edited the deck "${digest.deckTitle}" (${deckDir}) since your last checkpoint. Unconsumed changes:\n${lines}\n` +
    `Review them before making deck changes; consume the digest with the ack_user_changes MCP tool once accounted for.`,
);
