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
