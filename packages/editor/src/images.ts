import { newElementId, type DeckElement } from '@presentation-king/schema';
import { api } from './api';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Read a File as base64 without blowing the stack on large files. */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요'));
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.slice(url.indexOf(',') + 1));
    };
    reader.readAsDataURL(file);
  });
}

function imageDims(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 500, h: img.naturalHeight || 350 });
    img.onerror = () => resolve({ w: 500, h: 350 });
    // Deck-relative srcs ("assets/…") are served under /assets-deck/, same
    // as the renderer's assetBase — the bare path would hit the SPA fallback.
    img.src = /^(https?:|data:|\/)/.test(src) ? src : `/assets-deck/${src}`;
  });
}

/** Fit an image's natural size into a sensible on-canvas box. */
function fitBox(natural: { w: number; h: number }, cx = 640, cy = 360): { x: number; y: number; w: number; h: number } {
  const scale = Math.min(1, 640 / natural.w, 480 / natural.h);
  const w = Math.max(48, Math.round(natural.w * scale));
  const h = Math.max(48, Math.round(natural.h * scale));
  return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
}

/**
 * Upload an image file to the deck's assets and build an image element
 * sized to the image's aspect ratio, centered at (cx, cy) canvas px.
 */
export async function imageElementFromFile(
  file: File,
  cx?: number,
  cy?: number,
): Promise<DeckElement> {
  if (!file.type.startsWith('image/')) throw new Error('이미지 파일이 아니에요');
  if (file.size > MAX_FILE_BYTES) throw new Error('이미지가 20MB를 넘어요');
  const base64 = await fileToBase64(file);
  const { src } = await api.uploadAssetFile(file.name || 'pasted.png', base64);
  const natural = await imageDims(src);
  const box = fitBox(natural, cx, cy);
  return { id: newElementId(), type: 'image', ...box, src, fit: 'cover' };
}

/** Localize a remote image URL into the deck and build an image element. */
export async function imageElementFromUrl(
  url: string,
  cx?: number,
  cy?: number,
): Promise<DeckElement> {
  const { src } = await api.uploadAssetUrl(url.trim());
  const natural = await imageDims(src);
  const box = fitBox(natural, cx, cy);
  return { id: newElementId(), type: 'image', ...box, src, fit: 'cover' };
}
