import { T } from '../utils';

export default function ClueTag({ label, word, accent }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:accent?T.text:T.surface, border:`1.5px solid ${accent?T.text:T.border}`, borderRadius:8, padding:"8px 16px", minWidth:80 }}>
      <span style={{ fontSize:"0.58rem", color:accent?"#b8a98a":T.faint, textTransform:"uppercase", letterSpacing:"0.12em", fontFamily:T.sans }}>{label}</span>
      <span style={{ fontSize:"1.15rem", color:accent?T.surface:T.text, fontStyle:"italic", fontFamily:T.serif, lineHeight:1.1 }}>{word||"…"}</span>
    </div>
  );
}
