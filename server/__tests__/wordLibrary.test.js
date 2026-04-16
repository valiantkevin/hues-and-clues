import { vi, test, expect } from 'vitest';

// vi.hoisted ensures the mock factory value is available before any import runs
const mockReadFileSync = vi.hoisted(() =>
  vi.fn().mockReturnValue(
    JSON.stringify({
      ember:   { ok: true,  col: 'B', row: 3, reasoning: 'deep red-orange, like glowing coals' },
      freedom: { ok: false, reason: '"freedom" — too abstract to place on the grid' },
    })
  )
);

vi.mock('fs', () => ({ readFileSync: mockReadFileSync }));

import { lookupWord } from '../wordLibrary.js';

test('returns entry for known word', () => {
  expect(lookupWord('ember')).toEqual({
    ok: true, col: 'B', row: 3, reasoning: 'deep red-orange, like glowing coals',
  });
});

test('is case-insensitive', () => {
  expect(lookupWord('EMBER')).toEqual({
    ok: true, col: 'B', row: 3, reasoning: 'deep red-orange, like glowing coals',
  });
});

test('returns null for unknown word', () => {
  expect(lookupWord('unknown')).toBeNull();
});
