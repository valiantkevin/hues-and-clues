import { T } from '../utils';
import PlayerDot from './PlayerDot';

export default function ScoreBlock({ label, color, pts, note }) {
  const noteStr = note || (pts===3?"Spot on!":pts===2?"Close!":pts===1?"Near":"Miss");
  return (
    <div style={{ textAlign:"center", padding:"8px 12px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:8 }}>
      <PlayerDot color={color} size={8} />
      <div style={{ fontSize:"0.7rem", color:T.muted, fontFamily:T.sans, margin:"4px 0 2px" }}>{label}</div>
      <div style={{ fontSize:"1.6rem", fontFamily:T.serif, color:pts===3?"#4a7c59":pts===2?T.accent:pts===1?T.muted:"#c94040" }}>+{pts}</div>
      <div style={{ fontSize:"0.62rem", color:T.faint, fontFamily:T.sans }}>{noteStr}</div>
    </div>
  );
}
