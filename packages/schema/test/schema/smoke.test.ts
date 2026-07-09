import { expect, test } from 'vitest';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@presentation-king/schema';

test('canvas constants', () => {
  expect(CANVAS_WIDTH).toBe(1280);
  expect(CANVAS_HEIGHT).toBe(720);
});
