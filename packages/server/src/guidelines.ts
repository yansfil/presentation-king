import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { activeThemeId, getDesignSet } from '@presentation-king/design-sets';
import type { Deck } from '@presentation-king/schema';

/**
 * Two-layer user guide (R7, decision D5):
 *   global: ~/.presentation-king/guide.md
 *   deck:   <deck>/guide.md
 * get_guidelines merges: global + deck + active design set agent guidelines.
 */

export function globalGuidePath(): string {
  // PK_HOME_DIR lets tests and sandboxes relocate the global guide.
  const home = process.env.PK_HOME_DIR ?? os.homedir();
  return path.join(home, '.presentation-king', 'guide.md');
}

export function deckGuidePath(deckDir: string): string {
  return path.join(deckDir, 'guide.md');
}

async function readIfExists(file: string): Promise<string> {
  try {
    return await fs.readFile(file, 'utf8');
  } catch {
    return '';
  }
}

export async function readGuide(deckDir: string, scope: 'global' | 'deck'): Promise<string> {
  return readIfExists(scope === 'global' ? globalGuidePath() : deckGuidePath(deckDir));
}

export async function writeGuide(
  deckDir: string,
  scope: 'global' | 'deck',
  content: string,
): Promise<void> {
  const file = scope === 'global' ? globalGuidePath() : deckGuidePath(deckDir);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content, 'utf8');
}

export async function mergedGuidelines(deckDir: string, deck: Deck): Promise<string> {
  const [globalGuide, deckGuide] = await Promise.all([
    readGuide(deckDir, 'global'),
    readGuide(deckDir, 'deck'),
  ]);
  const set = getDesignSet(activeThemeId(deck.meta));
  const sections: string[] = [];
  sections.push('# Guidelines');
  sections.push('## Global user guide' + (globalGuide.trim() ? `\n\n${globalGuide.trim()}` : '\n\n(none)'));
  sections.push('## Deck guide' + (deckGuide.trim() ? `\n\n${deckGuide.trim()}` : '\n\n(none)'));
  if (set) {
    sections.push(`## Design set: ${set.name} (${set.id})\n\n${set.agentGuidelines.trim()}`);
  }
  return sections.join('\n\n');
}
