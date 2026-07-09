import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Op } from '@presentation-king/schema';
import { UserInputError } from './errors.js';

/**
 * Asset pipeline (R9/AC9): external image URLs referenced by ops are
 * downloaded into the deck's assets/ folder and rewritten to relative
 * paths. This runs inside the write queue for both human and agent ops.
 */

const EXT_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
};

function isExternalUrl(src: string): boolean {
  return /^https?:\/\//.test(src);
}

export async function localizeImageUrl(deckDir: string, url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new UserInputError(`could not load image from "${url}" — check the URL`);
  }
  if (!response.ok) {
    throw new UserInputError(`could not load image from "${url}" (HTTP ${response.status})`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const mime = (response.headers.get('content-type') ?? '').split(';')[0]!.trim();
  let ext = EXT_BY_MIME[mime] ?? path.extname(new URL(url).pathname);
  if (!ext) ext = '.png';
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 12);
  const base = path
    .basename(new URL(url).pathname, path.extname(new URL(url).pathname))
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40);
  const filename = `${base || 'image'}-${hash}${ext}`;
  const assetsDir = path.join(deckDir, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.writeFile(path.join(assetsDir, filename), buffer);
  return `assets/${filename}`;
}

/** Save raw bytes (e.g. drag-dropped file from the editor) into assets/. */
export async function saveAsset(deckDir: string, name: string, data: Buffer): Promise<string> {
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
  const ext = path.extname(name) || '.png';
  const base = path
    .basename(name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40);
  const filename = `${base || 'asset'}-${hash}${ext}`;
  const assetsDir = path.join(deckDir, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.writeFile(path.join(assetsDir, filename), data);
  return `assets/${filename}`;
}

/** Rewrites external image URLs in ops to localized relative paths. */
export async function localizeOpsAssets(deckDir: string, ops: Op[]): Promise<Op[]> {
  const out: Op[] = [];
  for (const op of ops) {
    if (op.type === 'add_element' && op.element.type === 'image' && isExternalUrl(op.element.src)) {
      const src = await localizeImageUrl(deckDir, op.element.src);
      out.push({ ...op, element: { ...op.element, src } });
    } else if (op.type === 'update_element' && typeof op.patch.src === 'string' && isExternalUrl(op.patch.src)) {
      const src = await localizeImageUrl(deckDir, op.patch.src);
      out.push({ ...op, patch: { ...op.patch, src } });
    } else {
      out.push(op);
    }
  }
  return out;
}
