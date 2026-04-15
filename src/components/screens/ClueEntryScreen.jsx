import { useState } from 'react';
import { T, inputSt, btn } from '../../utils';
import Swatch from '../Swatch';

export default function ClueEntryScreen({ targetId, playerIndex, playerCount, playerColor, onLockIn }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const word = value.trim();
    if (!word || loading) return;
    setLoading(true);
    setError('');
    try {
      const result = await onLockIn(word);
      if (!result.ok) {
        setError(result.reason || 'Invalid clue.');
      } else {
        setValue('');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
      <Swatch id={targetId} showCoord />
      <p style={{ margin:0, fontSize:"0.75rem", color:T.muted, fontFamily:T.sans, letterSpacing:"0.06em" }}>
        One word — no color names · {playerIndex + 1} of {playerCount}
      </p>
      <div style={{ display:"flex", gap:8 }}>
        <input
          data-testid="clue-input"
          value={value}
          onChange={e => { setValue(e.target.value); setError(''); }}
          onKeyDown={e => e.key === 'Enter' && !loading && handleSubmit()}
          placeholder="one word…"
          disabled={loading}
          style={{ ...inputSt, borderColor: error ? "#c94040" : loading ? T.faint : T.border }}
          autoFocus
        />
        <button
          data-testid="lock-in-btn"
          onClick={handleSubmit}
          disabled={!value.trim() || loading}
          style={{ ...btn(loading ? T.muted : playerColor), opacity:(!value.trim()||loading)?0.4:1, minWidth:80, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}
        >
          {loading ? 'Checking…' : 'Lock In'}
        </button>
      </div>
      {error && (
        <p data-testid="clue-error" style={{ margin:0, fontSize:"0.72rem", color:"#c94040", fontFamily:T.sans, fontWeight:700 }}>
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
