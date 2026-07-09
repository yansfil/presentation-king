import { promises as fs } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { validateDeck } from '@presentation-king/schema';
import { listDesignSets, validationContext } from '@presentation-king/design-sets';
import { buildSampleDeck } from './sample-deck.js';

export interface InitOptions {
  dir: string;
  set?: string;
  title?: string;
  /** Skip the interactive prompt (used by tests / non-TTY). */
  nonInteractive?: boolean;
}

const DEFAULT_GUIDE = `# Deck guide

Rules for this specific presentation — your agent reads this via get_guidelines.

- Audience:
- Tone:
- Must include:
- Must avoid:
`;

export async function chooseDesignSet(preselected?: string): Promise<string> {
  const sets = listDesignSets();
  if (preselected) {
    if (!sets.some((s) => s.id === preselected)) {
      throw new Error(
        `unknown design set "${preselected}" (available: ${sets.map((s) => s.id).join(', ')})`,
      );
    }
    return preselected;
  }
  if (!process.stdin.isTTY) return sets[0]!.id;

  console.log('\nChoose a design set:\n');
  sets.forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} — ${s.description}`);
  });
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`\nSet [1-${sets.length}] (default 1): `);
    const idx = Number(answer.trim() || '1') - 1;
    return (sets[idx] ?? sets[0]!).id;
  } finally {
    rl.close();
  }
}

export async function runInit(opts: InitOptions): Promise<{ deckDir: string; setId: string }> {
  const deckDir = path.resolve(opts.dir);
  const deckPath = path.join(deckDir, 'deck.json');
  try {
    await fs.access(deckPath);
    throw new Error(`deck.json already exists at ${deckPath}`);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }

  const setId = opts.nonInteractive
    ? (opts.set ?? listDesignSets()[0]!.id)
    : await chooseDesignSet(opts.set);
  const title = opts.title ?? path.basename(deckDir);
  const deck = buildSampleDeck(setId, title);

  // Never write an invalid sample deck.
  const check = validateDeck(deck, validationContext(setId));
  if (!check.ok) {
    throw new Error(
      `internal error: generated sample deck is invalid: ${check.issues
        .map((i) => `${i.path}: ${i.message}`)
        .join('; ')}`,
    );
  }

  await fs.mkdir(path.join(deckDir, 'assets'), { recursive: true });
  await fs.writeFile(deckPath, JSON.stringify(deck, null, 2) + '\n', 'utf8');
  await fs.writeFile(path.join(deckDir, 'guide.md'), DEFAULT_GUIDE, 'utf8');
  return { deckDir, setId };
}
