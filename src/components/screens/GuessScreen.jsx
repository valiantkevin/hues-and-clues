import { useState } from 'react';
import { T, btn } from '../../utils';
import ColorGrid from '../ColorGrid';
import ClueTag from '../ClueTag';
import TurnBanner from '../TurnBanner';

export default function GuessScreen({ clues, playerName, playerColor, playerColors, getOverlay, onConfirm }) {
  const [pending, setPending] = useState(null);
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, width:"100%" }}>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", marginBottom:4 }}>
        <ClueTag label="Clue 1" word={clues.clue1} />
        <ClueTag label="Clue 2" word={clues.clue2} accent />
      </div>
      <TurnBanner color={playerColor} label={`${playerName} — tap your guess`} />
      <ColorGrid
        getOverlay={getOverlay}
        isClickable
        hovered={hovered}
        setHovered={setHovered}
        onCell={id => setPending(id)}
        playerColors={playerColors}
      />
      <button
        data-testid="confirm-guess"
        onClick={() => { if (pending !== null) { onConfirm(pending); setPending(null); } }}
        disabled={pending === null}
        style={{ ...btn(playerColor), opacity: pending === null ? 0.3 : 1 }}
      >
        Confirm Guess
      </button>
    </div>
  );
}
