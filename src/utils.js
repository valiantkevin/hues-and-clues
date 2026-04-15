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
