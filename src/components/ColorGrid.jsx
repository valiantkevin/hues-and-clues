import { T, GRID, hsl, COL_LABELS, ROW_LABELS, COLS, ROWS } from '../utils';

export default function ColorGrid({ getOverlay, isClickable, onCell, hovered, setHovered, playerColors }) {
  return (
    <div style={{ display:"inline-block", border:`2px solid ${T.border}`, borderRadius:10, overflow:"hidden", boxShadow:"0 4px 20px rgba(42,31,14,0.12)", userSelect:"none" }}>
      <div style={{ display:"flex", paddingLeft:22, background:T.surface, borderBottom:`1px solid ${T.border}` }}>
        {COL_LABELS.map(l => (
          <div key={l} data-testid={`col-label-${l}`} style={{ width:"clamp(30px,7vw,56px)", textAlign:"center", fontSize:"0.58rem", color:T.faint, padding:"4px 0", fontFamily:T.sans }}>{l}</div>
        ))}
      </div>
      {Array.from({ length: ROWS }, (_, r) => (
        <div key={r} style={{ display:"flex", alignItems:"center" }}>
          <div data-testid={`row-label-${ROW_LABELS[r]}`} style={{ width:22, textAlign:"center", fontSize:"0.58rem", color:T.faint, background:T.surface, borderRight:`1px solid ${T.border}`, alignSelf:"stretch", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:T.sans }}>{ROW_LABELS[r]}</div>
          {Array.from({ length: COLS }, (_, c) => {
            const id = r * COLS + c;
            const ov = getOverlay(id);
            const isHov = hovered === id;
            return (
              <div
                key={id}
                data-testid="grid-cell"
                onClick={() => isClickable && onCell(id)}
                onMouseEnter={() => isClickable && setHovered(id)}
                onMouseLeave={() => setHovered(null)}
                style={{ width:"clamp(30px,7vw,56px)", height:"clamp(30px,7vw,56px)", background:hsl(GRID[id]), cursor:isClickable?"crosshair":"default", position:"relative", transition:"transform 0.1s", transform:isHov?"scale(1.18)":"scale(1)", zIndex:isHov?2:1, boxShadow:isHov?"0 0 0 2px #fff,0 0 0 3px #2a1f0e":"none" }}
              >
                {ov.includes("target") && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:"inset 0 0 0 2px #2a1f0e", borderRadius:2, zIndex:3 }} />}
                {ov.includes("pick")   && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:`inset 0 0 0 2px ${T.accent}`, borderRadius:2, zIndex:3 }} />}
                {ov.filter(o => o.startsWith("p")).map((o, idx) => {
                  const pi = parseInt(o.slice(1));
                  return <div key={o} data-testid="player-dot-overlay" style={{ position:"absolute", top:idx%2===0?2:"auto", bottom:idx%2===1?2:"auto", right:Math.floor(idx/2)*12+2, width:14, height:14, borderRadius:"50%", background:playerColors[pi], border:"2px solid #fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"7px", fontWeight:800, color:"#fff", zIndex:4, boxShadow:"0 1px 4px rgba(0,0,0,0.25)", fontFamily:T.sans }}>{pi+1}</div>;
                })}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
