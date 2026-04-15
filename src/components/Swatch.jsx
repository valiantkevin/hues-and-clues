import { T, GRID, hsl, COL_LABELS, ROW_LABELS, COLS } from '../utils';

export default function Swatch({ id, showCoord }) {
  if (id === null) return null;
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
      <div style={{ width:48, height:48, borderRadius:10, background:hsl(GRID[id]), border:`2px solid ${T.border}`, boxShadow:"0 2px 8px rgba(0,0,0,0.1)" }} />
      {showCoord && <span style={{ fontSize:"0.68rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em" }}>{COL_LABELS[id%COLS]}{ROW_LABELS[Math.floor(id/COLS)]}</span>}
    </div>
  );
}
