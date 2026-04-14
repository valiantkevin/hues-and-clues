# Unit Testing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Vitest unit test suite for pure logic functions and a Playwright CT component test suite for all UI components, extracted from the monolithic `App.jsx`.

**Architecture:** Pure functions and constants are extracted to `src/utils.js`; UI components are extracted to `src/components/` and `src/components/screens/`; Vitest covers `src/__tests__/utils.test.js`; Playwright CT covers `tests/components/**/*.spec.jsx`.

**Tech Stack:** Vitest (pure logic), @playwright/experimental-ct-react (components), React 19, Vite

---

## File Map

**Create:**
- `src/utils.js` — constants, pure functions, design tokens, style helpers
- `src/__tests__/utils.test.js` — Vitest unit tests
- `src/components/ClueTag.jsx`
- `src/components/PlayerDot.jsx`
- `src/components/Spinner.jsx`
- `src/components/Swatch.jsx`
- `src/components/TurnBanner.jsx`
- `src/components/Legend.jsx`
- `src/components/ColorGrid.jsx`
- `src/components/ScoreBar.jsx`
- `src/components/ScoreBlock.jsx`
- `src/components/RevealPanel.jsx`
- `src/components/screens/SetupScreen.jsx`
- `src/components/screens/PassGate.jsx`
- `src/components/screens/ClueEntryScreen.jsx`
- `src/components/screens/GuessScreen.jsx`
- `src/components/screens/ScoreRevealScreen.jsx`
- `tests/components/ColorGrid.spec.jsx`
- `tests/components/ScoreBar.spec.jsx`
- `tests/components/ScoreBlock.spec.jsx`
- `tests/components/ClueTag.spec.jsx`
- `tests/components/screens/SetupScreen.spec.jsx`
- `tests/components/screens/PassGate.spec.jsx`
- `tests/components/screens/ClueEntryScreen.spec.jsx`
- `tests/components/screens/GuessScreen.spec.jsx`
- `tests/components/screens/ScoreRevealScreen.spec.jsx`
- `playwright-ct.config.js`
- `playwright/index.jsx`

**Modify:**
- `vite.config.js` — add Vitest config block
- `package.json` — add test scripts
- `src/App.jsx` — replace inline definitions with imports

---

## Task 1: Install dev dependencies + configure scripts

> ⚠️ Per working agreement: confirm with user before running npm install.

**Files:**
- Modify: `package.json`
- Modify: `vite.config.js`

- [ ] **Step 1: Ask user to confirm installation, then install**

```bash
npm install --save-dev vitest @playwright/experimental-ct-react @playwright/test
npx playwright install chromium
```

Expected: packages appear in `package.json` devDependencies.

- [ ] **Step 2: Update `vite.config.js`**

Replace the entire file:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.{js,jsx}'],
  },
})
```

- [ ] **Step 3: Add scripts to `package.json`**

In the `"scripts"` block, add after `"preview"`:

```json
"test:unit": "vitest run",
"test:unit:watch": "vitest",
"test:components": "playwright test -c playwright-ct.config.js",
"test": "vitest run && playwright test -c playwright-ct.config.js"
```

- [ ] **Step 4: Verify Vitest is installed**

```bash
npx vitest --version
```

Expected output: a version number like `3.x.x`

- [ ] **Step 5: Commit**

```bash
git add vite.config.js package.json package-lock.json
git commit -m "chore: add vitest and playwright CT dev dependencies"
```

---

## Task 2: Create src/utils.js (TDD)

**Files:**
- Create: `src/__tests__/utils.test.js`
- Create: `src/utils.js`

- [ ] **Step 1: Write the failing tests first**

Create `src/__tests__/utils.test.js`:

```js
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
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:unit
```

Expected: `Error: Cannot find module '../utils'`

- [ ] **Step 3: Create `src/utils.js`**

```js
// src/utils.js

// ── Grid constants ────────────────────────────────────────────────────────────
export const COLS = 10;
export const ROWS = 10;
export const MAX_ROUNDS = 5;
export const COL_LABELS = ["A","B","C","D","E","F","G","H","I","J"];
export const ROW_LABELS = ["1","2","3","4","5","6","7","8","9","10"];
export const ALL_COLORS = ["#f97316","#38bdf8","#4ade80","#f43f5e","#facc15","#a78bfa","#fb7185","#2dd4bf"];
export const ALL_NAMES  = ["Player 1","Player 2","Player 3","Player 4","Player 5","Player 6","Player 7","Player 8"];

export function buildGrid() {
  const cells = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      cells.push({ id: r * COLS + c, hue: Math.round((c / COLS) * 360), sat: 78, light: Math.round(20 + (r / (ROWS - 1)) * 65) });
  return cells;
}
export const GRID = buildGrid();

export const hsl = ({ hue, sat, light }) => `hsl(${hue},${sat}%,${light}%)`;

// ── Banned color words ────────────────────────────────────────────────────────
export const BANNED_COLORS = new Set([
  "red","orange","yellow","green","blue","purple","pink","brown","black","white","gray","grey",
  "dark","light","bright","pale","deep","vivid","dull","muted","neon","pastel","faint","rich",
  "cyan","magenta","violet","indigo","maroon","crimson","scarlet","ruby","rose","coral","salmon",
  "peach","apricot","amber","gold","golden","lime","olive","teal","turquoise","aqua","aquamarine",
  "navy","cobalt","azure","sapphire","lavender","lilac","mauve","plum","burgundy","wine","fuchsia",
  "chartreuse","tan","beige","khaki","cream","ivory","chocolate","copper","bronze","silver","platinum",
  "charcoal","slate","ecru","umber","sienna","ochre","vermilion","carmine","cerise","periwinkle",
  "cerulean","jade","emerald","mint","sage","forest","pine","rust","terracotta","sand",
  "blush","nude","champagne","puce","taupe","sepia","mahogany","walnut","auburn","chestnut",
  "reddish","bluish","greenish","yellowish","pinkish","purplish","orangish","brownish","greyish","grayish",
  "multicolor","multicolored","colorful","colour","color","hue","shade","tint","tone",
]);

export function isColorWord(w) { return BANNED_COLORS.has(w.toLowerCase().trim()); }

export function calcPoints(guessId, targetId) {
  const dist = Math.abs(Math.floor(guessId / COLS) - Math.floor(targetId / COLS))
             + Math.abs(guessId % COLS - targetId % COLS);
  return dist === 0 ? 3 : dist <= 2 ? 2 : dist <= 4 ? 1 : 0;
}

// ── Design tokens ─────────────────────────────────────────────────────────────
export const T = {
  bg:      "#f7f2e8",
  surface: "#fdf8f0",
  border:  "#e0d4bb",
  text:    "#2a1f0e",
  muted:   "#9a8a72",
  faint:   "#c4b49a",
  accent:  "#b85c3a",
  serif:   "'DM Serif Display', serif",
  sans:    "'Nunito', sans-serif",
};

// ── Style helpers ─────────────────────────────────────────────────────────────
export const btn = (color, large) => ({
  padding: large ? "13px 32px" : "9px 20px",
  background: color, border: "none",
  borderRadius: 8, color: T.surface,
  fontSize: large ? "0.88rem" : "0.74rem",
  fontFamily: T.sans, letterSpacing: "0.1em",
  textTransform: "uppercase", cursor: "pointer",
  fontWeight: 700,
  boxShadow: `0 3px 10px ${color}44`,
  transition: "opacity 0.15s, transform 0.1s",
});

export const inputSt = {
  padding: "10px 14px", border: `1.5px solid ${T.border}`,
  borderRadius: 8, fontSize: "1rem",
  fontFamily: T.serif, fontStyle: "italic",
  outline: "none", width: 140, textAlign: "center",
  background: T.surface, color: T.text,
};
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm run test:unit
```

Expected:
```
✓ src/__tests__/utils.test.js (17 tests)

Test Files  1 passed (1)
Tests       17 passed (17)
```

- [ ] **Step 5: Commit**

```bash
git add src/utils.js src/__tests__/utils.test.js
git commit -m "feat: extract pure functions to utils.js with unit tests"
```

---

## Task 3: Configure Playwright CT

**Files:**
- Create: `playwright-ct.config.js`
- Create: `playwright/index.jsx`

- [ ] **Step 1: Create `playwright-ct.config.js`**

```js
import { defineConfig, devices } from '@playwright/experimental-ct-react';

export default defineConfig({
  testDir: './tests/components',
  use: {
    ctPort: 3100,
    ctViteConfig: './vite.config.js',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
```

- [ ] **Step 2: Create `playwright/index.jsx`**

```jsx
// Required mounting fixture for @playwright/experimental-ct-react
import '../src/index.css';
```

- [ ] **Step 3: Create the tests directory structure**

```bash
mkdir -p tests/components/screens
```

- [ ] **Step 4: Verify CT config is valid**

```bash
npx playwright test -c playwright-ct.config.js --list
```

Expected: `No tests found` (no spec files yet) — not an error.

- [ ] **Step 5: Commit**

```bash
git add playwright-ct.config.js playwright/index.jsx tests/
git commit -m "chore: configure playwright component testing"
```

---

## Task 4: Extract small shared components

Extract these from `src/App.jsx` into individual files. Each file is a direct cut with `import` at the top and `export default` added.

**Files:**
- Create: `src/components/ClueTag.jsx`
- Create: `src/components/PlayerDot.jsx`
- Create: `src/components/Spinner.jsx`
- Create: `src/components/Swatch.jsx`
- Create: `src/components/TurnBanner.jsx`
- Create: `src/components/Legend.jsx`
- Create: `src/components/RevealPanel.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `src/components/ClueTag.jsx`**

```jsx
import { T } from '../utils';

export default function ClueTag({ label, word, accent }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:accent?T.text:T.surface, border:`1.5px solid ${accent?T.text:T.border}`, borderRadius:8, padding:"8px 16px", minWidth:80 }}>
      <span style={{ fontSize:"0.58rem", color:accent?"#b8a98a":T.faint, textTransform:"uppercase", letterSpacing:"0.12em", fontFamily:T.sans }}>{label}</span>
      <span style={{ fontSize:"1.15rem", color:accent?T.surface:T.text, fontStyle:"italic", fontFamily:T.serif, lineHeight:1.1 }}>{word||"…"}</span>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/components/PlayerDot.jsx`**

```jsx
export default function PlayerDot({ color, size = 10 }) {
  return <div style={{ width:size, height:size, borderRadius:"50%", background:color, flexShrink:0 }} />;
}
```

- [ ] **Step 3: Create `src/components/Spinner.jsx`**

```jsx
import { T } from '../utils';

export default function Spinner({ label }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, color:T.muted, fontSize:"0.82rem", fontFamily:T.sans }}>
      <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${T.border}`, borderTopColor:T.muted, animation:"spin 0.8s linear infinite", flexShrink:0 }} />
      {label}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
```

- [ ] **Step 4: Create `src/components/Swatch.jsx`**

```jsx
import { T, GRID, hsl, COL_LABELS, ROW_LABELS, COLS } from '../utils';

export default function Swatch({ id, showCoord }) {
  if (id === null) return null;
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
      <div style={{ width:48, height:48, borderRadius:10, background:hsl(GRID[id]), border:`2px solid ${T.border}`, boxShadow:"0 2px 8px rgba(0,0,0,0.1)" }} />
      {showCoord && <span style={{ fontSize:"0.68rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em" }}>{COL_LABELS[id%COLS]}{ROW_LABELS[Math.floor(id/COLS)]}</span>}
    </div>
  );
}
```

- [ ] **Step 5: Create `src/components/TurnBanner.jsx`**

```jsx
import { T } from '../utils';

export default function TurnBanner({ color, label }) {
  return (
    <div style={{ marginBottom:12, padding:"7px 20px", background:`${color}18`, border:`1.5px solid ${color}55`, borderRadius:20, color, fontSize:"0.76rem", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:700, fontFamily:T.sans, display:"inline-block" }}>
      {label}
    </div>
  );
}
```

- [ ] **Step 6: Create `src/components/Legend.jsx`**

```jsx
import { T } from '../utils';

export default function Legend() {
  return (
    <div style={{ marginTop:16, display:"flex", gap:14, fontSize:"0.64rem", color:T.faint, letterSpacing:"0.06em", flexWrap:"wrap", justifyContent:"center", fontFamily:T.sans }}>
      <span>exact = 3pts</span><span>≤2 away = 2pts</span><span>≤4 away = 1pt</span><span>5+ = 0pts</span>
    </div>
  );
}
```

- [ ] **Step 7: Create `src/components/RevealPanel.jsx`**

```jsx
import { T, COL_LABELS, ROW_LABELS, COLS, btn } from '../utils';
import Swatch from './Swatch';

export default function RevealPanel({ targetId, onNext, isLast, children }) {
  return (
    <div style={{ marginTop:20, padding:"24px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:14, boxShadow:"0 4px 20px rgba(42,31,14,0.08)", textAlign:"center", maxWidth:520, width:"100%" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:16 }}>
        <Swatch id={targetId} showCoord={false} />
        <div style={{ textAlign:"left" }}>
          <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.1em", fontFamily:T.sans, marginBottom:2 }}>Secret color</div>
          <div style={{ fontSize:"1.1rem", fontFamily:T.serif, color:T.text }}>{COL_LABELS[targetId%COLS]}{ROW_LABELS[Math.floor(targetId/COLS)]}</div>
        </div>
      </div>
      <div style={{ borderTop:`1px solid ${T.border}`, paddingTop:16, marginBottom:16 }}>
        {children}
      </div>
      <button onClick={onNext} style={{ ...btn(T.accent), width:"100%" }}>
        {isLast ? "See Final Score" : "Next Round →"}
      </button>
    </div>
  );
}
```

- [ ] **Step 8: Add imports to the top of `src/App.jsx` and remove extracted definitions**

At the top of `src/App.jsx`, replace the existing `import { useState }` line with:

```jsx
import { useState } from 'react';
import {
  T, ALL_COLORS, ALL_NAMES, GRID, COLS, ROWS, MAX_ROUNDS,
  COL_LABELS, ROW_LABELS, calcPoints, btn, inputSt,
} from './utils';
import ClueTag    from './components/ClueTag';
import PlayerDot  from './components/PlayerDot';
import Spinner    from './components/Spinner';
import Swatch     from './components/Swatch';
import TurnBanner from './components/TurnBanner';
import Legend     from './components/Legend';
import RevealPanel from './components/RevealPanel';
```

Then delete the following blocks from `src/App.jsx` (they are now in their respective files):
- The `// ── Grid ──` block: constants `COLS`, `ROWS`, `buildGrid`, `GRID`, `hsl`, `COL_LABELS`, `ROW_LABELS`, `MAX_ROUNDS`
- The `// ── Banned color words ──` block: `BANNED_COLORS`, `isColorWord`
- The `ALL_COLORS`, `ALL_NAMES`, `P_COLORS`, `P_NAMES` constants
- The `calcPoints` function
- The `// ── Design tokens ──` block: `T`
- The `btn` and `inputSt` definitions
- The `ClueTag`, `Spinner`, `Swatch`, `PlayerDot`, `TurnBanner`, `Legend` function bodies
- The `ScoreBar` function body (to be extracted in Task 5)
- The `ScoreBlock` function body (to be extracted in Task 5)
- The `ColorGrid` function body (to be extracted in Task 5)
- The `RevealPanel` function body

- [ ] **Step 9: Verify the app still starts**

```bash
npm run dev
```

Expected: dev server starts without errors. Open browser and confirm the game loads.

- [ ] **Step 10: Commit**

```bash
git add src/components/ src/App.jsx
git commit -m "refactor: extract shared UI components to src/components/"
```

---

## Task 5: Extract ColorGrid + write test

**Files:**
- Create: `src/components/ColorGrid.jsx`
- Create: `tests/components/ColorGrid.spec.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `src/components/ColorGrid.jsx`**

Add `data-testid="grid-cell"` to each cell div for testability:

```jsx
import { T, GRID, hsl, COL_LABELS, ROW_LABELS, COLS, ROWS } from '../utils';

export default function ColorGrid({ getOverlay, isClickable, onCell, hovered, setHovered, playerColors }) {
  return (
    <div style={{ display:"inline-block", border:`2px solid ${T.border}`, borderRadius:10, overflow:"hidden", boxShadow:"0 4px 20px rgba(42,31,14,0.12)", userSelect:"none" }}>
      <div style={{ display:"flex", paddingLeft:22, background:T.surface, borderBottom:`1px solid ${T.border}` }}>
        {COL_LABELS.map(l => (
          <div key={l} data-testid={`col-label-${l}`} style={{ width:"clamp(30px,7vw,56px)", textAlign:"center", fontSize:"0.58rem", color:T.faint, padding:"4px 0", fontFamily:T.sans }}>{l}</div>
        ))}
      </div>
      {Array.from({ length: ROWS }, (_, r) => (
        <div key={r} style={{ display:"flex", alignItems:"center" }}>
          <div data-testid={`row-label-${ROW_LABELS[r]}`} style={{ width:22, textAlign:"center", fontSize:"0.58rem", color:T.faint, background:T.surface, borderRight:`1px solid ${T.border}`, alignSelf:"stretch", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:T.sans }}>{ROW_LABELS[r]}</div>
          {Array.from({ length: COLS }, (_, c) => {
            const id = r * COLS + c;
            const ov = getOverlay(id);
            const isHov = hovered === id;
            return (
              <div
                key={id}
                data-testid="grid-cell"
                onClick={() => isClickable && onCell(id)}
                onMouseEnter={() => isClickable && setHovered(id)}
                onMouseLeave={() => setHovered(null)}
                style={{ width:"clamp(30px,7vw,56px)", height:"clamp(30px,7vw,56px)", background:hsl(GRID[id]), cursor:isClickable?"crosshair":"default", position:"relative", transition:"transform 0.1s", transform:isHov?"scale(1.18)":"scale(1)", zIndex:isHov?2:1, boxShadow:isHov?"0 0 0 2px #fff,0 0 0 3px #2a1f0e":"none" }}
              >
                {ov.includes("target") && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:"inset 0 0 0 2px #2a1f0e", borderRadius:2, zIndex:3 }} />}
                {ov.includes("pick")   && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:`inset 0 0 0 2px ${T.accent}`, borderRadius:2, zIndex:3 }} />}
                {ov.filter(o => o.startsWith("p")).map((o, idx) => {
                  const pi = parseInt(o.slice(1));
                  return <div key={o} data-testid="player-dot-overlay" style={{ position:"absolute", top:idx%2===0?2:"auto", bottom:idx%2===1?2:"auto", right:Math.floor(idx/2)*12+2, width:14, height:14, borderRadius:"50%", background:playerColors[pi], border:"2px solid #fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"7px", fontWeight:800, color:"#fff", zIndex:4, boxShadow:"0 1px 4px rgba(0,0,0,0.25)", fontFamily:T.sans }}>{pi+1}</div>;
                })}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Add `import ColorGrid from './components/ColorGrid';` to `src/App.jsx`**

And remove the `ColorGrid` function body from `src/App.jsx` (it was already marked for deletion in Task 4 Step 8 — confirm it's gone).

- [ ] **Step 3: Create `tests/components/ColorGrid.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ColorGrid from '../../src/components/ColorGrid';

const baseProps = {
  getOverlay: () => [],
  isClickable: false,
  hovered: null,
  setHovered: () => {},
  onCell: () => {},
  playerColors: [],
};

test('renders 100 cells', async ({ mount }) => {
  const component = await mount(<ColorGrid {...baseProps} />);
  await expect(component.locator('[data-testid="grid-cell"]')).toHaveCount(100);
});

test('renders column labels A through J', async ({ mount }) => {
  const component = await mount(<ColorGrid {...baseProps} />);
  for (const label of ['A','B','C','D','E','F','G','H','I','J']) {
    await expect(component.locator(`[data-testid="col-label-${label}"]`)).toBeVisible();
  }
});

test('renders row labels 1 through 10', async ({ mount }) => {
  const component = await mount(<ColorGrid {...baseProps} />);
  for (const label of ['1','2','3','4','5','6','7','8','9','10']) {
    await expect(component.locator(`[data-testid="row-label-${label}"]`)).toBeVisible();
  }
});

test('calls onCell with cell id when isClickable=true', async ({ mount }) => {
  let clicked = null;
  const component = await mount(
    <ColorGrid {...baseProps} isClickable={true} onCell={id => { clicked = id; }} />
  );
  await component.locator('[data-testid="grid-cell"]').first().click();
  expect(clicked).toBe(0);
});

test('does not call onCell when isClickable=false', async ({ mount }) => {
  let clicked = null;
  const component = await mount(
    <ColorGrid {...baseProps} isClickable={false} onCell={id => { clicked = id; }} />
  );
  await component.locator('[data-testid="grid-cell"]').first().click();
  expect(clicked).toBe(null);
});

test('renders player dot overlay at the specified cell id', async ({ mount }) => {
  // getOverlay returns ["p0"] for cell 0, empty for all others
  const component = await mount(
    <ColorGrid
      {...baseProps}
      getOverlay={id => id === 0 ? ['p0'] : []}
      playerColors={['#f97316']}
    />
  );
  await expect(component.locator('[data-testid="player-dot-overlay"]')).toHaveCount(1);
});
```

- [ ] **Step 4: Run the component tests**

```bash
npm run test:components
```

Expected:
```
✓ [chromium] › ColorGrid.spec.jsx:... (5 tests)
```

- [ ] **Step 5: Commit**

```bash
git add src/components/ColorGrid.jsx tests/components/ColorGrid.spec.jsx src/App.jsx
git commit -m "feat: extract ColorGrid component with tests"
```

---

## Task 6: Extract ScoreBar, ScoreBlock + write tests

**Files:**
- Create: `src/components/ScoreBar.jsx`
- Create: `src/components/ScoreBlock.jsx`
- Create: `tests/components/ScoreBar.spec.jsx`
- Create: `tests/components/ScoreBlock.spec.jsx`
- Create: `tests/components/ClueTag.spec.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `src/components/ScoreBar.jsx`**

```jsx
import { T, MAX_ROUNDS } from '../utils';
import PlayerDot from './PlayerDot';

export default function ScoreBar({ scores, names, colors, round }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", maxWidth:600, marginBottom:20, padding:"10px 16px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:10 }}>
      <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
        {names.map((n, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <PlayerDot color={colors[i]} size={9} />
            <span style={{ fontSize:"0.78rem", color:T.muted, fontFamily:T.sans }}>{n}</span>
            <span style={{ fontSize:"0.9rem", fontFamily:T.serif, color:T.text }}>{scores[i]}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize:"0.7rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em", whiteSpace:"nowrap" }}>Round {round}/{MAX_ROUNDS}</div>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/components/ScoreBlock.jsx`**

```jsx
import { T } from '../utils';
import PlayerDot from './PlayerDot';

export default function ScoreBlock({ label, color, pts, note }) {
  const noteStr = note || (pts===3?"Spot on!":pts===2?"Close!":pts===1?"Near":"Miss");
  return (
    <div style={{ textAlign:"center", padding:"8px 12px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:8 }}>
      <PlayerDot color={color} size={8} />
      <div style={{ fontSize:"0.7rem", color:T.muted, fontFamily:T.sans, margin:"4px 0 2px" }}>{label}</div>
      <div style={{ fontSize:"1.6rem", fontFamily:T.serif, color:pts===3?"#4a7c59":pts===2?T.accent:pts===1?T.muted:"#c94040" }}>+{pts}</div>
      <div style={{ fontSize:"0.62rem", color:T.faint, fontFamily:T.sans }}>{noteStr}</div>
    </div>
  );
}
```

- [ ] **Step 3: Add imports to `src/App.jsx` and remove extracted bodies**

Add to imports in `src/App.jsx`:
```jsx
import ScoreBar   from './components/ScoreBar';
import ScoreBlock from './components/ScoreBlock';
```

Remove the `ScoreBar` and `ScoreBlock` function bodies from `src/App.jsx`.

- [ ] **Step 4: Create `tests/components/ScoreBar.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ScoreBar from '../../src/components/ScoreBar';

const props = {
  names: ['Player 1', 'Player 2'],
  colors: ['#f97316', '#38bdf8'],
  scores: [5, 3],
  round: 2,
};

test('renders all player names', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('Player 1')).toBeVisible();
  await expect(component.getByText('Player 2')).toBeVisible();
});

test('renders all player scores', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('5')).toBeVisible();
  await expect(component.getByText('3')).toBeVisible();
});

test('renders round display', async ({ mount }) => {
  const component = await mount(<ScoreBar {...props} />);
  await expect(component.getByText('Round 2/5')).toBeVisible();
});
```

- [ ] **Step 5: Create `tests/components/ScoreBlock.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ScoreBlock from '../../src/components/ScoreBlock';

test('pts=3 shows Spot on!', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={3} />);
  await expect(component.getByText('Spot on!')).toBeVisible();
});

test('pts=2 shows Close!', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={2} />);
  await expect(component.getByText('Close!')).toBeVisible();
});

test('pts=1 shows Near', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={1} />);
  await expect(component.getByText('Near')).toBeVisible();
});

test('pts=0 shows Miss', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={0} />);
  await expect(component.getByText('Miss')).toBeVisible();
});

test('custom note overrides default label', async ({ mount }) => {
  const component = await mount(<ScoreBlock label="Player 1" color="#f97316" pts={3} note="Perfect!" />);
  await expect(component.getByText('Perfect!')).toBeVisible();
  await expect(component.getByText('Spot on!')).not.toBeVisible();
});
```

- [ ] **Step 6: Create `tests/components/ClueTag.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ClueTag from '../../src/components/ClueTag';

test('renders label and word', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 1" word="ocean" />);
  await expect(component.getByText('Clue 1')).toBeVisible();
  await expect(component.getByText('ocean')).toBeVisible();
});

test('shows ellipsis when word is empty', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 1" word="" />);
  await expect(component.getByText('…')).toBeVisible();
});

test('accent prop renders with inverted background', async ({ mount }) => {
  const component = await mount(<ClueTag label="Clue 2" word="ember" accent />);
  await expect(component.getByText('ember')).toBeVisible();
  // accent=true sets background to T.text (#2a1f0e) — check via computed style
  const wrapper = component.locator('div').first();
  await expect(wrapper).toHaveCSS('background-color', 'rgb(42, 31, 14)');
});
```

- [ ] **Step 7: Run all component tests**

```bash
npm run test:components
```

Expected: all tests in `ColorGrid.spec.jsx`, `ScoreBar.spec.jsx`, `ScoreBlock.spec.jsx`, `ClueTag.spec.jsx` pass.

- [ ] **Step 8: Commit**

```bash
git add src/components/ScoreBar.jsx src/components/ScoreBlock.jsx \
        tests/components/ScoreBar.spec.jsx tests/components/ScoreBlock.spec.jsx \
        tests/components/ClueTag.spec.jsx src/App.jsx
git commit -m "feat: extract ScoreBar, ScoreBlock with tests; add ClueTag test"
```

---

## Task 7: Extract SetupScreen + write test

**Files:**
- Create: `src/components/screens/SetupScreen.jsx`
- Create: `tests/components/screens/SetupScreen.spec.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `src/components/screens/SetupScreen.jsx`**

This is `SetupFlow` from `src/App.jsx` (lines ~654–727), renamed and exported:

```jsx
import { useState } from 'react';
import { T, ALL_COLORS, btn } from '../../utils';

export default function SetupScreen({ onStart }) {
  const [mode, setMode] = useState(null);
  const [playerCount, setPlayerCount] = useState(2);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20, alignItems:"center", width:"100%", maxWidth:520 }}>
      <div style={{ width:"100%" }}>
        <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.15em", fontFamily:T.sans, marginBottom:10, textAlign:"center" }}>Choose a mode</div>
        <div style={{ display:"flex", gap:12, width:"100%" }}>
          {[
            { key:"ai",    emoji:"🤖", title:"AI gives clues",    desc:"AI picks a secret color & gives two hints. Everyone guesses.", color:T.accent },
            { key:"human", emoji:"🧠", title:"Players give clues", desc:"Everyone sees the color & gives one word. AI judges closest.", color:"#7c5cbf" },
          ].map(({ key, emoji, title, desc, color }) => {
            const selected = mode === key;
            return (
              <button key={key} onClick={() => setMode(key)} style={{
                flex:1, padding:"18px 14px",
                background: selected ? color : T.surface,
                border:`2px solid ${selected ? color : T.border}`,
                borderRadius:12, cursor:"pointer", fontFamily:"inherit",
                display:"flex", flexDirection:"column", alignItems:"flex-start", gap:8,
                boxShadow: selected ? `0 6px 20px ${color}44` : "0 2px 8px rgba(42,31,14,0.06)",
                transition:"all 0.15s", textAlign:"left",
              }}>
                <div style={{ fontSize:"1.6rem" }}>{emoji}</div>
                <div style={{ fontFamily:T.serif, fontSize:"1.05rem", color:selected?T.surface:T.text, lineHeight:1.2 }}>{title}</div>
                <div style={{ fontFamily:T.sans, fontSize:"0.7rem", color:selected?"rgba(253,248,240,0.75)":T.muted, lineHeight:1.5 }}>{desc}</div>
                {key==="human" && <div style={{ fontFamily:T.sans, fontSize:"0.58rem", color:selected?"rgba(253,248,240,0.5)":T.faint, letterSpacing:"0.08em" }}>🌐 online coming soon</div>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ width:"100%" }}>
        <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.15em", fontFamily:T.sans, marginBottom:10, textAlign:"center" }}>Number of players</div>
        <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap" }}>
          {[1,2,3,4,5,6,7,8].map(n => {
            const selected = playerCount === n;
            const color = ALL_COLORS[n-1];
            return (
              <button key={n} onClick={() => setPlayerCount(n)} style={{
                width:54, height:54, borderRadius:10, cursor:"pointer",
                background: selected ? color : T.surface,
                border:`2px solid ${selected ? color : T.border}`,
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4,
                boxShadow: selected ? `0 4px 14px ${color}55` : "none",
                transition:"all 0.15s",
              }}>
                <span style={{ fontFamily:T.serif, fontSize:"1.2rem", color:selected?"#fff":color }}>{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ width:"100%", height:"1px", background:T.border }} />

      <button
        onClick={() => mode && onStart(mode, playerCount)}
        disabled={!mode}
        style={{ ...btn(mode?(mode==="ai"?"#b85c3a":"#7c5cbf"):"#ccc", true), width:"100%", opacity:mode?1:0.35, letterSpacing:"0.15em" }}
      >
        {mode ? "Start Game →" : "Select a mode to begin"}
      </button>

      <p style={{ margin:0, fontSize:"0.62rem", color:T.faint, textAlign:"center", fontFamily:T.sans, letterSpacing:"0.06em" }}>
        Pass &amp; Play — share one device between players
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Update `src/App.jsx`**

Add import:
```jsx
import SetupScreen from './components/screens/SetupScreen';
```

Replace `<SetupFlow onStart=...>` (line ~750) with:
```jsx
<SetupScreen onStart={(mode, playerCount) => setGame({ mode, playerCount })} />
```

Remove the `SetupFlow` function body from `src/App.jsx`.

- [ ] **Step 3: Create `tests/components/screens/SetupScreen.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import SetupScreen from '../../../src/components/screens/SetupScreen';

test('renders player count buttons 1 through 8', async ({ mount }) => {
  const component = await mount(<SetupScreen onStart={() => {}} />);
  for (let i = 1; i <= 8; i++) {
    await expect(component.getByText(String(i))).toBeVisible();
  }
});

test('start button is disabled before mode is selected', async ({ mount }) => {
  const component = await mount(<SetupScreen onStart={() => {}} />);
  const startBtn = component.getByRole('button', { name: /select a mode to begin/i });
  await expect(startBtn).toBeDisabled();
});

test('start button is enabled after selecting AI mode', async ({ mount }) => {
  const component = await mount(<SetupScreen onStart={() => {}} />);
  await component.getByText('AI gives clues').click();
  await expect(component.getByRole('button', { name: /start game/i })).not.toBeDisabled();
});

test('start button is enabled after selecting Players mode', async ({ mount }) => {
  const component = await mount(<SetupScreen onStart={() => {}} />);
  await component.getByText('Players give clues').click();
  await expect(component.getByRole('button', { name: /start game/i })).not.toBeDisabled();
});

test('calls onStart with selected mode and player count', async ({ mount }) => {
  let result = null;
  const component = await mount(
    <SetupScreen onStart={(mode, count) => { result = { mode, count }; }} />
  );
  await component.getByText('AI gives clues').click();
  await component.getByText('3').click();
  await component.getByRole('button', { name: /start game/i }).click();
  expect(result).toEqual({ mode: 'ai', count: 3 });
});
```

- [ ] **Step 4: Run tests**

```bash
npm run test:components
```

Expected: all previous tests plus 5 new SetupScreen tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/screens/SetupScreen.jsx \
        tests/components/screens/SetupScreen.spec.jsx \
        src/App.jsx
git commit -m "feat: extract SetupScreen with tests"
```

---

## Task 8: Extract PassGate + write test

**Files:**
- Create: `src/components/screens/PassGate.jsx`
- Create: `tests/components/screens/PassGate.spec.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `src/components/screens/PassGate.jsx`**

```jsx
import { useState } from 'react';
import { T, btn } from '../../utils';

export default function PassGate({ playerName, color, children }) {
  const [passed, setPassed] = useState(false);
  if (!passed) {
    return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:300, gap:20, textAlign:"center", width:"100%", maxWidth:400 }}>
        <div style={{ width:72, height:72, borderRadius:"50%", background:color+"22", border:`2px solid ${color}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ width:40, height:40, borderRadius:"50%", background:color, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <span style={{ color:"#fff", fontSize:"1.1rem", fontFamily:T.serif }}>
              {playerName.replace("Player ","")}
            </span>
          </div>
        </div>
        <div>
          <div style={{ fontFamily:T.serif, fontSize:"1.5rem", color:T.text, marginBottom:6 }}>Pass to {playerName}</div>
          <div style={{ fontFamily:T.sans, fontSize:"0.8rem", color:T.muted }}>Hand the device over, then tap when ready</div>
        </div>
        <button onClick={() => setPassed(true)} style={{ ...btn(color, true) }}>I'm {playerName} →</button>
      </div>
    );
  }
  return <>{children}</>;
}
```

- [ ] **Step 2: Update `src/App.jsx`**

Add import:
```jsx
import PassGate from './components/screens/PassGate';
```

Remove the `PassGate` function body from `src/App.jsx`.

- [ ] **Step 3: Create `tests/components/screens/PassGate.spec.jsx`**

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import PassGate from '../../../src/components/screens/PassGate';

test('shows player name in handoff screen', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await expect(component.getByText('Pass to Player 2')).toBeVisible();
});

test('children are hidden before ready button is clicked', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await expect(component.getByText('Secret content')).not.toBeVisible();
});

test('clicking ready reveals children', async ({ mount }) => {
  const component = await mount(
    <PassGate playerName="Player 2" color="#38bdf8">
      <div>Secret content</div>
    </PassGate>
  );
  await component.getByRole('button', { name: /I'm Player 2/i }).click();
  await expect(component.getByText('Secret content')).toBeVisible();
});
```

- [ ] **Step 4: Run tests**

```bash
npm run test:components
```

Expected: all previous tests plus 3 new PassGate tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/screens/PassGate.jsx \
        tests/components/screens/PassGate.spec.jsx \
        src/App.jsx
git commit -m "feat: extract PassGate component with tests"
```

---

## Task 9: Create ClueEntryScreen + write test

`ClueEntryScreen` is a new component extracted from the `phase === "cluing"` block in `HumanClueMode`. It owns the input state and delegates validation to a prop.

**Files:**
- Create: `src/components/screens/ClueEntryScreen.jsx`
- Create: `tests/components/screens/ClueEntryScreen.spec.jsx`
- Modify: `src/App.jsx` (update `HumanClueMode`)

- [ ] **Step 1: Write the failing test first**

Create `tests/components/screens/ClueEntryScreen.spec.jsx`:

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ClueEntryScreen from '../../../src/components/screens/ClueEntryScreen';

const baseProps = {
  targetId: 50,
  playerIndex: 0,
  playerCount: 2,
  playerColor: '#f97316',
  onLockIn: async () => ({ ok: true }),
};

test('shows the secret color swatch', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  // Swatch renders a 48×48 colored div — check its container is present
  const swatch = component.locator('div[style*="width: 48px"]').first();
  await expect(swatch).toBeVisible();
});

test('shows player progress indicator', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await expect(component.getByText(/1 of 2/)).toBeVisible();
});

test('lock-in button is disabled when input is empty', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await expect(component.locator('[data-testid="lock-in-btn"]')).toBeDisabled();
});

test('lock-in button is enabled when input has text', async ({ mount }) => {
  const component = await mount(<ClueEntryScreen {...baseProps} />);
  await component.locator('[data-testid="clue-input"]').fill('ocean');
  await expect(component.locator('[data-testid="lock-in-btn"]')).not.toBeDisabled();
});

test('shows error when onLockIn returns not ok', async ({ mount }) => {
  const component = await mount(
    <ClueEntryScreen
      {...baseProps}
      onLockIn={async () => ({ ok: false, reason: 'Color names not allowed' })}
    />
  );
  await component.locator('[data-testid="clue-input"]').fill('red');
  await component.locator('[data-testid="lock-in-btn"]').click();
  await expect(component.locator('[data-testid="clue-error"]')).toContainText('Color names not allowed');
});

test('clears input after successful lock-in', async ({ mount }) => {
  let submitted = null;
  const component = await mount(
    <ClueEntryScreen
      {...baseProps}
      onLockIn={async (word) => { submitted = word; return { ok: true }; }}
    />
  );
  await component.locator('[data-testid="clue-input"]').fill('ocean');
  await component.locator('[data-testid="lock-in-btn"]').click();
  await expect(component.locator('[data-testid="clue-input"]')).toHaveValue('');
  expect(submitted).toBe('ocean');
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:components -- --grep "ClueEntryScreen"
```

Expected: `Error: Cannot find module '../../../src/components/screens/ClueEntryScreen'`

- [ ] **Step 3: Create `src/components/screens/ClueEntryScreen.jsx`**

```jsx
import { useState } from 'react';
import { T, inputSt, btn } from '../../utils';
import Swatch from '../Swatch';

export default function ClueEntryScreen({ targetId, playerIndex, playerCount, playerColor, onLockIn }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const word = value.trim();
    if (!word || loading) return;
    setLoading(true);
    setError('');
    const result = await onLockIn(word);
    setLoading(false);
    if (!result.ok) {
      setError(result.reason || 'Invalid clue.');
    } else {
      setValue('');
    }
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
      <Swatch id={targetId} showCoord />
      <p style={{ margin:0, fontSize:"0.75rem", color:T.muted, fontFamily:T.sans, letterSpacing:"0.06em" }}>
        One word — no color names · {playerIndex + 1} of {playerCount}
      </p>
      <div style={{ display:"flex", gap:8 }}>
        <input
          data-testid="clue-input"
          value={value}
          onChange={e => { setValue(e.target.value); setError(''); }}
          onKeyDown={e => e.key === 'Enter' && !loading && handleSubmit()}
          placeholder="one word…"
          disabled={loading}
          style={{ ...inputSt, borderColor: error ? "#c94040" : loading ? T.faint : T.border }}
          autoFocus
        />
        <button
          data-testid="lock-in-btn"
          onClick={handleSubmit}
          disabled={!value.trim() || loading}
          style={{ ...btn(loading ? T.muted : playerColor), opacity:(!value.trim()||loading)?0.4:1, minWidth:80, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}
        >
          {loading ? 'Checking…' : 'Lock In'}
        </button>
      </div>
      {error && (
        <p data-testid="clue-error" style={{ margin:0, fontSize:"0.72rem", color:"#c94040", fontFamily:T.sans, fontWeight:700 }}>
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Update `HumanClueMode` in `src/App.jsx` to use `ClueEntryScreen`**

Add import:
```jsx
import ClueEntryScreen from './components/screens/ClueEntryScreen';
```

In `HumanClueMode`, replace the `phase === "cluing"` PassGate children (the input form block, roughly lines 573–597) with:

```jsx
{phase === "cluing" && (
  <PassGate playerName={names[cluing]} color={colors[cluing]} key={cluing}>
    <ClueEntryScreen
      targetId={targetId}
      playerIndex={cluing}
      playerCount={playerCount}
      playerColor={colors[cluing]}
      onLockIn={async (word) => {
        const result = await validateClueWord(word);
        if (result.ok) {
          const next = [...clues, word];
          setClues(next);
          if (next.length < playerCount) {
            setCluing(c => c + 1);
          } else {
            runAI(next);
          }
        }
        return result;
      }}
    />
  </PassGate>
)}
```

- [ ] **Step 5: Run tests**

```bash
npm run test:components
```

Expected: all previous tests plus 5 new ClueEntryScreen tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/screens/ClueEntryScreen.jsx \
        tests/components/screens/ClueEntryScreen.spec.jsx \
        src/App.jsx
git commit -m "feat: extract ClueEntryScreen with tests"
```

---

## Task 10: Create GuessScreen + write test

`GuessScreen` is a new component extracted from the `phase === "guessing"` block in `AIClueMode`. It owns the pending selection state.

**Files:**
- Create: `src/components/screens/GuessScreen.jsx`
- Create: `tests/components/screens/GuessScreen.spec.jsx`
- Modify: `src/App.jsx` (update `AIClueMode`)

- [ ] **Step 1: Write the failing test first**

Create `tests/components/screens/GuessScreen.spec.jsx`:

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import GuessScreen from '../../../src/components/screens/GuessScreen';

const baseProps = {
  clues: { clue1: 'ocean', clue2: 'ember' },
  playerName: 'Player 1',
  playerColor: '#f97316',
  playerColors: ['#f97316'],
  getOverlay: () => [],
  onConfirm: () => {},
};

test('renders both clue words', async ({ mount }) => {
  const component = await mount(<GuessScreen {...baseProps} />);
  await expect(component.getByText('ocean')).toBeVisible();
  await expect(component.getByText('ember')).toBeVisible();
});

test('confirm button starts disabled', async ({ mount }) => {
  const component = await mount(<GuessScreen {...baseProps} />);
  await expect(component.locator('[data-testid="confirm-guess"]')).toBeDisabled();
});

test('clicking a cell enables the confirm button', async ({ mount }) => {
  const component = await mount(<GuessScreen {...baseProps} />);
  await component.locator('[data-testid="grid-cell"]').first().click();
  await expect(component.locator('[data-testid="confirm-guess"]')).not.toBeDisabled();
});

test('confirm fires onConfirm with the selected cell id', async ({ mount }) => {
  let confirmed = null;
  const component = await mount(
    <GuessScreen {...baseProps} onConfirm={id => { confirmed = id; }} />
  );
  await component.locator('[data-testid="grid-cell"]').first().click();
  await component.locator('[data-testid="confirm-guess"]').click();
  expect(confirmed).toBe(0);
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:components -- --grep "GuessScreen"
```

Expected: `Error: Cannot find module '../../../src/components/screens/GuessScreen'`

- [ ] **Step 3: Create `src/components/screens/GuessScreen.jsx`**

```jsx
import { useState } from 'react';
import { T, btn } from '../../utils';
import ColorGrid from '../ColorGrid';
import ClueTag from '../ClueTag';
import TurnBanner from '../TurnBanner';

export default function GuessScreen({ clues, playerName, playerColor, playerColors, getOverlay, onConfirm }) {
  const [pending, setPending] = useState(null);
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, width:"100%" }}>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", marginBottom:4 }}>
        <ClueTag label="Clue 1" word={clues.clue1} />
        <ClueTag label="Clue 2" word={clues.clue2} accent />
      </div>
      <TurnBanner color={playerColor} label={`${playerName} — tap your guess`} />
      <ColorGrid
        getOverlay={getOverlay}
        isClickable
        hovered={hovered}
        setHovered={setHovered}
        onCell={id => setPending(id)}
        playerColors={playerColors}
      />
      <button
        data-testid="confirm-guess"
        onClick={() => { if (pending !== null) { onConfirm(pending); setPending(null); } }}
        disabled={pending === null}
        style={{ ...btn(playerColor), opacity: pending === null ? 0.3 : 1 }}
      >
        Confirm Guess
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Update `AIClueMode` in `src/App.jsx` to use `GuessScreen`**

Add import:
```jsx
import GuessScreen from './components/screens/GuessScreen';
```

In `AIClueMode`, replace both `phase === "guessing"` blocks (with and without PassGate) with:

```jsx
{phase === "guessing" && needsGate && (
  <PassGate playerName={names[guessing]} color={colors[guessing]} key={guessing}>
    <GuessScreen
      clues={clues}
      playerName={names[guessing]}
      playerColor={colors[guessing]}
      playerColors={colors}
      getOverlay={getOverlay}
      onConfirm={confirmGuess}
    />
  </PassGate>
)}

{phase === "guessing" && !needsGate && (
  <GuessScreen
    clues={clues}
    playerName={names[0]}
    playerColor={colors[0]}
    playerColors={colors}
    getOverlay={getOverlay}
    onConfirm={confirmGuess}
  />
)}
```

Note: `confirmGuess` in `AIClueMode` currently takes no arguments and reads `pendingGuess` from state. You need to update it to accept the cell id:

```js
const confirmGuess = (cellId) => {
  const next = [...guesses, cellId];
  setGuesses(next);
  if (next.length < playerCount) {
    setGuessing(g => g + 1);
  } else {
    const pts = next.map(g => calcPoints(g, targetId));
    setScores(s => s.map((v, i) => v + pts[i]));
    setPhase("reveal");
  }
};
```

Also remove `pendingGuess` and `setPendingGuess` state (no longer needed in `AIClueMode`).

- [ ] **Step 5: Run tests**

```bash
npm run test:components
```

Expected: all previous tests plus 4 new GuessScreen tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/screens/GuessScreen.jsx \
        tests/components/screens/GuessScreen.spec.jsx \
        src/App.jsx
git commit -m "feat: extract GuessScreen with tests"
```

---

## Task 11: Create ScoreRevealScreen + write test

`ScoreRevealScreen` wraps `RevealPanel` with a row of `ScoreBlock` components, computing points from guesses. Used in `AIClueMode`.

**Files:**
- Create: `src/components/screens/ScoreRevealScreen.jsx`
- Create: `tests/components/screens/ScoreRevealScreen.spec.jsx`
- Modify: `src/App.jsx` (update `AIClueMode`)

- [ ] **Step 1: Write the failing test first**

Create `tests/components/screens/ScoreRevealScreen.spec.jsx`:

```jsx
import { test, expect } from '@playwright/experimental-ct-react';
import ScoreRevealScreen from '../../../src/components/screens/ScoreRevealScreen';

const baseProps = {
  targetId: 55,
  guesses: [55, 57],
  names: ['Player 1', 'Player 2'],
  colors: ['#f97316', '#38bdf8'],
  onNext: () => {},
  isLast: false,
};

test('renders one score entry per player', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} />);
  await expect(component.getByText('Player 1')).toBeVisible();
  await expect(component.getByText('Player 2')).toBeVisible();
});

test('shows Next Round button on non-final round', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} isLast={false} />);
  await expect(component.getByRole('button', { name: /next round/i })).toBeVisible();
});

test('shows See Final Score button on final round', async ({ mount }) => {
  const component = await mount(<ScoreRevealScreen {...baseProps} isLast={true} />);
  await expect(component.getByRole('button', { name: /see final score/i })).toBeVisible();
});

test('calls onNext when button is clicked', async ({ mount }) => {
  let clicked = false;
  const component = await mount(
    <ScoreRevealScreen {...baseProps} onNext={() => { clicked = true; }} />
  );
  await component.getByRole('button', { name: /next round/i }).click();
  expect(clicked).toBe(true);
});

test('exact guess shows Spot on!', async ({ mount }) => {
  const component = await mount(
    <ScoreRevealScreen {...baseProps} guesses={[55, 57]} />
  );
  // Player 1 guessed 55 = targetId 55 → exact → "Spot on!"
  await expect(component.getByText('Spot on!')).toBeVisible();
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:components -- --grep "ScoreRevealScreen"
```

Expected: `Error: Cannot find module '../../../src/components/screens/ScoreRevealScreen'`

- [ ] **Step 3: Create `src/components/screens/ScoreRevealScreen.jsx`**

```jsx
import { T, calcPoints } from '../../utils';
import RevealPanel from '../RevealPanel';
import ScoreBlock from '../ScoreBlock';

export default function ScoreRevealScreen({ targetId, guesses, names, colors, onNext, isLast }) {
  return (
    <RevealPanel targetId={targetId} onNext={onNext} isLast={isLast}>
      <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap" }}>
        {names.map((n, i) => (
          <ScoreBlock key={i} label={n} color={colors[i]} pts={calcPoints(guesses[i], targetId)} />
        ))}
      </div>
    </RevealPanel>
  );
}
```

- [ ] **Step 4: Update `AIClueMode` in `src/App.jsx` to use `ScoreRevealScreen`**

Add import:
```jsx
import ScoreRevealScreen from './components/screens/ScoreRevealScreen';
```

In `AIClueMode`, replace the `phase === "reveal"` RevealPanel block with:

```jsx
{phase === "reveal" && (
  <ScoreRevealScreen
    targetId={targetId}
    guesses={guesses}
    names={names}
    colors={colors}
    onNext={nextRound}
    isLast={round >= MAX_ROUNDS}
  />
)}
```

- [ ] **Step 5: Run all tests**

```bash
npm run test:unit && npm run test:components
```

Expected:
```
✓ src/__tests__/utils.test.js (17 tests)

Test Files  1 passed (1)
Tests       17 passed (17)

✓  [chromium] › ColorGrid.spec.jsx (5)
✓  [chromium] › ScoreBar.spec.jsx (3)
✓  [chromium] › ScoreBlock.spec.jsx (5)
✓  [chromium] › ClueTag.spec.jsx (3)
✓  [chromium] › screens/SetupScreen.spec.jsx (5)
✓  [chromium] › screens/PassGate.spec.jsx (3)
✓  [chromium] › screens/ClueEntryScreen.spec.jsx (5)
✓  [chromium] › screens/GuessScreen.spec.jsx (4)
✓  [chromium] › screens/ScoreRevealScreen.spec.jsx (5)
```

- [ ] **Step 6: Verify dev server still works**

```bash
npm run dev
```

Open browser — confirm the game loads and both modes are playable end-to-end.

- [ ] **Step 7: Commit**

```bash
git add src/components/screens/ScoreRevealScreen.jsx \
        tests/components/screens/ScoreRevealScreen.spec.jsx \
        src/App.jsx
git commit -m "feat: extract ScoreRevealScreen with tests; complete test suite"
```
