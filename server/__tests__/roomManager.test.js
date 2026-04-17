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
