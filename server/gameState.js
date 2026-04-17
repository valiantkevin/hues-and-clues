const COLS = 10;
const ROWS = 10;
export const MAX_ROUNDS = 5;

function buildGrid() {
  const cells = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      cells.push({
        id: r * COLS + c,
        hue: Math.round((c / COLS) * 360),
        sat: 78,
        light: Math.round(20 + (r / (ROWS - 1)) * 65),
      });
  return cells;
}

export const GRID = buildGrid();

export function calcPoints(guessId, targetId) {
  const dist = Math.abs(Math.floor(guessId / COLS) - Math.floor(targetId / COLS))
             + Math.abs(guessId % COLS - targetId % COLS);
  return dist === 0 ? 3 : dist <= 2 ? 2 : dist <= 4 ? 1 : 0;
}

export function pickRandomCell() {
  return GRID[Math.floor(Math.random() * GRID.length)];
}
