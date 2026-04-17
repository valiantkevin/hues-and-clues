// src/components/OnlineGame.jsx
import { useState, useEffect } from 'react';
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
  const [validating, setValidating] = useState(false);

  const names  = players.map(p => p.name);
  const colors = players.map((_, i) => ALL_COLORS[i]);

  useEffect(() => {
    setMyGuess(null);
    setClueInput('');
    setClueSubmitted(false);
    setClueError('');
  }, [round]);

  const totalScoresByName = Object.fromEntries(scores.map(s => [s.playerName, s.totalScore ?? 0]));
  const scoreArray = names.map(n => totalScoresByName[n] ?? 0);

  const getOverlay = (id) => {
    const o = [];
    if (phase === 'round-summary' && id === targetId) o.push('target');
    if (phase === 'round-summary') {
      scores.forEach((s, i) => { if (s.guessId === id) o.push(`p${i}`); });
    }
    if (phase === 'guess' && myGuess === id) o.push(`p${myPlayerIndex}`);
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
                    setValidating(true);
                    try {
                      const res = await fetch('/api/ai/validate', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ word }) });
                      if (!res.ok) { setClueError('Validation failed, try again'); return; }
                      const v = await res.json();
                      if (!v.ok) { setClueError(v.reason || 'Invalid word'); return; }
                      submitClue(word);
                      setClueSubmitted(true);
                    } catch {
                      setClueError('Network error, try again');
                    } finally {
                      setValidating(false);
                    }
                  }}
                  disabled={validating}
                  style={btn(T.accent)}
                >
                  {validating ? 'Checking…' : 'Lock In Clue'}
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
              {[...scores].sort((a,b) => b.totalScore - a.totalScore).map((s, i) => (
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
