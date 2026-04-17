import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

export function useSocket() {
  const socketRef = useRef(null);
  const [roomCode, setRoomCode]             = useState(null);
  const [mySessionToken, setMySessionToken] = useState(() =>
    typeof localStorage !== 'undefined' ? localStorage.getItem('hac-session') : null
  );
  const [myName, setMyName]                 = useState(null);
  const [players, setPlayers]               = useState([]);
  const [phase, setPhase]                   = useState('lobby');
  const [secretColor, setSecretColor]       = useState(null);
  const [round, setRound]                   = useState(0);
  const [clues, setClues]                   = useState([]);
  const [scores, setScores]                 = useState([]);
  const [targetId, setTargetId]             = useState(null);
  const [mode, setMode]                     = useState(null);
  const [aiClues, setAiClues]               = useState(null);
  const [disconnectInfo, setDisconnectInfo] = useState(null);
  const [error, setError]                   = useState(null);
  const [isLastRound, setIsLastRound]       = useState(false);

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
  const amIHost = myName ? (players.find(p => p.name === myName)?.isHost ?? false) : false;

  return {
    roomCode, players, phase, secretColor, round, clues, scores,
    targetId, mode, aiClues, disconnectInfo, error, isLastRound,
    myName, myPlayerIndex: myPlayerIndex === -1 ? 0 : myPlayerIndex,
    amIHost,
    createRoom, joinRoom, startGame, submitClue, submitGuess, nextRound,
  };
}
