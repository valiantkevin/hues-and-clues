import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { lookupWord } from './wordLibrary.js';

const app = new Hono();
app.use('/api/*', cors({ origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173' }));

const AI_URL     = 'https://api.anthropic.com/v1/messages';
const MODEL      = 'claude-sonnet-4-20250514';
const COLS       = 10;
const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

function colRowToId(col, row) {
  const c = Math.max(0, COL_LABELS.indexOf((col || 'E').trim().toUpperCase()));
  const r = Math.max(0, Math.min(9, (row || 5) - 1));
  return r * COLS + c;
}

async function claude(prompt, maxTokens = 150) {
  try {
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
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.content) return null;
    const text = data.content.find(b => b.type === 'text')?.text || '';
    if (!text) return null;
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    return null;
  }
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
  const cached = lookupWord(word);
  if (cached) return c.json({ ok: cached.ok, ...(cached.reason ? { reason: cached.reason } : {}) });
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
  const cached = lookupWord(clue);
  if (cached) {
    if (cached.ok) return c.json({ id: colRowToId(cached.col, cached.row), reasoning: cached.reasoning || '' });
    return c.json({ id: Math.floor(Math.random() * COLS * COLS), reasoning: 'Best guess!' });
  }
  const r = await claude(
    `You are judging a clue in "Hues and Clues".
Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Grid: cols A–J (A=red 0°, B=36°, C=72°, D=108°, E=144°, F=180°, G=216°, H=252°, I=288°, J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Player clue: "${clue}". Evaluate purely on real-world color associations. Ignore if it is a color name.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`,
  );
  if (!r) return c.json({ id: Math.floor(Math.random() * COLS * COLS), reasoning: 'Best guess!' });
  return c.json({ id: colRowToId(r.col, r.row), reasoning: r.reasoning || '' });
});

app.post('/api/ai/guess', async (c) => {
  const { clue1, clue2 } = await c.req.json();
  const r = await claude(
    `You are a player in "Hues and Clues".
Grid: cols A–J (A=red 0°…J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Clues: "${clue1}" and "${clue2}". Pick the single best cell.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`,
  );
  if (!r) return c.json({ id: Math.floor(Math.random() * COLS * COLS), reasoning: 'Best guess!' });
  return c.json({ id: colRowToId(r.col, r.row), reasoning: r.reasoning || '' });
});

export default app;
