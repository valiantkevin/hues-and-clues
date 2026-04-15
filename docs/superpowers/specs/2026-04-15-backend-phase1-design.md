# Backend Phase 1 — AI Proxy Server Design

**Date:** 2026-04-15
**Scope:** Hono server proxying all Anthropic API calls; monorepo structure
**Status:** Approved

---

## Goal

Move all Anthropic API calls from the browser to a server-side proxy. The API key is never exposed to the client. The frontend is unchanged except for swapping `apiFetch` to call `/api/ai/*` instead of Anthropic directly.

---

## Architecture

A `server/` folder is added to the existing repo. It has its own `package.json` and `node_modules`. No workspace configuration is needed at this stage. The Hono app listens on port 3001. Vite proxies `/api/*` to `http://localhost:3001` during development so the frontend never hard-codes a server URL.

```
hues-and-clues/
├── src/                     ← frontend (unchanged)
├── server/
│   ├── index.js             ← Hono app + all four AI routes
│   ├── package.json         ← { "type": "module", hono, @hono/node-server, dotenv }
│   └── .env                 ← ANTHROPIC_API_KEY=sk-ant-... (gitignored)
├── vite.config.js           ← updated: proxy /api → localhost:3001
└── package.json             ← add dev:server and dev:all scripts
```

---

## API Contract

All endpoints: `POST`, `Content-Type: application/json`, JSON response.

| Endpoint | Request body | Response |
|---|---|---|
| `POST /api/ai/clues` | `{ hue, sat, light }` | `{ clue1, clue2 }` |
| `POST /api/ai/validate` | `{ word }` | `{ ok, reason? }` |
| `POST /api/ai/judge` | `{ clue, hue, sat, light }` | `{ id, reasoning }` |
| `POST /api/ai/guess` | `{ clue1, clue2 }` | `{ id, reasoning }` |

These mirror the four existing functions in `src/App.jsx`:
- `fetchAIClues` → `/api/ai/clues`
- `validateClueWord` → `/api/ai/validate` (local checks remain on client)
- `fetchAISingleClue` → `/api/ai/judge`
- `fetchAIGuess` → `/api/ai/guess`

### Error handling

If the Anthropic call fails or returns unparseable JSON, the server returns the same fallback values the frontend currently uses inline (e.g. `{ clue1: "mystery", clue2: "unknown" }`). The server never returns a 500 for AI failures — only for malformed requests (400).

---

## Server Implementation

`server/index.js` — single file for Phase 1:

```js
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { cors } from 'hono/cors';
import 'dotenv/config';

const app = new Hono();
app.use('/api/*', cors());

const AI_URL    = 'https://api.anthropic.com/v1/messages';
const MODEL     = 'claude-sonnet-4-20250514';
const COLS      = 10;
const COL_LABELS = ['A','B','C','D','E','F','G','H','I','J'];

async function claude(prompt, maxTokens = 150) {
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }),
  });
  const data = await res.json();
  const text = data.content?.find(b => b.type === 'text')?.text || '{}';
  try { return JSON.parse(text.replace(/```json|```/g, '').trim()); } catch { return null; }
}

app.post('/api/ai/clues', async (c) => {
  const { hue, sat, light } = await c.req.json();
  const r = await claude(`You are the clue-giver in "Hues and Clues". Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Give 2 single evocative words. NOT color names. NOT light/dark. Good examples: ocean, rust, avocado, midnight, flamingo, ember, moss, coral, slate, peach.
Respond ONLY with JSON: {"clue1":"word","clue2":"word"}`, 100);
  return c.json(r || { clue1: 'mystery', clue2: 'unknown' });
});

app.post('/api/ai/validate', async (c) => {
  const { word } = await c.req.json();
  const r = await claude(`You are a judge in the board game "Hues and Clues", where players give one-word clues and an AI places that word on a color grid.

Rate your confidence (0-10) in placing the word "${word}" on a specific region of a color grid.

Scoring guide:
- 8-10: Strong, near-universal color association. Almost everyone agrees. Examples: ember, ocean, grass, rust, banana, blood, lava, midnight, widow, coal, honey, brick, moss, copper
- 5-7: Decent association but somewhat ambiguous or culturally specific. Examples: autumn, toxic, military, vintage
- 0-4: Abstract, personal, or no dominant color. Examples: freedom, beautiful, work, fast, love, a persons name, made-up words

Respond ONLY with JSON: {"confidence": 7, "reason": "one short phrase explaining the association or lack of it"}`, 100);
  if (!r) return c.json({ ok: true });
  const confidence = typeof r.confidence === 'number' ? r.confidence : 0;
  if (confidence < 5) return c.json({ ok: false, reason: r.reason ? `"${word}" — ${r.reason}` : `"${word}" is too abstract to place on the grid.` });
  return c.json({ ok: true });
});

app.post('/api/ai/judge', async (c) => {
  const { clue, hue, sat, light } = await c.req.json();
  const r = await claude(`You are judging a clue in "Hues and Clues".
Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Grid: cols A–J (A=red 0°, B=36°, C=72°, D=108°, E=144°, F=180°, G=216°, H=252°, I=288°, J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Player clue: "${clue}". Evaluate purely on real-world color associations. Ignore if it is a color name.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`);
  if (!r) return c.json({ id: Math.floor(Math.random() * 100), reasoning: 'Best guess!' });
  const col = Math.max(0, COL_LABELS.indexOf((r.col || 'E').toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return c.json({ id: row * COLS + col, reasoning: r.reasoning || '' });
});

app.post('/api/ai/guess', async (c) => {
  const { clue1, clue2 } = await c.req.json();
  const r = await claude(`You are a player in "Hues and Clues".
Grid: cols A–J (A=red 0°…J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Clues: "${clue1}" and "${clue2}". Pick the single best cell.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`);
  if (!r) return c.json({ id: Math.floor(Math.random() * 100), reasoning: 'Best guess!' });
  const col = Math.max(0, COL_LABELS.indexOf((r.col || 'E').toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return c.json({ id: row * COLS + col, reasoning: r.reasoning || '' });
});

serve({ fetch: app.fetch, port: 3001 }, () => console.log('Server running on http://localhost:3001'));
```

---

## Frontend Changes

`src/App.jsx` — replace `apiFetch` with a server-aware version:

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

Update each call site:
- `fetchAIClues(color)` → `apiFetch('clues', { hue, sat, light })`
- `validateClueWord(word)` — local checks unchanged; AI call → `apiFetch('validate', { word })`
- `fetchAISingleClue(clue, color)` → response comes pre-parsed from server, no `COL_LABELS`/`COLS` parsing needed in frontend
- `fetchAIGuess(clue1, clue2)` → same: response is `{ id, reasoning }` directly

---

## Dev Workflow

**`server/.env`** (gitignored):
```
ANTHROPIC_API_KEY=sk-ant-...
```

**`vite.config.js`** — add proxy:
```js
server: {
  proxy: { '/api': 'http://localhost:3001' }
}
```

**Root `package.json`** — add scripts:
```json
"dev:server": "node --watch server/index.js",
"dev:all": "concurrently \"npm run dev\" \"npm run dev:server\""
```

Start everything: `npm run dev:all`

---

## New Dependencies

| Package | Where |
|---|---|
| `hono` | `server/` |
| `@hono/node-server` | `server/` |
| `dotenv` | `server/` |
| `concurrently` | root (devDependency) |

Confirm before installing (per working agreement).

---

## Out of Scope

- Online multiplayer (rooms, WebSockets, player presence) — Phase 2
- Authentication / rate limiting — Phase 2
- Production deployment config — Phase 2
- Shared game logic package — Phase 2
