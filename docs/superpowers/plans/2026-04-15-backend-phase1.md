# Backend Phase 1 — AI Proxy Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Hono server in `server/` that proxies all four Anthropic API calls, keeping the API key off the browser.

**Architecture:** A `server/` subfolder holds a Hono app (`app.js`) with four POST routes and a thin entry point (`index.js`). Vite proxies `/api/*` to `localhost:3001` in development. The four AI helper functions in `App.jsx` are simplified to `fetch('/api/ai/...')` calls — all prompt construction and response parsing moves to the server.

**Tech Stack:** Node.js 18+, Hono 4, `@hono/node-server`, dotenv, Vitest (server unit tests), concurrently (dev runner)

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `server/package.json` | Create | Server dependencies and scripts |
| `server/.env.example` | Create | Template for required env vars |
| `server/app.js` | Create | Hono app with 4 AI routes (exported for testing) |
| `server/index.js` | Create | Entry point: loads dotenv, starts server |
| `server/vitest.config.js` | Create | Vitest config scoped to server tests |
| `server/__tests__/app.test.js` | Create | Unit tests for all 4 routes (mock fetch) |
| `.gitignore` | Modify | Add `server/.env` |
| `vite.config.js` | Modify | Add `/api` proxy to localhost:3001 |
| `package.json` | Modify | Add `dev:server`, `dev:all`, `test:server` scripts |
| `src/App.jsx` | Modify | Replace `apiFetch` + simplify 4 AI functions |

---

## Task 1: Scaffold the server package

**Files:**
- Create: `server/package.json`
- Create: `server/.env.example`
- Modify: `.gitignore`

- [ ] **Step 1: Create `server/package.json`**

```json
{
  "name": "hues-and-clues-server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node index.js",
    "dev": "node --watch index.js"
  },
  "dependencies": {
    "@hono/node-server": "^1.13.7",
    "dotenv": "^16.4.5",
    "hono": "^4.7.7"
  }
}
```

- [ ] **Step 2: Create `server/.env.example`**

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

- [ ] **Step 3: Add `server/.env` to `.gitignore`**

Append to `.gitignore`:
```
server/.env
```

- [ ] **Step 4: Install server dependencies**

```bash
cd server && npm install
```

Expected output: `added N packages` — no errors.

- [ ] **Step 5: Create `server/.env` with your real key**

```
ANTHROPIC_API_KEY=sk-ant-...
```

(This file is gitignored. Never commit it.)

- [ ] **Step 6: Commit scaffold**

```bash
git add server/package.json server/package-lock.json server/.env.example .gitignore
git commit -m "feat: scaffold server package"
```

---

## Task 2: Write failing server tests

**Files:**
- Create: `server/__tests__/app.test.js`
- Create: `server/vitest.config.js`
- Create: `server/app.js` (stub)
- Modify: `package.json` (root — add test:server script)

- [ ] **Step 1: Create `server/vitest.config.js`**

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    root: './server',
    include: ['__tests__/**/*.test.js'],
  },
});
```

- [ ] **Step 2: Add `test:server` script to root `package.json`**

Open `package.json` and add to the `scripts` block:
```json
"test:server": "vitest run --config server/vitest.config.js"
```

- [ ] **Step 3: Create stub `server/app.js`**

```js
import { Hono } from 'hono';

const app = new Hono();

export default app;
```

- [ ] **Step 4: Create `server/__tests__/app.test.js`**

```js
import { vi, test, expect, afterEach } from 'vitest';
import app from '../app.js';

function mockClaude(jsonString) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    json: async () => ({ content: [{ type: 'text', text: jsonString }] }),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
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
```

- [ ] **Step 5: Run tests to confirm they fail**

```bash
npm run test:server
```

Expected: 8 tests FAIL — routes return 404 because `app.js` has no routes yet.

- [ ] **Step 6: Commit failing tests**

```bash
git add server/__tests__/app.test.js server/vitest.config.js server/app.js package.json
git commit -m "test: add failing server route tests"
```

---

## Task 3: Implement `server/app.js`

**Files:**
- Modify: `server/app.js`

- [ ] **Step 1: Replace stub with full implementation**

```js
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();
app.use('/api/*', cors());

const AI_URL     = 'https://api.anthropic.com/v1/messages';
const MODEL      = 'claude-sonnet-4-20250514';
const COLS       = 10;
const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

async function claude(prompt, maxTokens = 150) {
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await res.json();
  const text = data.content?.find(b => b.type === 'text')?.text || '{}';
  try { return JSON.parse(text.replace(/```json|```/g, '').trim()); } catch { return null; }
}

app.post('/api/ai/clues', async (c) => {
  const { hue, sat, light } = await c.req.json();
  const r = await claude(
    `You are the clue-giver in "Hues and Clues". Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Give 2 single evocative words. NOT color names. NOT light/dark. Good examples: ocean, rust, avocado, midnight, flamingo, ember, moss, coral, slate, peach.
Respond ONLY with JSON: {"clue1":"word","clue2":"word"}`,
    100,
  );
  return c.json(r || { clue1: 'mystery', clue2: 'unknown' });
});

app.post('/api/ai/validate', async (c) => {
  const { word } = await c.req.json();
  const r = await claude(
    `You are a judge in the board game "Hues and Clues", where players give one-word clues and an AI places that word on a color grid.

Rate your confidence (0-10) in placing the word "${word}" on a specific region of a color grid.

Scoring guide:
- 8-10: Strong, near-universal color association. Almost everyone agrees. Examples: ember, ocean, grass, rust, banana, blood, lava, midnight, widow, coal, honey, brick, moss, copper
- 5-7: Decent association but somewhat ambiguous or culturally specific. Examples: autumn, toxic, military, vintage
- 0-4: Abstract, personal, or no dominant color. Examples: freedom, beautiful, work, fast, love, a persons name, made-up words

Respond ONLY with JSON: {"confidence": 7, "reason": "one short phrase explaining the association or lack of it"}`,
    100,
  );
  if (!r) return c.json({ ok: true });
  const confidence = typeof r.confidence === 'number' ? r.confidence : 0;
  if (confidence < 5) {
    return c.json({
      ok: false,
      reason: r.reason ? `"${word}" — ${r.reason}` : `"${word}" is too abstract to place on the grid.`,
    });
  }
  return c.json({ ok: true });
});

app.post('/api/ai/judge', async (c) => {
  const { clue, hue, sat, light } = await c.req.json();
  const r = await claude(
    `You are judging a clue in "Hues and Clues".
Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Grid: cols A–J (A=red 0°, B=36°, C=72°, D=108°, E=144°, F=180°, G=216°, H=252°, I=288°, J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Player clue: "${clue}". Evaluate purely on real-world color associations. Ignore if it is a color name.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`,
  );
  if (!r) return c.json({ id: Math.floor(Math.random() * 100), reasoning: 'Best guess!' });
  const col = Math.max(0, COL_LABELS.indexOf((r.col || 'E').toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return c.json({ id: row * COLS + col, reasoning: r.reasoning || '' });
});

app.post('/api/ai/guess', async (c) => {
  const { clue1, clue2 } = await c.req.json();
  const r = await claude(
    `You are a player in "Hues and Clues".
Grid: cols A–J (A=red 0°…J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Clues: "${clue1}" and "${clue2}". Pick the single best cell.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`,
  );
  if (!r) return c.json({ id: Math.floor(Math.random() * 100), reasoning: 'Best guess!' });
  const col = Math.max(0, COL_LABELS.indexOf((r.col || 'E').toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return c.json({ id: row * COLS + col, reasoning: r.reasoning || '' });
});

export default app;
```

- [ ] **Step 2: Run tests**

```bash
npm run test:server
```

Expected: 8 tests pass.

- [ ] **Step 3: Commit**

```bash
git add server/app.js
git commit -m "feat: implement Hono AI proxy routes"
```

---

## Task 4: Create the server entry point

**Files:**
- Create: `server/index.js`

- [ ] **Step 1: Create `server/index.js`**

```js
import 'dotenv/config';
import { serve } from '@hono/node-server';
import app from './app.js';

serve({ fetch: app.fetch, port: 3001 }, () =>
  console.log('Server running on http://localhost:3001'),
);
```

- [ ] **Step 2: Start the server and confirm it responds**

```bash
cd server && node index.js
```

Expected: `Server running on http://localhost:3001`

In a second terminal:
```bash
curl -s -X POST http://localhost:3001/api/ai/clues \
  -H "Content-Type: application/json" \
  -d '{"hue":180,"sat":78,"light":50}'
```

Expected: `{"clue1":"...","clue2":"..."}` (real AI response if key is valid, or fallback if not set)

Stop the server with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add server/index.js
git commit -m "feat: add server entry point"
```

---

## Task 5: Wire up dev config

**Files:**
- Modify: `vite.config.js`
- Modify: `package.json` (root)

- [ ] **Step 1: Add Vite proxy to `vite.config.js`**

Replace the current content with:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:3001' },
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.{js,jsx}'],
  },
})
```

- [ ] **Step 2: Add `dev:server`, `dev:all` scripts and install `concurrently`**

Ask for confirmation before installing `concurrently` as a root devDependency (per working agreement).

Once confirmed:
```bash
npm install --save-dev concurrently
```

Then add to the `scripts` block in root `package.json`:
```json
"dev:server": "node --watch server/index.js",
"dev:all": "concurrently \"npm run dev\" \"npm run dev:server\""
```

- [ ] **Step 3: Run existing unit tests to confirm no regression**

```bash
npm run test:unit
```

Expected: 21 tests pass (unchanged).

- [ ] **Step 4: Commit**

```bash
git add vite.config.js package.json package-lock.json
git commit -m "feat: add Vite proxy and dev:all script"
```

---

## Task 6: Update `src/App.jsx`

**Files:**
- Modify: `src/App.jsx`

The four AI functions become thin wrappers. All prompt construction and response parsing moves to the server.

- [ ] **Step 1: Replace `apiFetch` (lines ~61–70)**

Find and replace the entire `apiFetch` function:

```js
async function apiFetch(endpoint, body) {
  const res = await fetch(`/api/ai/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}
```

- [ ] **Step 2: Replace `fetchAIClues` (lines ~72–78)**

```js
async function fetchAIClues(color) {
  const { hue, sat, light } = color;
  return apiFetch('clues', { hue, sat, light });
}
```

- [ ] **Step 3: Replace `validateClueWord` (lines ~33–56)**

The local checks (spaces, length, color words) stay on the client. Only the AI call changes:

```js
async function validateClueWord(word) {
  if (word.includes(' ')) return { ok: false, reason: 'One word only — no spaces allowed.' };
  if (word.length < 3)    return { ok: false, reason: 'Too short — use a real descriptive word.' };
  if (isColorWord(word))  return { ok: false, reason: "Color names aren't allowed! Try something more visual." };
  return apiFetch('validate', { word });
}
```

- [ ] **Step 4: Replace `fetchAISingleClue` (lines ~80–91)**

The server now handles col/row → id conversion:

```js
async function fetchAISingleClue(clue, color) {
  const { hue, sat, light } = color;
  return apiFetch('judge', { clue, hue, sat, light });
}
```

- [ ] **Step 5: Replace `fetchAIGuess` (lines ~93–102)**

```js
async function fetchAIGuess(clue1, clue2) {
  return apiFetch('guess', { clue1, clue2 });
}
```

- [ ] **Step 6: Run unit tests**

```bash
npm run test:unit
```

Expected: 21 tests pass (App.jsx changes don't affect utils tests).

- [ ] **Step 7: Commit**

```bash
git add src/App.jsx
git commit -m "feat: wire frontend to backend AI proxy"
```

---

## Task 7: Integration test

**Files:** None — verification only.

- [ ] **Step 1: Start both processes**

```bash
npm run dev:all
```

Expected output (two interleaved streams):
```
[0] VITE v8.x.x ready in Xms
[0] ➜ Local: http://localhost:5173/
[1] Server running on http://localhost:3001
```

- [ ] **Step 2: Verify AI mode works**

Open `http://localhost:5173` in a browser.

1. Click **AI gives clues** → Start Game
2. Confirm two clue words appear (requires a valid API key in `server/.env`)
3. Click a color cell → Confirm Guess
4. Verify score reveal screen shows

If the API key is not set, the game should still load and show fallback values (`mystery` / `unknown`).

- [ ] **Step 3: Run all tests**

```bash
npm run test:unit && npm run test:server && npm run test:components
```

Expected:
```
✓ src/__tests__/utils.test.js (21 tests)
✓ server/__tests__/app.test.js (8 tests)
✓ [chromium] (40 tests)
```

- [ ] **Step 4: Done**

All changes are committed across Tasks 1–6. The backend phase 1 AI proxy is complete.
