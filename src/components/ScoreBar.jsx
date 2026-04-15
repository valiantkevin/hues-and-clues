import { T, MAX_ROUNDS } from '../utils';
import PlayerDot from './PlayerDot';

export default function ScoreBar({ scores, names, colors, round }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", maxWidth:600, marginBottom:20, padding:"10px 16px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:10 }}>
      <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
        {names.map((n, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <PlayerDot color={colors[i]} size={9} />
            <span style={{ fontSize:"0.78rem", color:T.muted, fontFamily:T.sans }}>{n}</span>
            <span style={{ fontSize:"0.9rem", fontFamily:T.serif, color:T.text }}>{scores[i]}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize:"0.7rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em", whiteSpace:"nowrap" }}>Round {round}/{MAX_ROUNDS}</div>
    </div>
  );
}
