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
      if (room.gameState) return;  // game already started
      await startRound(io, roomCode, room, 1);
    });

    socket.on('submit-clue', ({ clue }) => {
      const found = getRoomBySocketId(socket.id);
      if (!found) return;
      const { code: roomCode, room } = found;
      if (!room.gameState || room.gameState.phase !== 'clue') return;
      const player = room.players.find(p => p.socketId === socket.id);
      if (!player) return;
      if (typeof clue !== 'string' || clue.trim().length === 0 || clue.length > 200) return;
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
      if (typeof cellId !== 'number' || !Number.isInteger(cellId) || cellId < 0 || cellId > 99) return;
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
      if (!room.gameState || room.gameState.phase !== 'reveal') return;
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
    try {
      const res = await fetch(`${API_BASE}/api/ai/clues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hue: cell.hue, sat: cell.sat, light: cell.light }),
      });
      room.gameState.aiClues = res.ok ? await res.json() : { clue1: 'mystery', clue2: 'unknown' };
    } catch {
      room.gameState.aiClues = { clue1: 'mystery', clue2: 'unknown' };
    }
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
    secretColor: gs.phase !== 'clue' ? gs.targetCell : null,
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
