import { calcPoints } from '../../utils';
import RevealPanel from '../RevealPanel';
import ScoreBlock from '../ScoreBlock';

export default function ScoreRevealScreen({ targetId, guesses, names, colors, onNext, isLast }) {
  return (
    <RevealPanel targetId={targetId} onNext={onNext} isLast={isLast}>
      <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap" }}>
        {names.map((n, i) => (
          <ScoreBlock key={i} label={n} color={colors[i]} pts={calcPoints(guesses[i], targetId)} />
        ))}
      </div>
    </RevealPanel>
  );
}
