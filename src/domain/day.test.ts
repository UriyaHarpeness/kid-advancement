import { expect, it } from 'vitest';
import { dayOf } from './day';

it('uses the clock of the child, also right after midnight', () => {
  expect(dayOf(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  expect(dayOf(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
});
