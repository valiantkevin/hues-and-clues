import { T } from '../utils';

export default function TurnBanner({ color, label }) {
  return (
    <div style={{ marginBottom:12, padding:"7px 20px", background:`${color}18`, border:`1.5px solid ${color}55`, borderRadius:20, color, fontSize:"0.76rem", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:700, fontFamily:T.sans, display:"inline-block" }}>
      {label}
    </div>
  );
}
