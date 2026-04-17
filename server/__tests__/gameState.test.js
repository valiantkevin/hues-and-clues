import { describe, it, expect } from 'vitest';
import { GRID, calcPoints, pickRandomCell, MAX_ROUNDS } from '../gameState.js';

describe('GRID', () => {
  it('has 100 cells', () => {
    expect(GRID).toHaveLength(100);
  });

  it('each cell has id, hue, sat, light', () => {
    GRID.forEach(cell => {
      expect(cell).toHaveProperty('id');
      expect(cell).toHaveProperty('hue');
      expect(cell).toHaveProperty('sat');
      expect(cell).toHaveProperty('light');
    });
  });

  it('ids span 0–99 uniquely', () => {
    const ids = GRID.map(c => c.id);
    expect(new Set(ids).size).toBe(100);
    expect(Math.min(...ids)).toBe(0);
    expect(Math.max(...ids)).toBe(99);
  });
});

describe('calcPoints', () => {
  it('exact match returns 3', () => expect(calcPoints(0, 0)).toBe(3));
  it('distance 1 returns 2', () => expect(calcPoints(0, 1)).toBe(2));
  it('distance 4 returns 1', () => expect(calcPoints(0, 4)).toBe(1));
  it('distance 5 returns 0', () => expect(calcPoints(0, 5)).toBe(0));
});

describe('pickRandomCell', () => {
  it('returns a cell from GRID', () => {
    const cell = pickRandomCell();
    expect(GRID).toContainEqual(cell);
  });

  it('returns different cells across calls (statistical)', () => {
    const ids = new Set(Array.from({ length: 20 }, () => pickRandomCell().id));
    expect(ids.size).toBeGreaterThan(1);
  });
});

describe('MAX_ROUNDS', () => {
  it('is 5', () => expect(MAX_ROUNDS).toBe(5));
});
