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
