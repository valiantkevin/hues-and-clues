import { vi, test, expect, afterEach } from 'vitest';
import app from '../app.js';
import { lookupWord } from '../wordLibrary.js';

vi.mock('../wordLibrary.js', () => ({
  lookupWord: vi.fn().mockReturnValue(null),
}));

function mockClaude(jsonString) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: true,
    json: async () => ({ content: [{ type: 'text', text: jsonString }] }),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  lookupWord.mockReturnValue(null);
});

// ── /api/ai/clues ─────────────────────────────────────────────────────────────

test('POST /api/ai/clues returns clue words', async () => {
  mockClaude('{"clue1":"ocean","clue2":"ember"}');
  const res = await app.request('/api/ai/clues', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hue: 180, sat: 78, light: 50 }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ clue1: 'ocean', clue2: 'ember' });
});

test('POST /api/ai/clues returns fallback on unparseable AI response', async () => {
  mockClaude('not valid json at all');
  const res = await app.request('/api/ai/clues', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hue: 0, sat: 78, light: 50 }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ clue1: 'mystery', clue2: 'unknown' });
});

// ── /api/ai/validate ──────────────────────────────────────────────────────────

test('POST /api/ai/validate returns ok:true for high-confidence word', async () => {
  mockClaude('{"confidence":8,"reason":"universal fire association"}');
  const res = await app.request('/api/ai/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'ember' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

test('POST /api/ai/validate returns ok:false for abstract word', async () => {
  mockClaude('{"confidence":2,"reason":"no dominant color association"}');
  const res = await app.request('/api/ai/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'freedom' }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.ok).toBe(false);
  expect(data.reason).toContain('freedom');
});

test('POST /api/ai/validate returns ok:true fallback on unparseable AI response', async () => {
  mockClaude('bad json');
  const res = await app.request('/api/ai/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'ember' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

// ── /api/ai/judge ─────────────────────────────────────────────────────────────

test('POST /api/ai/judge converts col/row to cell id', async () => {
  // col E = index 4, row 5 (1-based) = index 4 (0-based), id = 4*10+4 = 44
  mockClaude('{"col":"E","row":5,"reasoning":"ocean is blue-green"}');
  const res = await app.request('/api/ai/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue: 'ocean', hue: 180, sat: 78, light: 50 }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.id).toBe(44);
  expect(data.reasoning).toBe('ocean is blue-green');
});

test('POST /api/ai/judge returns fallback on bad AI response', async () => {
  mockClaude('bad json');
  const res = await app.request('/api/ai/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue: 'ember', hue: 0, sat: 78, light: 50 }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(typeof data.id).toBe('number');
  expect(data.reasoning).toBe('Best guess!');
});

// ── /api/ai/guess ─────────────────────────────────────────────────────────────

test('POST /api/ai/guess converts col/row to cell id', async () => {
  // col A = 0, row 1 (1-based) = 0 (0-based), id = 0*10+0 = 0
  mockClaude('{"col":"A","row":1,"reasoning":"deep red"}');
  const res = await app.request('/api/ai/guess', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue1: 'ember', clue2: 'rust' }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.id).toBe(0);
  expect(data.reasoning).toBe('deep red');
});

test('POST /api/ai/guess returns fallback on bad AI response', async () => {
  mockClaude('bad json');
  const res = await app.request('/api/ai/guess', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue1: 'ember', clue2: 'rust' }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(typeof data.id).toBe('number');
  expect(data.reasoning).toBe('Best guess!');
});

// ── library cache hits ────────────────────────────────────────────────────────

test('POST /api/ai/validate returns cached rejection without calling AI', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  lookupWord.mockReturnValueOnce({ ok: false, reason: '"freedom" — too abstract to place on the grid' });
  const res = await app.request('/api/ai/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'freedom' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: false, reason: '"freedom" — too abstract to place on the grid' });
  expect(fetchSpy).not.toHaveBeenCalled();
});

test('POST /api/ai/validate returns cached ok:true without calling AI', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  lookupWord.mockReturnValueOnce({ ok: true, col: 'B', row: 3, reasoning: 'deep red-orange' });
  const res = await app.request('/api/ai/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'ember' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(fetchSpy).not.toHaveBeenCalled();
});

test('POST /api/ai/judge returns cached col/row as id without calling AI', async () => {
  // col B = index 1, row 3 (1-based) → r = 3-1 = 2 (0-based), id = 2*10+1 = 21
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  lookupWord.mockReturnValueOnce({ ok: true, col: 'B', row: 3, reasoning: 'deep red-orange' });
  const res = await app.request('/api/ai/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue: 'ember', hue: 15, sat: 80, light: 30 }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(data.id).toBe(21);
  expect(data.reasoning).toBe('deep red-orange');
  expect(fetchSpy).not.toHaveBeenCalled();
});

test('POST /api/ai/judge returns fallback for cached invalid word without calling AI', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  lookupWord.mockReturnValueOnce({ ok: false, reason: '"freedom" — too abstract' });
  const res = await app.request('/api/ai/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clue: 'freedom', hue: 0, sat: 50, light: 50 }),
  });
  expect(res.status).toBe(200);
  const data = await res.json();
  expect(typeof data.id).toBe('number');
  expect(data.reasoning).toBe('Best guess!');
  expect(fetchSpy).not.toHaveBeenCalled();
});
