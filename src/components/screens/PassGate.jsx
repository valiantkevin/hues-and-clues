import { useState } from 'react';
import { T, btn } from '../../utils';

export default function PassGate({ playerName, color, children }) {
  const [passed, setPassed] = useState(false);
  if (!passed) {
    return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:300, gap:20, textAlign:"center", width:"100%", maxWidth:400 }}>
        <div style={{ width:72, height:72, borderRadius:"50%", background:color+"22", border:`2px solid ${color}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ width:40, height:40, borderRadius:"50%", background:color, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <span style={{ color:"#fff", fontSize:"1.1rem", fontFamily:T.serif }}>
              {playerName.replace("Player ","")}
            </span>
          </div>
        </div>
        <div>
          <div style={{ fontFamily:T.serif, fontSize:"1.5rem", color:T.text, marginBottom:6 }}>Pass to {playerName}</div>
          <div style={{ fontFamily:T.sans, fontSize:"0.8rem", color:T.muted }}>Hand the device over, then tap when ready</div>
        </div>
        <button onClick={() => setPassed(true)} style={{ ...btn(color, true) }}>I'm {playerName} →</button>
      </div>
    );
  }
  return <>{children}</>;
}
