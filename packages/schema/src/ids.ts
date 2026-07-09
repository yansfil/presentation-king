const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

function randomSuffix(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

/** Stable element id, e.g. "el-x7k2p9qa". */
export function newElementId(): string {
  return `el-${randomSuffix(8)}`;
}

/** Stable slide id, e.g. "sl-x7k2p9qa". */
export function newSlideId(): string {
  return `sl-${randomSuffix(8)}`;
}

export function newCheckpointId(): string {
  return `cp-${randomSuffix(8)}`;
}
