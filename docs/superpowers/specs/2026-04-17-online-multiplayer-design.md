# Online Multiplayer — Design Spec

**Date:** 2026-04-17
**Scope:** Room-based online multiplayer using Socket.io
**Status:** Approved

---

## Goal

Add real-time online multiplayer so players on separate devices can join a shared room, see the same secret color, submit clues and guesses simultaneously, and be scored by the server — supporting both "AI gives clues" and "Players give clues" modes.

---

## Architecture

Socket.io runs on a **separate port** (3002) from the existing Hono HTTP API (3001). The HTTP API is unchanged — it continues handling AI clue generation, word validation, and judging. The Socket.io server handles all real-time concerns: room lifecycle, game state, player sync.

The server is the single source of truth. Secret colors are generated server-side and broadcast to all players. Scores are computed server-side using the same distance-based algorithm as pass-and-play.

### New server files

| File | Responsibility |
|------|---------------|
| `server/gameServer.js` | Socket.io server setup and event handlers |
| `server/roomManager.js` | Room creation, player tracking, reconnection timers |
| `server/gameState.js` | Round logic and scoring (server-side) |

### New client files

| File | Responsibility |
|------|---------------|
| `src/hooks/useSocket.js` | Socket.io connection, game state, action dispatchers |
| `src/components/OnlineLobby.jsx` | Create/join room screen |
| `src/components/OnlineGame.jsx` | Online game wrapper; reuses existing board/grid components |

---

## Room Lifecycle

1. Host opens "Online" mode → clicks "Create Room" → server generates a 6-character alphanumeric code (e.g. `XK7F2Q`) → host lands on a lobby screen showing the code and a player list
2. Other players enter the code → join the lobby → name appears on all screens
3. Host clicks "Start" (enabled at ≥2 players) → game begins
4. Server picks the secret color and broadcasts full initial game state to all players

**Room expiry:** room is destroyed when the last player leaves or the game ends.

**Max players:** 8

---

## Reconnection

Two scenarios, both with a **15-second timeout**:

**Before game starts (lobby):** if a player disconnects, their slot is held for 15 seconds. If they don't return they are removed from the player list. Host can still start with remaining players.

**Mid-game:** if a player disconnects, a visible countdown banner shows on all screens ("Waiting for [name]… 15s"). If they reconnect in time they resume from current state. If not, they are dropped and the round continues without them.

On reconnect, the server immediately sends the current game state to the returning socket. The client uses a **session token stored in `localStorage`** so the Socket.io server can match the new socket to the existing player record.

---

## Game Flow

Each round:

1. **Color reveal** — server picks a random HSL color, broadcasts it to all players along with the round number and mode
2. **Clue phase** *(Players give clues mode only)* — all players see the secret color and type one clue simultaneously. The phase ends when all connected players have submitted, or after a **60-second phase timer** from when the phase started — whichever comes first. Server then broadcasts all collected clues.
3. **Guess phase** — all players place their guess on the grid simultaneously under the same model (all submitted or 60-second timer). When the phase ends, server scores all guesses and broadcasts results.
4. **Round summary** — scores and leaderboard shown; host advances to next round (or game ends after a fixed number of rounds — same as pass-and-play).

*AI gives clues mode:* step 2 is replaced by the server calling `/api/ai/clues` and broadcasting the two clues directly. All other steps are identical.

---

## Scoring

Identical to pass-and-play: score = distance between the player's guessed cell and the secret color's cell on the grid, inverted (closer = higher score). Server computes this for all players simultaneously.

---

## Socket.io Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `create-room` | `{ playerName, mode }` | Host creates a room |
| `join-room` | `{ roomCode, playerName, sessionToken? }` | Player joins or reconnects |
| `start-game` | — | Host starts the game |
| `submit-clue` | `{ clue }` | Player submits their clue |
| `submit-guess` | `{ cellId }` | Player places their guess |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `room-created` | `{ roomCode, sessionToken }` | Room ready, token for reconnect |
| `room-joined` | `{ players, sessionToken }` | Joined successfully |
| `room-error` | `{ message }` | Invalid code, full room, etc. |
| `player-joined` | `{ players }` | Updated player list |
| `player-disconnected` | `{ playerName, timeoutSeconds }` | Reconnect countdown starts |
| `player-reconnected` | `{ playerName }` | Player returned |
| `player-dropped` | `{ playerName }` | Timeout expired, player removed |
| `game-started` | `{ round, secretColor, mode }` | Game begins |
| `clues-broadcast` | `{ clues }` | All clues collected |
| `round-scored` | `{ scores, leaderboard }` | Round results |
| `game-over` | `{ finalScores }` | Game ended |

---

## Client — `useSocket.js`

Single hook that owns the Socket.io connection. Exposes:

```js
const {
  roomCode, players, phase, secretColor, clues, scores, leaderboard,
  createRoom, joinRoom, startGame, submitClue, submitGuess,
} = useSocket();
```

`phase` drives the UI: `'lobby' | 'color-reveal' | 'clue' | 'guess' | 'round-summary' | 'game-over'`

Components read state from this hook and call its action functions instead of local state setters. The hook handles Socket.io reconnection transparently.

---

## Out of Scope

- Spectator mode
- Private/password-protected rooms
- Chat
- Persistent player accounts or stats
- More than 8 players
- Host migration (if host disconnects, game ends)
