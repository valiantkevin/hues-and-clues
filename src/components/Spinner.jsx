import { T } from '../utils';

export default function Spinner({ label }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, color:T.muted, fontSize:"0.82rem", fontFamily:T.sans }}>
      <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${T.border}`, borderTopColor:T.muted, animation:"spin 0.8s linear infinite", flexShrink:0 }} />
      {label}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
