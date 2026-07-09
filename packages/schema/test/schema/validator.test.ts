import { describe, expect, test } from 'vitest';
import { parseDeckLenient, validateDeck, isBrokenElement } from '@presentation-king/schema';
import { KNOWN_COLOR_TOKENS, KNOWN_STYLE_TOKENS, validDeck } from '../fixtures.js';

const tokenOpts = { colorTokens: KNOWN_COLOR_TOKENS, styleTokens: KNOWN_STYLE_TOKENS };

describe('validateDeck — valid fixtures', () => {
  test('accepts a fully valid deck', () => {
    const result = validateDeck(validDeck(), tokenOpts);
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.deck?.slides).toHaveLength(2);
  });

  test('accepts raw hex escape hatch colors', () => {
    const deck = validDeck();
    (deck.slides[0]!.elements[0]! as { style: { color: string } }).style.color = '#ff8800';
    expect(validateDeck(deck, tokenOpts).ok).toBe(true);
  });
});

describe('validateDeck — violations get location-specific errors (AC1)', () => {
  test('wrong element type', () => {
    const deck = validDeck() as unknown as { slides: { elements: { type: string }[] }[] };
    deck.slides[0]!.elements[0]!.type = 'video';
    const result = validateDeck(deck);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path.includes('slides[0].elements[0]'))).toBe(true);
  });

  test('bad coordinates', () => {
    const deck = validDeck();
    (deck.slides[0]!.elements[0]! as { x: unknown }).x = 'left';
    const result = validateDeck(deck);
    expect(result.ok).toBe(false);
    const issue = result.issues.find((i) => i.path === 'slides[0].elements[0].x');
    expect(issue).toBeDefined();
    expect(issue?.slideId).toBe('sl-one');
    expect(issue?.elementId).toBe('el-title');
  });

  test('non-positive size rejected', () => {
    const deck = validDeck();
    deck.slides[0]!.elements[0]!.w = 0;
    expect(validateDeck(deck).ok).toBe(false);
  });

  test('missing element id', () => {
    const deck = validDeck() as unknown as { slides: { elements: Record<string, unknown>[] }[] };
    delete deck.slides[0]!.elements[0]!.id;
    const result = validateDeck(deck);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'slides[0].elements[0].id')).toBe(true);
  });

  test('duplicate ids across the deck', () => {
    const deck = validDeck();
    deck.slides[1]!.elements[0]!.id = 'el-title';
    const result = validateDeck(deck);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.message.includes('duplicate id "el-title"'))).toBe(true);
  });

  test('unknown color token', () => {
    const deck = validDeck();
    (deck.slides[0]!.elements[0]! as { style: { color: string } }).style.color = 'token:nope';
    const result = validateDeck(deck, tokenOpts);
    expect(result.ok).toBe(false);
    const issue = result.issues.find((i) => i.path === 'slides[0].elements[0].style.color');
    expect(issue?.message).toContain('unknown color token "nope"');
    expect(issue?.elementId).toBe('el-title');
  });

  test('unknown style token', () => {
    const deck = validDeck();
    (deck.slides[0]!.elements[0]! as { style: { token: string } }).style.token = 'mega-heading';
    const result = validateDeck(deck, tokenOpts);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.message.includes('unknown style token'))).toBe(true);
  });

  test('wrong canvas size', () => {
    const deck = validDeck();
    (deck.canvas as { width: number }).width = 1920;
    const result = validateDeck(deck);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === 'canvas.width')).toBe(true);
  });
});

describe('parseDeckLenient — broken element policy (R1)', () => {
  test('quarantines invalid elements without dropping valid ones', () => {
    const deck = validDeck() as unknown as {
      slides: { elements: Record<string, unknown>[] }[];
    };
    deck.slides[0]!.elements[0]!.x = 'oops';
    const result = parseDeckLenient(deck);
    expect(result.hasBrokenContent).toBe(true);
    const slide = result.deck.slides[0]!;
    expect(slide.elements).toHaveLength(2);
    expect(isBrokenElement(slide.elements[0]!)).toBe(true);
    expect(isBrokenElement(slide.elements[1]!)).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
  });

  test('valid deck passes through untouched', () => {
    const result = parseDeckLenient(validDeck());
    expect(result.hasBrokenContent).toBe(false);
    expect(result.deck.slides).toHaveLength(2);
    expect(result.deck.slides[0]!.elements.every((e) => !isBrokenElement(e))).toBe(true);
  });

  test('never throws on garbage input', () => {
    const result = parseDeckLenient({ slides: 'not-an-array' });
    expect(result.hasBrokenContent).toBe(true);
    expect(result.deck.slides).toEqual([]);
  });
});
