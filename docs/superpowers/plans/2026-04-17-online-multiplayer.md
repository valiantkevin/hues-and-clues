# Online Multiplayer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add room-based real-time online multiplayer using Socket.io, supporting both AI-clues and Players-give-clues modes with simultaneous play.

**Architecture:** Socket.io server runs on port 3002 alongside the existing Hono HTTP API on port 3001. Server is source of truth for game state; secret colors are server-generated; scoring reuses existing `calcPoints` logic duplicated server-side. Clients connect via a `useSocket` hook and the existing board/grid components are reused inside `OnlineGame`.

**Tech Stack:** socket.io (server), socket.io-client (React), Vitest (tests), existing Hono + React + Vite stack.

---

## File Map

**Create:**
- `server/gameState.js` — grid constants + `calcPoints` + `pickRandomCell` (duplicated from src, server can't import client code)
- `server/roomManager.js` — room CRUD, player tracking, session tokens, 15s reconnect timers
- `server/gameServer.js` — `attachGameHandlers(io)`: all Socket.io event handlers
- `server/__tests__/gameState.test.js`
- `server/__tests__/roomManager.test.js`
- `src/components/OnlineRoot.jsx` — calls `useSocket()` once; renders OnlineLobby or OnlineGame based on phase; passes socket state/actions as props (avoids double-socket bug)
- `server/__tests__/gameServer.test.js`
- `src/hooks/useSocket.js` — Socket.io client hook
- `src/__tests__/useSocket.test.js`
- `src/components/OnlineLobby.jsx` — create/join room screen
- `src/components/OnlineGame.jsx` — online game wrapper

**Modify:**
- `server/package.json` — add `socket.io`
- `server/index.js` — start game server on port 3002
- `package.json` — add `socket.io-client`
- `vite.config.js` — proxy `/socket.io` to port 3002
- `src/App.jsx` — add online entry point
- `src/components/screens/SetupScreen.jsx` — add Online button, remove "coming soon"

---

### Task 1: Install dependencies and update Vite proxy

**Files:**
- Modify: `server/package.json`
- Modify: `package.json`
- Modify: `vite.config.js`

- [ ] **Step 1: Install socket.io on the server**

```bash
cd server && npm install socket.io
```

Expected output: `added N packages`

- [ ] **Step 2: Install socket.io-client in the root package**

```bash
cd .. && npm install socket.io-client
```

- [ ] **Step 3: Add Socket.io proxy to Vite config**

Full replacement of `vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
      '/socket.io': {
        target: 'http://localhost:3002',
        ws: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.{js,jsx}'],
  },
})
```

- [ ] **Step 4: Commit**

```bash
git add server/package.json server/package-lock.json package.json package-lock.json vite.config.js
git commit -m "feat: install socket.io and configure Vite proxy"
```

---

### Task 2: server/gameState.js — Pure game logic

**Files:**
- Create: `server/gameState.js`
- Create: `server/__tests__/gameState.test.js`

- [ ] **Step 1: Write the failing tests**

```js
// server/__tests__/gameState.test.js
import { describe, it, expect } from 'vitest';
import { GRID, calcPoints, pickRandomCell, MAX_ROUNDS } from '../gameState.js';

describe('GRID', () => {
  it('has 100 cells', () => {
    expect(GRID).toHaveLength(100);
  });

  it('each cell has id, hue, sat, light', () => {
    GRID.forEach(cell => {
      expect(cell).toHaveProperty('id');
      expect(cell).toHaveProperty('hue');
      expect(cell).toHaveProperty('sat');
      expect(cell).toHaveProperty('light');
    });
  });

  it('ids span 0–99 uniquely', () => {
    const ids = GRID.map(c => c.id);
    expect(new Set(ids).size).toBe(100);
    expect(Math.min(...ids)).toBe(0);
    expect(Math.max(...ids)).toBe(99);
  });
});

describe('calcPoints', () => {
  it('exact match returns 3', () => expect(calcPoints(0, 0)).toBe(3));
  it('distance 1 returns 2', () => expect(calcPoints(0, 1)).toBe(2));
  it('distance 4 returns 1', () => expect(calcPoints(0, 4)).toBe(1));
  it('distance 5 returns 0', () => expect(calcPoints(0, 5)).toBe(0));
});

describe('pickRandomCell', () => {
  it('returns a cell from GRID', () => {
    const cell = pickRandomCell();
    expect(GRID).toContainEqual(cell);
  });

  it('returns different cells across calls (statistical)', () => {
    const ids = new Set(Array.from({ length: 20 }, () => pickRandomCell().id));
    expect(ids.size).toBeGreaterThan(1);
  });
});

describe('MAX_ROUNDS', () => {
  it('is 5', () => expect(MAX_ROUNDS).toBe(5));
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:server
```

Expected: FAIL — `Cannot find module '../gameState.js'`

- [ ] **Step 3: Implement gameState.js**

```js
// server/gameState.js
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
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
npm run test:server
```

Expected: all gameState tests PASS

- [ ] **Step 5: Commit**

```bash
git add server/gameState.js server/__tests__/gameState.test.js
git commit -m "feat: add server-side game state logic"
```

---

### Task 3: server/roomManager.js — Room state

**Files:**
- Create: `server/roomManager.js`
- Create: `server/__tests__/roomManager.test.js`

- [ ] **Step 1: Write the failing tests**

```js
// server/__tests__/roomManager.test.js
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  createRoom, joinRoom, getRoom, getRoomBySocketId,
  markDisconnected, startDisconnectTimer, connectedPlayers, removeRoom,
} from '../roomManager.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createRoom', () => {
  it('returns a roomCode and sessionToken', () => {
    const result = createRoom('socket-1', 'Alice', 'ai');
    expect(result.roomCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(result.sessionToken).toBeTruthy();
  });

  it('creates a room retrievable by getRoom', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const room = getRoom(roomCode);
    expect(room).not.toBeNull();
    expect(room.mode).toBe('ai');
    expect(room.players).toHaveLength(1);
    expect(room.players[0].name).toBe('Alice');
  });

  it('host token matches first player token', () => {
    const { roomCode, sessionToken } = createRoom('socket-1', 'Alice', 'human');
    const room = getRoom(roomCode);
    expect(room.host).toBe(sessionToken);
  });
});

describe('joinRoom', () => {
  it('adds a second player', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const result = joinRoom('socket-2', roomCode, 'Bob', null);
    expect(result.error).toBeUndefined();
    expect(result.sessionToken).toBeTruthy();
    expect(result.players).toHaveLength(2);
  });

  it('returns error for unknown room code', () => {
    const result = joinRoom('socket-2', 'XXXXXX', 'Bob', null);
    expect(result.error).toBe('Room not found');
  });

  it('returns error for duplicate name', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const result = joinRoom('socket-2', roomCode, 'Alice', null);
    expect(result.error).toBe('Name already taken');
  });

  it('returns error when room is full (8 players)', () => {
    const { roomCode } = createRoom('socket-1', 'P1', 'ai');
    for (let i = 2; i <= 8; i++) {
      joinRoom(`socket-${i}`, roomCode, `P${i}`, null);
    }
    const result = joinRoom('socket-9', roomCode, 'P9', null);
    expect(result.error).toBe('Room is full');
  });

  it('reconnects a player by session token', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const { sessionToken } = joinRoom('socket-2', roomCode, 'Bob', null);
    markDisconnected(roomCode, 'socket-2');
    const result = joinRoom('socket-3', roomCode, 'Bob', sessionToken);
    expect(result.reconnected).toBe(true);
    expect(result.sessionToken).toBe(sessionToken);
  });
});

describe('markDisconnected', () => {
  it('marks player as disconnected and returns their token', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const token = markDisconnected(roomCode, 'socket-1');
    expect(token).toBeTruthy();
    const room = getRoom(roomCode);
    expect(room.players[0].connected).toBe(false);
  });

  it('returns null for unknown socket', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    expect(markDisconnected(roomCode, 'socket-999')).toBeNull();
  });
});

describe('startDisconnectTimer', () => {
  it('calls callback after 15 seconds', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const { sessionToken } = getRoom(roomCode).players[0];
    const cb = vi.fn();
    startDisconnectTimer(roomCode, sessionToken, cb);
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(15000);
    expect(cb).toHaveBeenCalledOnce();
  });

  it('cancels timer on reconnect', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    const { sessionToken } = getRoom(roomCode).players[0];
    const cb = vi.fn();
    startDisconnectTimer(roomCode, sessionToken, cb);
    joinRoom('socket-2', roomCode, 'Alice', sessionToken); // reconnect
    vi.advanceTimersByTime(15000);
    expect(cb).not.toHaveBeenCalled();
  });
});

describe('connectedPlayers', () => {
  it('returns only connected players', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    joinRoom('socket-2', roomCode, 'Bob', null);
    markDisconnected(roomCode, 'socket-1');
    const room = getRoom(roomCode);
    expect(connectedPlayers(room)).toHaveLength(1);
    expect(connectedPlayers(room)[0].name).toBe('Bob');
  });
});

describe('removeRoom', () => {
  it('deletes the room', () => {
    const { roomCode } = createRoom('socket-1', 'Alice', 'ai');
    removeRoom(roomCode);
    expect(getRoom(roomCode)).toBeNull();
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:server
```

Expected: FAIL — `Cannot find module '../roomManager.js'`

- [ ] **Step 3: Implement roomManager.js**

```js
// server/roomManager.js
const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function generateToken() {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

export function createRoom(socketId, playerName, mode) {
  const code = generateCode();
  const token = generateToken();
  rooms.set(code, {
    players: [{ socketId, sessionToken: token, name: playerName, connected: true, totalScore: 0 }],
    host: token,
    mode,
    gameState: null,
    reconnectTimers: new Map(),
  });
  return { roomCode: code, sessionToken: token };
}

export function joinRoom(socketId, roomCode, playerName, sessionToken) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Room not found' };

  if (sessionToken) {
    const existing = room.players.find(p => p.sessionToken === sessionToken);
    if (existing) {
      existing.socketId = socketId;
      existing.connected = true;
      const timer = room.reconnectTimers.get(sessionToken);
      if (timer) { clearTimeout(timer); room.reconnectTimers.delete(sessionToken); }
      return { reconnected: true, sessionToken, players: room.players };
    }
  }

  if (room.players.some(p => p.name === playerName)) return { error: 'Name already taken' };
  if (room.players.length >= 8) return { error: 'Room is full' };

  const token = generateToken();
  room.players.push({ socketId, sessionToken: token, name: playerName, connected: true, totalScore: 0 });
  return { sessionToken: token, players: room.players };
}

export function getRoom(roomCode) { return rooms.get(roomCode) ?? null; }

export function getRoomBySocketId(socketId) {
  for (const [code, room] of rooms) {
    if (room.players.some(p => p.socketId === socketId)) return { code, room };
  }
  return null;
}

export function markDisconnected(roomCode, socketId) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const player = room.players.find(p => p.socketId === socketId);
  if (!player) return null;
  player.connected = false;
  return player.sessionToken;
}

export function startDisconnectTimer(roomCode, sessionToken, onTimeout) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const timer = setTimeout(() => {
    room.reconnectTimers.delete(sessionToken);
    onTimeout();
  }, 15000);
  room.reconnectTimers.set(sessionToken, timer);
}

export function connectedPlayers(room) {
  return room.players.filter(p => p.connected);
}

export function removeRoom(roomCode) { rooms.delete(roomCode); }
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
npm run test:server
```

Expected: all roomManager tests PASS

- [ ] **Step 5: Commit**

```bash
git add server/roomManager.js server/__tests__/roomManager.test.js
git commit -m "feat: add room manager"
```

---

### Task 4: server/gameServer.js — Socket.io event handlers

**Files:**
- Create: `server/gameServer.js`
- Create: `server/__tests__/gameServer.test.js`

- [ ] **Step 1: Write the failing tests**

```js
// server/__tests__/gameServer.test.js
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { io as ioc } from 'socket.io-client';
import { attachGameHandlers } from '../gameServer.js';

// Mock fetch so AI clue calls don't hit the real API
vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ clue1: 'ocean', clue2: 'ember' }),
}));

let httpServer, io, clientUrl;

beforeEach(() => new Promise((resolve) => {
  httpServer = createServer();
  io = new Server(httpServer, { cors: { origin: '*' } });
  attachGameHandlers(io);
  httpServer.listen(0, () => {
    clientUrl = `http://localhost:${httpServer.address().port}`;
    resolve();
  });
}));

afterEach(() => new Promise((resolve) => {
  io.close(() => httpServer.close(resolve));
}));

function connect() {
  return new Promise((resolve) => {
    const s = ioc(clientUrl, { forceNew: true });
    s.on('connect', () => resolve(s));
  });
}

function once(socket, event) {
  return new Promise((resolve) => socket.once(event, resolve));
}

describe('create-room', () => {
  it('emits room-created with roomCode and sessionToken', async () => {
    const client = await connect();
    client.emit('create-room', { playerName: 'Alice', mode: 'ai' });
    const data = await once(client, 'room-created');
    expect(data.roomCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(data.sessionToken).toBeTruthy();
    client.disconnect();
  });
});

describe('join-room', () => {
  it('emits room-joined to joiner and player-joined to host', async () => {
    const host = await connect();
    host.emit('create-room', { playerName: 'Alice', mode: 'ai' });
    const { roomCode } = await once(host, 'room-created');

    const playerJoinedPromise = once(host, 'player-joined');

    const guest = await connect();
    guest.emit('join-room', { roomCode, playerName: 'Bob', sessionToken: null });
    const roomJoined = await once(guest, 'room-joined');
    const playerJoined = await playerJoinedPromise;

    expect(roomJoined.players).toHaveLength(2);
    expect(playerJoined.players).toHaveLength(2);
    host.disconnect(); guest.disconnect();
  });

  it('emits room-error for invalid code', async () => {
    const client = await connect();
    client.emit('join-room', { roomCode: 'XXXXXX', playerName: 'Bob', sessionToken: null });
    const err = await once(client, 'room-error');
    expect(err.message).toBe('Room not found');
    client.disconnect();
  });
});

describe('start-game (ai mode)', () => {
  it('emits game-started with secretColor and aiClues to all players', async () => {
    const host = await connect();
    host.emit('create-room', { playerName: 'Alice', mode: 'ai' });
    const { roomCode } = await once(host, 'room-created');

    const guest = await connect();
    guest.emit('join-room', { roomCode, playerName: 'Bob', sessionToken: null });
    await once(guest, 'room-joined');

    const guestGameStarted = once(guest, 'game-started');
    host.emit('start-game');
    const hostGameStarted = await once(host, 'game-started');
    const guestData = await guestGameStarted;

    expect(hostGameStarted.secretColor).toHaveProperty('id');
    expect(hostGameStarted.aiClues).toEqual({ clue1: 'ocean', clue2: 'ember' });
    expect(guestData.round).toBe(1);
    host.disconnect(); guest.disconnect();
  });
});

describe('submit-guess + round scoring', () => {
  it('emits round-scored after all players guess', async () => {
    const host = await connect();
    host.emit('create-room', { playerName: 'Alice', mode: 'ai' });
    const { roomCode } = await once(host, 'room-created');

    const guest = await connect();
    guest.emit('join-room', { roomCode, playerName: 'Bob', sessionToken: null });
    await once(guest, 'room-joined');

    host.emit('start-game');
    await once(host, 'game-started');
    await once(guest, 'game-started');

    const scored = once(host, 'round-scored');
    host.emit('submit-guess', { cellId: 5 });
    guest.emit('submit-guess', { cellId: 10 });

    const result = await scored;
    expect(result.scores).toHaveLength(2);
    expect(result.targetId).toBeGreaterThanOrEqual(0);
    host.disconnect(); guest.disconnect();
  });
});

describe('submit-clue (human mode)', () => {
  it('emits clues-broadcast after all players submit clues', async () => {
    const host = await connect();
    host.emit('create-room', { playerName: 'Alice', mode: 'human' });
    const { roomCode } = await once(host, 'room-created');

    const guest = await connect();
    guest.emit('join-room', { roomCode, playerName: 'Bob', sessionToken: null });
    await once(guest, 'room-joined');

    host.emit('start-game');
    await once(host, 'game-started');
    await once(guest, 'game-started');

    const broadcast = once(host, 'clues-broadcast');
    host.emit('submit-clue', { clue: 'ocean' });
    guest.emit('submit-clue', { clue: 'ember' });

    const result = await broadcast;
    expect(result.clues).toHaveLength(2);
    host.disconnect(); guest.disconnect();
  });
});

describe('disconnect handling', () => {
  it('emits player-disconnected when a player drops', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const host = await connect();
    host.emit('create-room', { playerName: 'Alice', mode: 'ai' });
    const { roomCode } = await once(host, 'room-created');

    const guest = await connect();
    guest.emit('join-room', { roomCode, playerName: 'Bob', sessionToken: null });
    await once(guest, 'room-joined');

    const disconnected = once(host, 'player-disconnected');
    guest.disconnect();
    const data = await disconnected;
    expect(data.playerName).toBe('Bob');
    expect(data.timeoutSeconds).toBe(15);
    host.disconnect();
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
npm run test:server
```

Expected: FAIL — `Cannot find module '../gameServer.js'`

- [ ] **Step 3: Implement gameServer.js**

```js
// server/gameServer.js
import {
  createRoom, joinRoom, getRoom, getRoomBySocketId,
  markDisconnected, startDisconnectTimer, connectedPlayers, removeRoom,
} from './roomManager.js';
import { pickRandomCell, calcPoints, MAX_ROUNDS } from './gameState.js';

const API_BASE = process.env.API_URL || 'http://localhost:3001';

export function attachGameHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('create-room', ({ playerName, mode }) => {
      const { roomCode, sessionToken } = createRoom(socket.id, playerName, mode);
      socket.join(roomCode);
      socket.emit('room-created', { roomCode, sessionToken, myName: playerName });
    });

    socket.on('join-room', ({ roomCode, playerName, sessionToken }) => {
      const result = joinRoom(socket.id, roomCode, playerName, sessionToken);
      if (result.error) { socket.emit('room-error', { message: result.error }); return; }

      socket.join(roomCode);
      const room = getRoom(roomCode);
      const playerList = serializePlayers(room);

      if (result.reconnected) {
        socket.emit('room-joined', { players: playerList, sessionToken: result.sessionToken, myName: playerName });
        socket.to(roomCode).emit('player-reconnected', { playerName });
        if (room.gameState) socket.emit('game-state-sync', serializeGameState(room));
      } else {
        socket.emit('room-joined', { players: playerList, sessionToken: result.sessionToken, myName: playerName });
        io.to(roomCode).emit('player-joined', { players: playerList });
      }
    });

    socket.on('start-game', async () => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player || player.sessionToken !== room.host) return;
      await startRound(io, roomCode, room, 1);
    });

    socket.on('submit-clue', ({ clue }) => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      if (!room.gameState || room.gameState.phase !== 'clue') return;
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      room.gameState.clues.set(player.sessionToken, clue);
      if (room.gameState.clues.size >= connectedPlayers(room).length) {
        broadcastClues(io, roomCode, room);
      }
    });

    socket.on('submit-guess', ({ cellId }) => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      if (!room.gameState || room.gameState.phase !== 'guess') return;
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      room.gameState.guesses.set(player.sessionToken, cellId);
      if (room.gameState.guesses.size >= connectedPlayers(room).length) {
        scoreRound(io, roomCode, room);
      }
    });

    socket.on('next-round', () => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player || player.sessionToken !== room.host) return;
      if (room.gameState.round >= MAX_ROUNDS) {
        io.to(roomCode).emit('game-over', { finalScores: serializeScores(room) });
        room.gameState = null;
      } else {
        startRound(io, roomCode, room, room.gameState.round + 1);
      }
    });

    socket.on('disconnect', () => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      const sessionToken = markDisconnected(roomCode, socket.id);
      if (!sessionToken) return;
      const player = room.players.find(p => p.sessionToken === sessionToken);
      io.to(roomCode).emit('player-disconnected', { playerName: player.name, timeoutSeconds: 15 });

      const isHost = sessionToken === room.host;

      startDisconnectTimer(roomCode, sessionToken, () => {
        io.to(roomCode).emit('player-dropped', { playerName: player.name });
        if (isHost && room.gameState) {
          io.to(roomCode).emit('game-over', { finalScores: serializeScores(room), reason: 'Host disconnected' });
          room.gameState = null;
          return;
        }
        if (room.gameState?.phase === 'clue' && room.gameState.clues.size >= connectedPlayers(room).length) {
          broadcastClues(io, roomCode, room);
        }
        if (room.gameState?.phase === 'guess' && room.gameState.guesses.size >= connectedPlayers(room).length) {
          scoreRound(io, roomCode, room);
        }
        if (connectedPlayers(room).length === 0) removeRoom(roomCode);
      });
    });
  });
}

async function startRound(io, roomCode, room, roundNumber) {
  const cell = pickRandomCell();
  room.gameState = {
    phase: room.mode === 'ai' ? 'guess' : 'clue',
    round: roundNumber,
    targetCell: cell,
    clues: new Map(),
    guesses: new Map(),
    aiClues: null,
    cluePhaseTimer: null,
    guessPhaseTimer: null,
  };

  if (room.mode === 'ai') {
    const res = await fetch(`${API_BASE}/api/ai/clues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hue: cell.hue, sat: cell.sat, light: cell.light }),
    });
    room.gameState.aiClues = await res.json();
    io.to(roomCode).emit('game-started', {
      round: roundNumber,
      secretColor: cell,
      mode: room.mode,
      aiClues: room.gameState.aiClues,
    });
    startGuessTimer(io, roomCode, room);
  } else {
    io.to(roomCode).emit('game-started', { round: roundNumber, secretColor: cell, mode: room.mode });
    startClueTimer(io, roomCode, room);
  }
}

function startClueTimer(io, roomCode, room) {
  room.gameState.cluePhaseTimer = setTimeout(() => broadcastClues(io, roomCode, room), 60000);
}

function broadcastClues(io, roomCode, room) {
  clearTimeout(room.gameState.cluePhaseTimer);
  room.gameState.cluePhaseTimer = null;
  const clues = room.players
    .filter(p => room.gameState.clues.has(p.sessionToken))
    .map(p => ({ playerName: p.name, clue: room.gameState.clues.get(p.sessionToken) }));
  room.gameState.phase = 'guess';
  io.to(roomCode).emit('clues-broadcast', { clues });
  startGuessTimer(io, roomCode, room);
}

function startGuessTimer(io, roomCode, room) {
  room.gameState.guessPhaseTimer = setTimeout(() => scoreRound(io, roomCode, room), 60000);
}

function scoreRound(io, roomCode, room) {
  clearTimeout(room.gameState.guessPhaseTimer);
  room.gameState.guessPhaseTimer = null;
  const targetId = room.gameState.targetCell.id;
  room.players.forEach(p => {
    const cellId = room.gameState.guesses.get(p.sessionToken);
    p.totalScore = (p.totalScore ?? 0) + (cellId !== undefined ? calcPoints(cellId, targetId) : 0);
  });
  const scores = room.players.map(p => ({
    playerName: p.name,
    roundPoints: room.gameState.guesses.has(p.sessionToken)
      ? calcPoints(room.gameState.guesses.get(p.sessionToken), targetId) : 0,
    totalScore: p.totalScore,
    guessId: room.gameState.guesses.get(p.sessionToken) ?? null,
  }));
  room.gameState.phase = 'reveal';
  io.to(roomCode).emit('round-scored', {
    scores,
    targetId,
    round: room.gameState.round,
    isLastRound: room.gameState.round >= MAX_ROUNDS,
  });
}

function serializePlayers(room) {
  return room.players.map(p => ({
    name: p.name,
    connected: p.connected,
    isHost: p.sessionToken === room.host,
  }));
}

function serializeScores(room) {
  return room.players.map(p => ({ playerName: p.name, totalScore: p.totalScore ?? 0 }));
}

function serializeGameState(room) {
  const gs = room.gameState;
  if (!gs) return null;
  return {
    phase: gs.phase,
    round: gs.round,
    secretColor: gs.targetCell,
    mode: room.mode,
    aiClues: gs.aiClues,
    clues: gs.phase !== 'clue'
      ? room.players.filter(p => gs.clues.has(p.sessionToken)).map(p => ({ playerName: p.name, clue: gs.clues.get(p.sessionToken) }))
      : [],
    scores: gs.phase === 'reveal'
      ? room.players.map(p => ({ playerName: p.name, totalScore: p.totalScore ?? 0, guessId: gs.guesses.get(p.sessionToken) ?? null }))
      : [],
    targetId: gs.phase === 'reveal' ? gs.targetCell.id : null,
    isLastRound: gs.round >= MAX_ROUNDS,
  };
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
npm run test:server
```

Expected: all gameServer tests PASS

- [ ] **Step 5: Commit**

```bash
git add server/gameServer.js server/__tests__/gameServer.test.js
git commit -m "feat: add Socket.io game server"
```

---

### Task 5: Wire game server in server/index.js

**Files:**
- Modify: `server/index.js`

- [ ] **Step 1: Update index.js to start the Socket.io server**

Full replacement of `server/index.js`:

```js
import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Server } from 'socket.io';
import app from './app.js';
import { attachGameHandlers } from './gameServer.js';

serve({ fetch: app.fetch, port: 3001 }, () =>
  console.log('API server running on http://localhost:3001'),
);

const io = new Server(3002, {
  cors: { origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173' },
});
attachGameHandlers(io);
console.log('Game server running on http://localhost:3002');
```

- [ ] **Step 2: Start the server manually and confirm both ports**

```bash
cd server && node index.js
```

Expected output:
```
API server running on http://localhost:3001
Game server running on http://localhost:3002
```

Stop with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add server/index.js
git commit -m "feat: start Socket.io game server alongside Hono API"
```

---

### Task 6: src/hooks/useSocket.js — Client socket hook

**Files:**
- Create: `src/hooks/useSocket.js`
- Create: `src/__tests__/useSocket.test.js`

- [ ] **Step 1: Write the failing tests**

```js
// src/__tests__/useSocket.test.js
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// socket.io-client mock
const mockSocket = {
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
  disconnect: vi.fn(),
};
const mockIo = vi.fn(() => mockSocket);
vi.mock('socket.io-client', () => ({ io: mockIo }));

import { useSocket } from '../hooks/useSocket.js';

function getHandler(event) {
  const call = mockSocket.on.mock.calls.find(([e]) => e === event);
  return call?.[1];
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useSocket', () => {
  it('connects to socket on mount', () => {
    renderHook(() => useSocket());
    expect(mockIo).toHaveBeenCalledOnce();
  });

  it('disconnects on unmount', () => {
    const { unmount } = renderHook(() => useSocket());
    unmount();
    expect(mockSocket.disconnect).toHaveBeenCalledOnce();
  });

  it('room-created sets roomCode and sessionToken', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('room-created')({ roomCode: 'ABC123', sessionToken: 'tok1' }));
    expect(result.current.roomCode).toBe('ABC123');
  });

  it('player-joined updates players list', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('player-joined')({ players: [{ name: 'Alice', connected: true, isHost: true }, { name: 'Bob', connected: true, isHost: false }] }));
    expect(result.current.players).toHaveLength(2);
  });

  it('game-started sets secretColor and phase to guess (ai mode)', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('game-started')({ round: 1, secretColor: { id: 5, hue: 180, sat: 78, light: 50 }, mode: 'ai', aiClues: { clue1: 'ocean', clue2: 'ember' } }));
    expect(result.current.secretColor).toEqual({ id: 5, hue: 180, sat: 78, light: 50 });
    expect(result.current.phase).toBe('guess');
    expect(result.current.aiClues).toEqual({ clue1: 'ocean', clue2: 'ember' });
  });

  it('game-started sets phase to clue (human mode)', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('game-started')({ round: 1, secretColor: { id: 5, hue: 180, sat: 78, light: 50 }, mode: 'human' }));
    expect(result.current.phase).toBe('clue');
  });

  it('clues-broadcast sets clues and phase to guess', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('clues-broadcast')({ clues: [{ playerName: 'Alice', clue: 'ocean' }] }));
    expect(result.current.clues).toHaveLength(1);
    expect(result.current.phase).toBe('guess');
  });

  it('round-scored sets scores and phase to round-summary', () => {
    const { result } = renderHook(() => useSocket());
    act(() => getHandler('round-scored')({ scores: [], targetId: 5, round: 1, isLastRound: false }));
    expect(result.current.phase).toBe('round-summary');
    expect(result.current.targetId).toBe(5);
  });

  it('createRoom emits create-room event', () => {
    const { result } = renderHook(() => useSocket());
    act(() => result.current.createRoom('Alice', 'ai'));
    expect(mockSocket.emit).toHaveBeenCalledWith('create-room', { playerName: 'Alice', mode: 'ai' });
  });

  it('submitGuess emits submit-guess event', () => {
    const { result } = renderHook(() => useSocket());
    act(() => result.current.submitGuess(42));
    expect(mockSocket.emit).toHaveBeenCalledWith('submit-guess', { cellId: 42 });
  });
});
```

- [ ] **Step 2: Install @testing-library/react for the hook test**

```bash
npm install --save-dev @testing-library/react
```

- [ ] **Step 3: Run to confirm failure**

```bash
npm run test:unit
```

Expected: FAIL — `Cannot find module '../hooks/useSocket.js'`

- [ ] **Step 4: Implement useSocket.js**

```js
// src/hooks/useSocket.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

export function useSocket() {
  const socketRef = useRef(null);
  const [roomCode, setRoomCode]           = useState(null);
  const [mySessionToken, setMySessionToken] = useState(() =>
    typeof localStorage !== 'undefined' ? localStorage.getItem('hac-session') : null
  );
  const [myName, setMyName]               = useState(null);
  const [players, setPlayers]             = useState([]);
  const [phase, setPhase]                 = useState('lobby');
  const [secretColor, setSecretColor]     = useState(null);
  const [round, setRound]                 = useState(0);
  const [clues, setClues]                 = useState([]);
  const [scores, setScores]               = useState([]);
  const [targetId, setTargetId]           = useState(null);
  const [mode, setMode]                   = useState(null);
  const [aiClues, setAiClues]             = useState(null);
  const [disconnectInfo, setDisconnectInfo] = useState(null);
  const [error, setError]                 = useState(null);
  const [isLastRound, setIsLastRound]     = useState(false);

  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on('room-created', ({ roomCode, sessionToken, myName }) => {
      setRoomCode(roomCode);
      setMySessionToken(sessionToken);
      setMyName(myName);
      localStorage.setItem('hac-session', sessionToken);
    });

    socket.on('room-joined', ({ players, sessionToken, myName }) => {
      setPlayers(players);
      setMySessionToken(sessionToken);
      setMyName(myName);
      localStorage.setItem('hac-session', sessionToken);
    });

    socket.on('room-error', ({ message }) => setError(message));

    socket.on('player-joined', ({ players }) => setPlayers(players));

    socket.on('player-reconnected', ({ playerName }) => {
      setDisconnectInfo(null);
      setPlayers(p => p.map(pl => pl.name === playerName ? { ...pl, connected: true } : pl));
    });

    socket.on('player-disconnected', ({ playerName, timeoutSeconds }) =>
      setDisconnectInfo({ playerName, timeoutSeconds })
    );

    socket.on('player-dropped', ({ playerName }) => {
      setDisconnectInfo(null);
      setPlayers(p => p.filter(pl => pl.name !== playerName));
    });

    socket.on('game-started', ({ round, secretColor, mode, aiClues }) => {
      setRound(round);
      setSecretColor(secretColor);
      setMode(mode);
      setClues([]);
      setScores([]);
      setTargetId(null);
      setAiClues(aiClues ?? null);
      setPhase(mode === 'ai' ? 'guess' : 'clue');
    });

    socket.on('clues-broadcast', ({ clues }) => {
      setClues(clues);
      setPhase('guess');
    });

    socket.on('round-scored', ({ scores, targetId, round, isLastRound }) => {
      setScores(scores);
      setTargetId(targetId);
      setIsLastRound(isLastRound);
      setPhase('round-summary');
    });

    socket.on('game-over', ({ finalScores }) => {
      setScores(finalScores);
      setPhase('game-over');
    });

    socket.on('game-state-sync', (state) => {
      setPhase(state.phase);
      setRound(state.round);
      setSecretColor(state.secretColor);
      setMode(state.mode);
      setAiClues(state.aiClues);
      setClues(state.clues || []);
      if (state.phase === 'reveal') {
        setScores(state.scores);
        setTargetId(state.targetId);
        setIsLastRound(state.isLastRound);
      }
    });

    return () => socket.disconnect();
  }, []);

  const createRoom  = useCallback((playerName, mode) => socketRef.current?.emit('create-room', { playerName, mode }), []);
  const joinRoom    = useCallback((roomCode, playerName) => {
    const token = localStorage.getItem('hac-session');
    socketRef.current?.emit('join-room', { roomCode, playerName, sessionToken: token });
  }, []);
  const startGame   = useCallback(() => socketRef.current?.emit('start-game'), []);
  const submitClue  = useCallback((clue) => socketRef.current?.emit('submit-clue', { clue }), []);
  const submitGuess = useCallback((cellId) => socketRef.current?.emit('submit-guess', { cellId }), []);
  const nextRound   = useCallback(() => socketRef.current?.emit('next-round'), []);

  const myPlayerIndex = myName ? players.findIndex(p => p.name === myName) : 0;
  const amIHost = myName ? players.find(p => p.name === myName)?.isHost ?? false : false;

  return {
    roomCode, players, phase, secretColor, round, clues, scores,
    targetId, mode, aiClues, disconnectInfo, error, isLastRound,
    myName, myPlayerIndex: myPlayerIndex === -1 ? 0 : myPlayerIndex,
    amIHost,
    createRoom, joinRoom, startGame, submitClue, submitGuess, nextRound,
  };
}
```

- [ ] **Step 5: Run tests to confirm pass**

```bash
npm run test:unit
```

Expected: all useSocket tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useSocket.js src/__tests__/useSocket.test.js package.json package-lock.json
git commit -m "feat: add useSocket client hook"
```

---

### Task 7: src/components/OnlineLobby.jsx

**Files:**
- Create: `src/components/OnlineLobby.jsx`

- [ ] **Step 1: Implement OnlineLobby.jsx**

```jsx
// src/components/OnlineLobby.jsx
import { useState } from 'react';
import { T, ALL_COLORS, btn, inputSt } from '../utils';
import PlayerDot from './PlayerDot';

const HUMAN_COLOR = '#7c5cbf';

// Props come from OnlineRoot (which holds the single useSocket() call)
export default function OnlineLobby({ onBack, socket }) {
  const {
    roomCode, players, phase, error, amIHost,
    createRoom, joinRoom, startGame,
  } = socket;

  const [screen, setScreen]         = useState('home');   // 'home' | 'create' | 'join'
  const [name, setName]             = useState('');
  const [codeInput, setCodeInput]   = useState('');
  const [selectedMode, setMode]     = useState('ai');
  const [nameError, setNameError]   = useState('');

  const inLobby = !!roomCode;
  const myPlayer = players[0];
  const canStart = amIHost && players.filter(p => p.connected).length >= 2;

  if (phase !== 'lobby') return null; // OnlineGame takes over

  if (inLobby) {
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:20, width:'100%', maxWidth:440 }}>
        <div style={{ background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:16, padding:'24px 28px', width:'100%' }}>
          <div style={{ fontSize:'0.62rem', color:T.faint, textTransform:'uppercase', letterSpacing:'0.15em', fontFamily:T.sans, marginBottom:8 }}>Room Code</div>
          <div style={{ fontFamily:T.serif, fontSize:'2.4rem', letterSpacing:'0.15em', color:T.text, marginBottom:4 }}>{roomCode}</div>
          <div style={{ fontSize:'0.7rem', color:T.muted, fontFamily:T.sans }}>Share this code with friends</div>
        </div>

        <div style={{ background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:16, padding:'20px 28px', width:'100%' }}>
          <div style={{ fontSize:'0.62rem', color:T.faint, textTransform:'uppercase', letterSpacing:'0.15em', fontFamily:T.sans, marginBottom:12 }}>Players ({players.length}/8)</div>
          {players.map((p, i) => (
            <div key={p.name} style={{ display:'flex', alignItems:'center', gap:10, padding:'6px 0', opacity: p.connected ? 1 : 0.4 }}>
              <PlayerDot color={ALL_COLORS[i]} size={8} />
              <span style={{ fontFamily:T.sans, fontSize:'0.85rem', color:T.text }}>{p.name}</span>
              {p.isHost && <span style={{ fontSize:'0.6rem', color:T.faint, fontFamily:T.sans, letterSpacing:'0.08em' }}>HOST</span>}
              {!p.connected && <span style={{ fontSize:'0.6rem', color:'#e67e22', fontFamily:T.sans }}>reconnecting…</span>}
            </div>
          ))}
        </div>

        {error && <div style={{ color:'#c0392b', fontSize:'0.8rem', fontFamily:T.sans }}>{error}</div>}

        {amIHost && (
          <button
            onClick={startGame}
            disabled={!canStart}
            style={{ ...btn(T.accent, true), width:'100%', opacity: canStart ? 1 : 0.35 }}
          >
            {canStart ? 'Start Game →' : `Waiting for players… (${players.length}/2 min)`}
          </button>
        )}
        {!amIHost && (
          <div style={{ fontSize:'0.75rem', color:T.muted, fontFamily:T.sans, textAlign:'center' }}>
            Waiting for the host to start…
          </div>
        )}

        <button onClick={onBack} style={{ background:'none', border:'none', cursor:'pointer', color:T.faint, fontSize:'0.75rem', fontFamily:T.sans }}>← Leave Room</button>
      </div>
    );
  }

  if (screen === 'home') {
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, width:'100%', maxWidth:440 }}>
        <button onClick={() => setScreen('create')} style={{ ...btn(T.accent, true), width:'100%' }}>Create Room</button>
        <button onClick={() => setScreen('join')}   style={{ ...btn(HUMAN_COLOR, true), width:'100%' }}>Join Room</button>
        <button onClick={onBack} style={{ background:'none', border:'none', cursor:'pointer', color:T.faint, fontSize:'0.75rem', fontFamily:T.sans }}>← Back</button>
      </div>
    );
  }

  if (screen === 'create') {
    const handleCreate = () => {
      if (name.trim().length < 2) { setNameError('Name must be at least 2 characters'); return; }
      createRoom(name.trim(), selectedMode);
    };
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, width:'100%', maxWidth:440 }}>
        <input
          value={name}
          onChange={e => { setName(e.target.value); setNameError(''); }}
          placeholder="Your name"
          maxLength={16}
          style={{ ...inputSt, width:'100%' }}
        />
        {nameError && <div style={{ color:'#c0392b', fontSize:'0.75rem', fontFamily:T.sans }}>{nameError}</div>}

        <div style={{ width:'100%' }}>
          <div style={{ fontSize:'0.62rem', color:T.faint, textTransform:'uppercase', letterSpacing:'0.15em', fontFamily:T.sans, marginBottom:8 }}>Mode</div>
          <div style={{ display:'flex', gap:10 }}>
            {[{ key:'ai', label:'AI gives clues', color:T.accent }, { key:'human', label:'Players give clues', color:HUMAN_COLOR }].map(({ key, label, color }) => (
              <button key={key} onClick={() => setMode(key)} style={{
                flex:1, padding:'12px', borderRadius:10, cursor:'pointer',
                background: selectedMode === key ? color : T.surface,
                border:`2px solid ${selectedMode === key ? color : T.border}`,
                fontFamily:T.sans, fontSize:'0.75rem',
                color: selectedMode === key ? T.surface : T.text,
              }}>{label}</button>
            ))}
          </div>
        </div>

        <button onClick={handleCreate} style={{ ...btn(T.accent, true), width:'100%' }}>Create Room →</button>
        {error && <div style={{ color:'#c0392b', fontSize:'0.8rem', fontFamily:T.sans }}>{error}</div>}
        <button onClick={() => setScreen('home')} style={{ background:'none', border:'none', cursor:'pointer', color:T.faint, fontSize:'0.75rem', fontFamily:T.sans }}>← Back</button>
      </div>
    );
  }

  // screen === 'join'
  const handleJoin = () => {
    if (name.trim().length < 2) { setNameError('Name must be at least 2 characters'); return; }
    if (codeInput.trim().length !== 6) { setNameError('Enter the 6-character room code'); return; }
    joinRoom(codeInput.trim().toUpperCase(), name.trim());
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, width:'100%', maxWidth:440 }}>
      <input
        value={name}
        onChange={e => { setName(e.target.value); setNameError(''); }}
        placeholder="Your name"
        maxLength={16}
        style={{ ...inputSt, width:'100%' }}
      />
      <input
        value={codeInput}
        onChange={e => { setCodeInput(e.target.value.toUpperCase()); setNameError(''); }}
        placeholder="Room code (e.g. ABC123)"
        maxLength={6}
        style={{ ...inputSt, width:'100%', letterSpacing:'0.2em' }}
      />
      {nameError && <div style={{ color:'#c0392b', fontSize:'0.75rem', fontFamily:T.sans }}>{nameError}</div>}
      {error && <div style={{ color:'#c0392b', fontSize:'0.8rem', fontFamily:T.sans }}>{error}</div>}
      <button onClick={handleJoin} style={{ ...btn(HUMAN_COLOR, true), width:'100%' }}>Join Room →</button>
      <button onClick={() => setScreen('home')} style={{ background:'none', border:'none', cursor:'pointer', color:T.faint, fontSize:'0.75rem', fontFamily:T.sans }}>← Back</button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/OnlineLobby.jsx
git commit -m "feat: add online lobby component"
```

---

### Task 8: src/components/OnlineGame.jsx

**Files:**
- Create: `src/components/OnlineGame.jsx`

- [ ] **Step 1: Implement OnlineGame.jsx**

```jsx
// src/components/OnlineGame.jsx
import { useState } from 'react';
import { T, ALL_COLORS, btn } from '../utils';
import ColorGrid  from './ColorGrid';
import ClueTag    from './ClueTag';
import ScoreBar   from './ScoreBar';
import ScoreBlock from './ScoreBlock';
import Legend     from './Legend';

// Props come from OnlineRoot (which holds the single useSocket() call)
export default function OnlineGame({ onBack, socket }) {
  const {
    players, phase, secretColor, round,
    clues, scores, targetId, mode, aiClues,
    disconnectInfo, isLastRound, amIHost,
    myPlayerIndex,
    submitClue, submitGuess, nextRound,
  } = socket;

  const [hovered, setHovered]       = useState(null);
  const [myGuess, setMyGuess]       = useState(null);
  const [clueInput, setClueInput]   = useState('');
  const [clueError, setClueError]   = useState('');
  const [clueSubmitted, setClueSubmitted] = useState(false);

  const names  = players.map(p => p.name);
  const colors = players.map((_, i) => ALL_COLORS[i]);

  const myIndex = myPlayerIndex;

  const totalScoresByName = Object.fromEntries(scores.map(s => [s.playerName, s.totalScore ?? 0]));
  const scoreArray = names.map(n => totalScoresByName[n] ?? 0);

  const getOverlay = (id) => {
    const o = [];
    if (phase === 'round-summary' && id === targetId) o.push('target');
    if (phase === 'round-summary') {
      scores.forEach((s, i) => { if (s.guessId === id) o.push(`p${i}`); });
    }
    if (myGuess === id) o.push(`p${myIndex}`);
    return [...new Set(o)];
  };

  if (phase === 'lobby') return null; // OnlineLobby handles this

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', width:'100%' }}>
      {/* Disconnect banner */}
      {disconnectInfo && (
        <div style={{ background:'#e67e22', color:'#fff', padding:'8px 16px', borderRadius:8, marginBottom:12, fontFamily:T.sans, fontSize:'0.8rem' }}>
          Waiting for {disconnectInfo.playerName} to reconnect… ({disconnectInfo.timeoutSeconds}s)
        </div>
      )}

      <ScoreBar scores={scoreArray} names={names} colors={colors} round={round} />

      {/* Clue area */}
      <div style={{ minHeight:80, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:10, marginBottom:16, width:'100%', maxWidth:520, textAlign:'center' }}>

        {phase === 'clue' && (
          <>
            <div style={{ padding:'16px', background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:12, marginBottom:8 }}>
              <div style={{ fontSize:'0.62rem', color:T.faint, textTransform:'uppercase', letterSpacing:'0.15em', fontFamily:T.sans, marginBottom:6 }}>Secret Color</div>
              <div style={{ width:80, height:40, borderRadius:8, background: secretColor ? `hsl(${secretColor.hue},${secretColor.sat}%,${secretColor.light}%)` : '#ccc', margin:'0 auto' }} />
            </div>
            {clueSubmitted ? (
              <div style={{ color:T.muted, fontFamily:T.sans, fontSize:'0.8rem' }}>Clue submitted — waiting for others…</div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
                <input
                  value={clueInput}
                  onChange={e => { setClueInput(e.target.value); setClueError(''); }}
                  placeholder="One-word clue…"
                  maxLength={24}
                  style={{ padding:'10px 14px', border:`1.5px solid ${T.border}`, borderRadius:8, fontSize:'1rem', fontFamily:T.serif, fontStyle:'italic', outline:'none', textAlign:'center', background:T.surface, color:T.text }}
                />
                {clueError && <div style={{ color:'#c0392b', fontSize:'0.75rem', fontFamily:T.sans }}>{clueError}</div>}
                <button
                  onClick={async () => {
                    const word = clueInput.trim();
                    if (!word || word.includes(' ')) { setClueError('One word only'); return; }
                    // Validate via API before submitting
                    const res = await fetch('/api/ai/validate', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ word }) });
                    const v = await res.json();
                    if (!v.ok) { setClueError(v.reason || 'Invalid word'); return; }
                    submitClue(word);
                    setClueSubmitted(true);
                  }}
                  style={btn(T.accent)}
                >
                  Lock In Clue
                </button>
              </div>
            )}
          </>
        )}

        {phase === 'guess' && (
          <>
            {mode === 'ai' && aiClues && (
              <div style={{ display:'flex', gap:10, flexWrap:'wrap', justifyContent:'center' }}>
                <ClueTag label="Clue 1" word={aiClues.clue1} />
                <ClueTag label="Clue 2" word={aiClues.clue2} accent />
              </div>
            )}
            {mode === 'human' && clues.length > 0 && (
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', justifyContent:'center' }}>
                {clues.map((c, i) => <ClueTag key={i} label={c.playerName} word={c.clue} accent={i % 2 === 1} />)}
              </div>
            )}
            {myGuess !== null ? (
              <div style={{ color:T.muted, fontFamily:T.sans, fontSize:'0.8rem' }}>Guess placed — waiting for others…</div>
            ) : (
              <div style={{ color:T.muted, fontFamily:T.sans, fontSize:'0.8rem' }}>Click a cell to place your guess</div>
            )}
          </>
        )}

        {phase === 'round-summary' && (
          <div style={{ display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap' }}>
            {scores.map((s, i) => (
              <div key={s.playerName} style={{ textAlign:'center', maxWidth:100 }}>
                <ScoreBlock label={s.playerName} color={colors[i]} pts={s.roundPoints} />
              </div>
            ))}
          </div>
        )}

        {phase === 'game-over' && (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontFamily:T.serif, fontSize:'1.8rem', color:T.text, marginBottom:8 }}>Game Over!</div>
            <div style={{ display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap' }}>
              {scores.sort((a,b) => b.totalScore - a.totalScore).map((s, i) => (
                <div key={s.playerName} style={{ padding:'8px 14px', background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:8, textAlign:'center' }}>
                  <div style={{ fontFamily:T.sans, fontSize:'0.75rem', color:T.muted }}>{s.playerName}</div>
                  <div style={{ fontFamily:T.serif, fontSize:'1.6rem', color:T.text }}>{s.totalScore}</div>
                </div>
              ))}
            </div>
            <button onClick={onBack} style={{ ...btn(T.accent, true), marginTop:16 }}>Back to Menu</button>
          </div>
        )}
      </div>

      {phase !== 'game-over' && (
        <ColorGrid
          getOverlay={getOverlay}
          isClickable={phase === 'guess' && myGuess === null}
          hovered={hovered}
          setHovered={setHovered}
          onCell={(id) => {
            if (phase === 'guess' && myGuess === null) {
              setMyGuess(id);
              submitGuess(id);
            }
          }}
          playerColors={colors}
        />
      )}

      {phase === 'round-summary' && (
        <div style={{ marginTop:16, display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
          {amIHost ? (
            <button onClick={() => { setMyGuess(null); setClueInput(''); setClueSubmitted(false); nextRound(); }} style={btn(T.accent, true)}>
              {isLastRound ? 'See Final Results' : 'Next Round →'}
            </button>
          ) : (
            <div style={{ color:T.muted, fontFamily:T.sans, fontSize:'0.8rem' }}>Waiting for host to continue…</div>
          )}
        </div>
      )}

      {phase !== 'game-over' && <Legend />}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/OnlineGame.jsx
git commit -m "feat: add online game component"
```

---

### Task 9: Wire online mode in App.jsx and SetupScreen.jsx

**Files:**
- Create: `src/components/OnlineRoot.jsx`
- Modify: `src/App.jsx`
- Modify: `src/components/screens/SetupScreen.jsx`

- [ ] **Step 1: Create OnlineRoot.jsx — single socket owner**

`OnlineRoot` calls `useSocket()` once and conditionally renders `OnlineLobby` or `OnlineGame`, passing the socket state/actions as a `socket` prop to each. This avoids creating two separate socket connections.

```jsx
// src/components/OnlineRoot.jsx
import { useSocket } from '../hooks/useSocket';
import OnlineLobby from './OnlineLobby';
import OnlineGame  from './OnlineGame';

export default function OnlineRoot({ onBack }) {
  const socket = useSocket();
  const inGame = socket.phase !== 'lobby';
  return inGame
    ? <OnlineGame  onBack={onBack} socket={socket} />
    : <OnlineLobby onBack={onBack} socket={socket} />;
}
```

- [ ] **Step 2: Add online routing to App.jsx**

At the top of `src/App.jsx`, add this import after the existing imports:

```js
import OnlineRoot from './components/OnlineRoot';
```

Replace the root `App` function's `if (!game)` block and the return statement:

```jsx
export default function App() {
  const [game, setGame] = useState(null);

  const Header = ({ subtitle, onBack }) => (
    <div style={{ textAlign:"center", marginBottom:28, position:"relative", width:"100%", maxWidth:640 }}>
      {onBack && (
        <button onClick={onBack} style={{ position:"absolute", left:0, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:T.faint, fontSize:"1.1rem", padding:"4px 8px", fontFamily:T.sans }}>← Back</button>
      )}
      <h1 style={{ fontFamily:T.serif, fontSize:"clamp(2.2rem,6vw,3.4rem)", fontWeight:400, color:T.text, margin:0, lineHeight:1, letterSpacing:"0.01em" }}>
        Hues <span style={{ color:T.accent, fontStyle:"italic" }}>&</span> Clues
      </h1>
      <p style={{ color:T.faint, fontSize:"0.66rem", letterSpacing:"0.2em", margin:"8px 0 0", textTransform:"uppercase", fontFamily:T.sans }}>{subtitle}</p>
    </div>
  );

  const rootStyle = { minHeight:"100vh", background:T.bg, backgroundImage:"radial-gradient(circle, #c4a97018 1px, transparent 1px)", backgroundSize:"28px 28px", display:"flex", flexDirection:"column", alignItems:"center", padding:"28px 16px 48px", fontFamily:T.sans };

  if (!game) return (
    <div style={rootStyle}>
      <Header subtitle="A color deduction game" />
      <SetupScreen onStart={(mode, playerCount) => setGame({ mode, playerCount })} />
      <div style={{ marginTop:24, width:"100%", maxWidth:520, textAlign:"center" }}>
        <div style={{ height:1, background:T.border, marginBottom:20 }} />
        <button
          onClick={() => setGame({ mode: 'online' })}
          style={{ ...btn('#2d6a9f', true), width:"100%" }}
        >
          🌐 Play Online
        </button>
        <p style={{ margin:"8px 0 0", fontSize:"0.62rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.06em" }}>
          Join or create a room — up to 8 players
        </p>
      </div>
    </div>
  );

  if (game.mode === 'online') return (
    <div style={rootStyle}>
      <Header subtitle="Online Multiplayer" onBack={() => setGame(null)} />
      <OnlineRoot onBack={() => setGame(null)} />
    </div>
  );

  return (
    <div style={rootStyle}>
      <Header
        subtitle={game.mode==="ai" ? `AI clues · ${game.playerCount} player${game.playerCount>1?"s":""}` : `Players give clues · ${game.playerCount} player${game.playerCount>1?"s":""}`}
        onBack={() => setGame(null)}
      />
      {game.mode==="ai"
        ? <AIClueMode    playerCount={game.playerCount} onBack={() => setGame(null)} />
        : <HumanClueMode playerCount={game.playerCount} onBack={() => setGame(null)} />
      }
    </div>
  );
}
```

- [ ] **Step 3: Remove "online coming soon" from SetupScreen.jsx**

In `src/components/screens/SetupScreen.jsx`, find and remove this line:

```jsx
{key==="human" && <div style={{ fontFamily:T.sans, fontSize:"0.58rem", color:selected?"rgba(253,248,240,0.5)":T.faint, letterSpacing:"0.08em" }}>🌐 online coming soon</div>}
```

- [ ] **Step 4: Run all tests to confirm nothing broke**

```bash
npm run test:unit && npm run test:server
```

Expected: all tests PASS

- [ ] **Step 5: Run the full dev stack and smoke-test manually**

```bash
npm run dev:all
```

Open `http://localhost:5173` in two browser tabs. In tab 1, click "Play Online" → "Create Room" → enter a name → select mode → "Create Room →". Copy the room code. In tab 2, click "Play Online" → "Join Room" → enter name + code → "Join Room →". Back in tab 1, click "Start Game →".

Confirm: both tabs transition to the game, secret color appears, guesses can be placed, scores show after round.

- [ ] **Step 6: Commit**

```bash
git add src/components/OnlineRoot.jsx src/App.jsx src/components/screens/SetupScreen.jsx
git commit -m "feat: wire online multiplayer into App"
```
