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
  const connectedCount = players.filter(p => p.connected).length;
  const canStart = amIHost && connectedCount >= 2;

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
            {canStart ? 'Start Game →' : `Waiting for players… (${connectedCount}/2 min)`}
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
        onChange={e => { setCodeInput(e.target.value.trim().toUpperCase()); setNameError(''); }}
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
