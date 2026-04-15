import { useState } from 'react';
import { T, ALL_COLORS, btn } from '../../utils';

export default function SetupScreen({ onStart }) {
  const [mode, setMode] = useState(null);
  const [playerCount, setPlayerCount] = useState(2);
  const HUMAN_COLOR = '#7c5cbf';

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20, alignItems:"center", width:"100%", maxWidth:520 }}>
      <div style={{ width:"100%" }}>
        <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.15em", fontFamily:T.sans, marginBottom:10, textAlign:"center" }}>Choose a mode</div>
        <div style={{ display:"flex", gap:12, width:"100%" }}>
          {[
            { key:"ai",    emoji:"🤖", title:"AI gives clues",    desc:"AI picks a secret color & gives two hints. Everyone guesses.", color:T.accent },
            { key:"human", emoji:"🧠", title:"Players give clues", desc:"Everyone sees the color & gives one word. AI judges closest.", color:HUMAN_COLOR },
          ].map(({ key, emoji, title, desc, color }) => {
            const selected = mode === key;
            return (
              <button key={key} onClick={() => setMode(key)} style={{
                flex:1, padding:"18px 14px",
                background: selected ? color : T.surface,
                border:`2px solid ${selected ? color : T.border}`,
                borderRadius:12, cursor:"pointer", fontFamily:"inherit",
                display:"flex", flexDirection:"column", alignItems:"flex-start", gap:8,
                boxShadow: selected ? `0 6px 20px ${color}44` : "0 2px 8px rgba(42,31,14,0.06)",
                transition:"all 0.15s", textAlign:"left",
              }}>
                <div style={{ fontSize:"1.6rem" }}>{emoji}</div>
                <div style={{ fontFamily:T.serif, fontSize:"1.05rem", color:selected?T.surface:T.text, lineHeight:1.2 }}>{title}</div>
                <div style={{ fontFamily:T.sans, fontSize:"0.7rem", color:selected?"rgba(253,248,240,0.75)":T.muted, lineHeight:1.5 }}>{desc}</div>
                {key==="human" && <div style={{ fontFamily:T.sans, fontSize:"0.58rem", color:selected?"rgba(253,248,240,0.5)":T.faint, letterSpacing:"0.08em" }}>🌐 online coming soon</div>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ width:"100%" }}>
        <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.15em", fontFamily:T.sans, marginBottom:10, textAlign:"center" }}>Number of players</div>
        <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap" }}>
          {[1,2,3,4,5,6,7,8].map(n => {
            const selected = playerCount === n;
            const color = ALL_COLORS[n-1];
            return (
              <button key={n} onClick={() => setPlayerCount(n)} style={{
                width:54, height:54, borderRadius:10, cursor:"pointer",
                background: selected ? color : T.surface,
                border:`2px solid ${selected ? color : T.border}`,
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4,
                boxShadow: selected ? `0 4px 14px ${color}55` : "none",
                transition:"all 0.15s",
              }}>
                <span style={{ fontFamily:T.serif, fontSize:"1.2rem", color:selected?"#fff":color }}>{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ width:"100%", height:"1px", background:T.border }} />

      <button
        onClick={() => onStart(mode, playerCount)}
        disabled={!mode}
        style={{ ...btn(mode?(mode==="ai"?"#b85c3a":HUMAN_COLOR):"#ccc", true), width:"100%", opacity:mode?1:0.35, letterSpacing:"0.15em" }}
      >
        {mode ? "Start Game →" : "Select a mode to begin"}
      </button>

      <p style={{ margin:0, fontSize:"0.62rem", color:T.faint, textAlign:"center", fontFamily:T.sans, letterSpacing:"0.06em" }}>
        Pass &amp; Play — share one device between players
      </p>
    </div>
  );
}
