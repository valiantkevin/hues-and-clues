import { T, COL_LABELS, ROW_LABELS, COLS, btn } from '../utils';
import Swatch from './Swatch';

export default function RevealPanel({ targetId, onNext, isLast, children }) {
  return (
    <div style={{ marginTop:20, padding:"24px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:14, boxShadow:"0 4px 20px rgba(42,31,14,0.08)", textAlign:"center", maxWidth:520, width:"100%" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:16 }}>
        <Swatch id={targetId} showCoord={false} />
        <div style={{ textAlign:"left" }}>
          <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.1em", fontFamily:T.sans, marginBottom:2 }}>Secret color</div>
          <div style={{ fontSize:"1.1rem", fontFamily:T.serif, color:T.text }}>{COL_LABELS[targetId%COLS]}{ROW_LABELS[Math.floor(targetId/COLS)]}</div>
        </div>
      </div>
      <div style={{ borderTop:`1px solid ${T.border}`, paddingTop:16, marginBottom:16 }}>
        {children}
      </div>
      <button onClick={onNext} style={{ ...btn(T.accent), width:"100%" }}>
        {isLast ? "See Final Score" : "Next Round →"}
      </button>
    </div>
  );
}
