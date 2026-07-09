// Prepares a throwaway deck folder for the E2E run (tests mutate it).
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const target = path.join(here, '.deck-run');

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(path.join(here, 'fixtures/deck.json'), path.join(target, 'deck.json'));
console.log('[e2e] deck prepared at', target);
