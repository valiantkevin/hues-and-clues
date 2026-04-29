# Hues & Clues

A color deduction game where players give and guess clues about secret colors. Built with React + Vite on the frontend and Hono + Socket.io on the backend.

## Modes

**AI gives clues** — AI picks a secret color and gives two word clues. Players take turns guessing on a 10×10 color grid. Scored by Manhattan distance.

**Players give clues** — Each player writes a one-word clue about the secret color. The AI judges how close each clue lands on the grid.

**Online multiplayer** — Room-based real-time play via Socket.io. Host creates a room, shares the 6-character code, up to 8 players join. Both clue modes supported. Simultaneous play — everyone sees the secret color and submits at the same time.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite |
| API server | Hono (port 3001) |
| Game server | Socket.io (port 3002) |
| AI | Anthropic Claude API |
| Tests | Vitest |

## Project structure

```
src/
  components/       # UI components (ColorGrid, OnlineLobby, OnlineGame, …)
  hooks/
    useSocket.js    # Socket.io client hook
  utils.js          # Theme tokens, grid constants, scoring

server/
  gameState.js      # Grid + calcPoints + pickRandomCell
  roomManager.js    # Room CRUD, session tokens, 15s reconnect timers
  gameServer.js     # Socket.io event handlers
  app.js            # Hono HTTP routes (AI clues, validate, judge)
  index.js          # Starts both servers
  data/
    word-library.json  # Pre-computed AI responses for common color words
```

## Online multiplayer design

- Server is single source of truth — secret color generated server-side
- Session tokens (crypto-random) stored in localStorage for reconnect
- 15-second reconnect window before player is dropped
- 60-second phase timers for clue and guess submission
- Secret color suppressed in socket events during clue phase

## Dev setup

```bash
# Install deps
npm install
cd server && npm install && cd ..

# Copy env (add your Anthropic key)
cp server/.env.example server/.env

# Run everything
npm run dev:all
```

Open http://localhost:5173.

## Testing

```bash
npm run test:unit    # Client tests (Vitest)
npm run test:server  # Server tests (Vitest)
```

## Scoring

| Distance (Manhattan) | Points |
|----------------------|--------|
| 0 (exact) | 3 |
| ≤ 2 | 2 |
| ≤ 4 | 1 |
| > 4 | 0 |

5 rounds per game.
