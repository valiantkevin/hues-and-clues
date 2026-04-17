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
