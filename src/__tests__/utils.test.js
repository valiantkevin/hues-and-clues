import { describe, it, expect } from 'vitest';
import { buildGrid, hsl, calcPoints, isColorWord, COLS, ROWS } from '../utils';

describe('buildGrid', () => {
  const grid = buildGrid();

  it('returns 100 cells', () => {
    expect(grid).toHaveLength(100);
  });

  it('each cell has id, hue, sat, light', () => {
    grid.forEach(cell => {
      expect(cell).toHaveProperty('id');
      expect(cell).toHaveProperty('hue');
      expect(cell).toHaveProperty('sat');
      expect(cell).toHaveProperty('light');
    });
  });

  it('ids are unique and span 0-99', () => {
    const ids = grid.map(c => c.id);
    expect(new Set(ids).size).toBe(100);
    expect(Math.min(...ids)).toBe(0);
    expect(Math.max(...ids)).toBe(99);
  });

  it('hue is 0 for first cell and 324 for last in first row', () => {
    expect(grid[0].hue).toBe(0);
    expect(grid[9].hue).toBe(324);
  });

  it('lightness is 20 for row 0 and 85 for row 9', () => {
    expect(grid[0].light).toBe(20);
    expect(grid[90].light).toBe(85);
  });

  it('sat is 78 for all cells', () => {
    grid.forEach(cell => expect(cell.sat).toBe(78));
  });
});

describe('hsl', () => {
  it('returns correct CSS hsl string', () => {
    expect(hsl({ hue: 120, sat: 78, light: 50 })).toBe('hsl(120,78%,50%)');
  });

  it('handles zero values', () => {
    expect(hsl({ hue: 0, sat: 0, light: 0 })).toBe('hsl(0,0%,0%)');
  });
});

describe('calcPoints', () => {
  it('exact match returns 3', () => {
    expect(calcPoints(0, 0)).toBe(3);
    expect(calcPoints(55, 55)).toBe(3);
    expect(calcPoints(99, 99)).toBe(3);
  });

  it('distance 1 returns 2', () => {
    expect(calcPoints(0, 1)).toBe(2);   // same row, 1 col apart
    expect(calcPoints(0, 10)).toBe(2);  // same col, 1 row apart
  });

  it('distance 2 returns 2', () => {
    expect(calcPoints(0, 2)).toBe(2);   // same row, 2 cols
    expect(calcPoints(0, 11)).toBe(2);  // diagonal: 1 row + 1 col
  });

  it('distance 3 returns 1', () => {
    expect(calcPoints(0, 3)).toBe(1);   // same row, 3 cols
    expect(calcPoints(0, 21)).toBe(1);  // 2 rows + 1 col
  });

  it('distance 4 returns 1', () => {
    expect(calcPoints(0, 4)).toBe(1);   // same row, 4 cols
    expect(calcPoints(0, 22)).toBe(1);  // 2 rows + 2 cols
  });

  it('distance 5 returns 0', () => {
    expect(calcPoints(0, 5)).toBe(0);   // same row, 5 cols
    expect(calcPoints(0, 23)).toBe(0);  // 2 rows + 3 cols
  });

  it('distance 10 returns 0', () => {
    expect(calcPoints(0, 55)).toBe(0);  // 5 rows + 5 cols = 10
  });

  it('large distance returns 0', () => {
    expect(calcPoints(0, 99)).toBe(0);  // opposite corners, dist=18
  });
});

describe('isColorWord', () => {
  it('returns true for direct color names', () => {
    expect(isColorWord('red')).toBe(true);
    expect(isColorWord('azure')).toBe(true);
    expect(isColorWord('chartreuse')).toBe(true);
  });

  it('returns true for modifier words', () => {
    expect(isColorWord('neon')).toBe(true);
    expect(isColorWord('dark')).toBe(true);
    expect(isColorWord('pastel')).toBe(true);
  });

  it('returns false for non-color words', () => {
    expect(isColorWord('ocean')).toBe(false);
    expect(isColorWord('ember')).toBe(false);
    expect(isColorWord('sky')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(isColorWord('RED')).toBe(true);
    expect(isColorWord('Azure')).toBe(true);
  });

  it('trims whitespace', () => {
    expect(isColorWord('  red  ')).toBe(true);
  });
});
