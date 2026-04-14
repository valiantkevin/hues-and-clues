# Unit Testing Design — Hues & Clues

**Date:** 2026-04-14  
**Scope:** Pure logic unit tests + React component tests  
**Status:** Approved

---

## Goal

Add a test suite covering:
1. Pure deterministic functions (`calcPoints`, `isColorWord`, `buildGrid`, `hsl`)
2. Stateless React components (`ColorGrid`, `ScoreBar`, `ScoreBlock`, `ClueTag`, `PlayerDot`)
3. Game screen components (`SetupScreen`, `PassGate`, `ClueEntryScreen`, `GuessScreen`, `ScoreRevealScreen`)

API-dependent functions (`validateClueWord`, `fetchAIClues`, `fetchAISingleClue`) are **out of scope** for this phase.

---

## Architecture

```
hues-and-clues/
├── src/
│   ├── utils.js                        ← NEW: extracted pure functions (exported)
│   ├── App.jsx                         ← updated to import from utils.js
│   ├── __tests__/
│   │   └── utils.test.js               ← Vitest: pure function tests
│   └── components/                     ← NEW: extracted React components
│       ├── ColorGrid.jsx
│       ├── ScoreBar.jsx
│       ├── ScoreBlock.jsx
│       ├── ClueTag.jsx
│       ├── PlayerDot.jsx
│       └── screens/
│           ├── SetupScreen.jsx
│           ├── PassGate.jsx
│           ├── ClueEntryScreen.jsx
│           ├── GuessScreen.jsx
│           └── ScoreRevealScreen.jsx
├── tests/
│   └── components/
│       ├── ColorGrid.spec.jsx
│       ├── ScoreBar.spec.jsx
│       ├── ScoreBlock.spec.jsx
│       ├── ClueTag.spec.jsx
│       └── screens/
│           ├── SetupScreen.spec.jsx
│           ├── PassGate.spec.jsx
│           ├── ClueEntryScreen.spec.jsx
│           ├── GuessScreen.spec.jsx
│           └── ScoreRevealScreen.spec.jsx
├── playwright-ct.config.js             ← NEW
└── vite.config.js                      ← updated with Vitest config
```

---

## Test Framework

| Layer | Tool |
|---|---|
| Pure logic | **Vitest** (Vite-native, Jest-compatible API) |
| React components | **Playwright Component Testing** (`@playwright/experimental-ct-react`) |

Rationale: Vitest requires zero transform config on this Vite project. Playwright CT runs in a real browser, making component interaction tests reliable.

---

## What Gets Extracted to `utils.js`

The following are moved from `App.jsx` to `src/utils.js` and exported:

- Constants: `COLS`, `ROWS`, `MAX_ROUNDS`, `COL_LABELS`, `ROW_LABELS`, `ALL_COLORS`, `ALL_NAMES`, `BANNED_COLORS`
- `buildGrid()` → returns array of 100 cell objects
- `hsl(cell)` → returns CSS hsl string
- `calcPoints(guessId, targetId)` → returns 0–3
- `isColorWord(word)` → returns boolean

`App.jsx` imports these instead of defining them inline.

---

## Pure Logic Tests (`src/__tests__/utils.test.js`)

### `buildGrid()`
- Returns exactly 100 cells
- Each cell has `id`, `hue`, `sat`, `light` fields
- `id` values are 0–99 (no duplicates)
- `hue` range: 0–324° (left to right)
- `light` range: 20–85% (top to bottom)
- `sat` is 78 for all cells

### `hsl()`
- Returns string matching `hsl(H,S%,L%)`
- Correct values passed through from cell object

### `calcPoints(guessId, targetId)`
- Same cell (dist=0) → 3
- Distance 1 (adjacent) → 2
- Distance 2 (two steps) → 2
- Distance 3 → 1
- Distance 4 → 1
- Distance 5 → 0
- Distance 10 → 0
- Diagonal distance (row + col combined) tested explicitly
- Same cell both edge cases: top-left (0,0) and bottom-right (9,9)

### `isColorWord(word)`
- `"red"` → `true`
- `"azure"` → `true`
- `"chartreuse"` → `true`
- `"neon"` → `true` (modifier)
- `"ocean"` → `false`
- `"ember"` → `false`
- `"sky"` → `false`
- `"RED"` → `true` (case-insensitive)
- `"  red  "` → `true` (trim)

---

## Component Tests (`tests/components/`)

### `ColorGrid.spec.jsx`
- Renders 100 cells
- Column labels A–J are visible
- Row labels 1–10 are visible
- `onCell` callback fires with correct cell id when `isClickable=true`
- No click fires when `isClickable=false`
- Overlay renders player dot at specified cell id

### `ScoreBar.spec.jsx`
- All player names appear
- All scores appear
- Round display shows `Round X/5`

### `ScoreBlock.spec.jsx`
- pts=3 shows "Spot on!"
- pts=2 shows "Close!"
- pts=1 shows "Near"
- pts=0 shows "Miss"
- Custom `note` prop overrides default label

### `PlayerDot`
Covered implicitly by `ScoreBar.spec.jsx` — no dedicated spec needed (renders a single styled div).

### `ClueTag.spec.jsx`
- Renders label and word
- When `word` is empty, shows "…"
- Accent prop applies inverted styling

### `SetupScreen.spec.jsx`
- Player count buttons 1–8 are rendered
- Clicking a count updates selection
- Game mode toggle switches between "AI gives clues" and "Players give clues"
- Start button is present and clickable

### `ClueEntryScreen.spec.jsx`
- Shows the secret color swatch
- Input field is present and accepts text
- Submit button is disabled when input is empty
- Submit button fires callback with entered clue word

### `PassGate.spec.jsx`
- Shows correct player name
- "I'm ready" button fires the advance callback

### `GuessScreen.spec.jsx`
- Grid renders and cells are clickable
- Selecting a cell enables the confirm button
- Confirm button fires callback with selected cell id

### `ScoreRevealScreen.spec.jsx`
- Shows one `ScoreBlock` per player
- On final round, winner name is highlighted
- "Next Round" button present on non-final rounds
- "See Final Scores" button present on final round

---

## New Dev Dependencies

| Package | Version |
|---|---|
| `vitest` | latest |
| `@playwright/experimental-ct-react` | latest |
| `@playwright/test` | latest |

Confirm before installing (per working agreement).

---

## Config Changes

### `vite.config.js`
Add to existing config:
```js
test: {
  environment: 'node',
  include: ['src/__tests__/**/*.test.{js,jsx}'],
}
```

### `playwright-ct.config.js` (new file)
```js
import { defineConfig, devices } from '@playwright/experimental-ct-react';

export default defineConfig({
  testDir: './tests/components',
  use: {
    ctPort: 3100,
    ctViteConfig: './vite.config.js',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
```

### `package.json` scripts
```json
"test:unit": "vitest run",
"test:unit:watch": "vitest",
"test:components": "playwright test -c playwright-ct.config.js",
"test": "vitest run && playwright test -c playwright-ct.config.js"
```

---

## Out of Scope

- API-dependent functions (`validateClueWord`, `fetchAIClues`, `fetchAISingleClue`, `apiFetch`) — deferred to a future phase with fetch mocking
- E2E tests (full game flow) — deferred, better suited after online multiplayer is implemented
- Visual regression tests
