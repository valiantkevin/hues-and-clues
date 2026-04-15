import { T } from '../utils';

export default function Legend() {
  return (
    <div style={{ marginTop:16, display:"flex", gap:14, fontSize:"0.64rem", color:T.faint, letterSpacing:"0.06em", flexWrap:"wrap", justifyContent:"center", fontFamily:T.sans }}>
      <span>exact = 3pts</span><span>≤2 away = 2pts</span><span>≤4 away = 1pt</span><span>5+ = 0pts</span>
    </div>
  );
}
