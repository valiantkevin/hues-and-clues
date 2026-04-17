// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// localStorage mock (jsdom may not have it in all vitest versions)
global.localStorage = { getItem: () => null, setItem: () => {} };

// socket.io-client mock — use vi.hoisted so variables are available when vi.mock is hoisted
const { mockSocket, mockIo } = vi.hoisted(() => {
  const mockSocket = {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  };
  const mockIo = vi.fn(() => mockSocket);
  return { mockSocket, mockIo };
});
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
