import { useState } from "react";

const FONT_LINK = (() => {
  if (!document.querySelector('#hc-fonts')) {
    const l = document.createElement('link');
    l.id = 'hc-fonts';
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Nunito:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }
})();


// ── Grid ──────────────────────────────────────────────────────────────────────
const COLS = 10, ROWS = 10;
function buildGrid() {
  const cells = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      cells.push({ id: r * COLS + c, hue: Math.round((c / COLS) * 360), sat: 78, light: Math.round(20 + (r / (ROWS - 1)) * 65) });
  return cells;
}
const GRID = buildGrid();
const hsl = ({ hue, sat, light }) => `hsl(${hue},${sat}%,${light}%)`;
const COL_LABELS = ["A","B","C","D","E","F","G","H","I","J"];
const ROW_LABELS = ["1","2","3","4","5","6","7","8","9","10"];
const MAX_ROUNDS = 5;

// ── Banned color words ────────────────────────────────────────────────────────
const BANNED_COLORS = new Set([
  "red","orange","yellow","green","blue","purple","pink","brown","black","white","gray","grey",
  "dark","light","bright","pale","deep","vivid","dull","muted","neon","pastel","faint","rich",
  "cyan","magenta","violet","indigo","maroon","crimson","scarlet","ruby","rose","coral","salmon",
  "peach","apricot","amber","gold","golden","lime","olive","teal","turquoise","aqua","aquamarine",
  "navy","cobalt","azure","sapphire","lavender","lilac","mauve","plum","burgundy","wine","fuchsia",
  "chartreuse","tan","beige","khaki","cream","ivory","chocolate","copper","bronze","silver","platinum",
  "charcoal","slate","ecru","umber","sienna","ochre","vermilion","carmine","cerise","periwinkle",
  "cerulean","jade","emerald","mint","sage","forest","pine","rust","terracotta","sand",
  "blush","nude","champagne","puce","taupe","sepia","mahogany","walnut","auburn","chestnut",
  "reddish","bluish","greenish","yellowish","pinkish","purplish","orangish","brownish","greyish","grayish",
  "multicolor","multicolored","colorful","colour","color","hue","shade","tint","tone",
]);
function isColorWord(w) { return BANNED_COLORS.has(w.toLowerCase().trim()); }

async function validateClueWord(word) {
  // Instant checks — no API needed
  if (word.includes(" ")) return { ok: false, reason: "One word only — no spaces allowed." };
  if (word.length < 3)    return { ok: false, reason: "Too short — use a real descriptive word." };
  if (isColorWord(word))  return { ok: false, reason: "Color names aren't allowed! Try something more visual." };

  const r = await apiFetch(`You are a judge in the board game "Hues and Clues", where players give one-word clues and an AI places that word on a color grid.

Rate your confidence (0-10) in placing the word "${word}" on a specific region of a color grid.

Scoring guide:
- 8-10: Strong, near-universal color association. Almost everyone agrees. Examples: ember, ocean, grass, rust, banana, blood, lava, midnight, widow, coal, honey, brick, moss, copper
- 5-7: Decent association but somewhat ambiguous or culturally specific. Examples: autumn, toxic, military, vintage
- 0-4: Abstract, personal, or no dominant color. Examples: freedom, beautiful, work, fast, love, a persons name, made-up words

Respond ONLY with JSON: {"confidence": 7, "reason": "one short phrase explaining the association or lack of it"}`, 100);

  if (!r) return { ok: true };
  const confidence = typeof r.confidence === "number" ? r.confidence : 0;
  if (confidence < 5) {
    return { ok: false, reason: r.reason ? `"${word}" — ${r.reason}` : `"${word}" is too abstract to place on the grid.` };
  }
  return { ok: true };
}



// Up to 8 player colors
const ALL_COLORS = ["#f97316","#38bdf8","#4ade80","#f43f5e","#facc15","#a78bfa","#fb7185","#2dd4bf"];
const ALL_NAMES  = ["Player 1","Player 2","Player 3","Player 4","Player 5","Player 6","Player 7","Player 8"];
const P_COLORS = ALL_COLORS;
const P_NAMES  = ALL_NAMES;

function calcPoints(guessId, targetId) {
  const dist = Math.abs(Math.floor(guessId/COLS) - Math.floor(targetId/COLS)) + Math.abs(guessId%COLS - targetId%COLS);
  return dist === 0 ? 3 : dist <= 2 ? 2 : dist <= 4 ? 1 : 0;
}

// ── API ───────────────────────────────────────────────────────────────────────
async function apiFetch(prompt, maxTokens = 150) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }),
  });
  const data = await res.json();
  const text = data.content?.find(b => b.type === "text")?.text || "{}";
  try { return JSON.parse(text.replace(/```json|```/g,"").trim()); } catch { return null; }
}

async function fetchAIClues(color) {
  const { hue, sat, light } = color;
  const r = await apiFetch(`You are the clue-giver in "Hues and Clues". Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Give 2 single evocative words. NOT color names. NOT light/dark. Good examples: ocean, rust, avocado, midnight, flamingo, ember, moss, coral, slate, peach.
Respond ONLY with JSON: {"clue1":"word","clue2":"word"}`, 100);
  return r || { clue1: "mystery", clue2: "unknown" };
}

async function fetchAISingleClue(clue, color) {
  const { hue, sat, light } = color;
  const r = await apiFetch(`You are judging a clue in "Hues and Clues".
Secret color: hsl(${hue},${sat}%,${light}%) — hue ${hue}°, lightness ${light}%.
Grid: cols A–J (A=red 0°, B=36°, C=72°, D=108°, E=144°, F=180°, G=216°, H=252°, I=288°, J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Player clue: "${clue}". Evaluate purely on real-world color associations. Ignore if it is a color name.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`);
  if (!r) return { id: Math.floor(Math.random() * GRID.length), reasoning: "Best guess!" };
  const col = Math.max(0, COL_LABELS.indexOf((r.col || "E").toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return { id: row * COLS + col, reasoning: r.reasoning || "" };
}

async function fetchAIGuess(clue1, clue2) {
  const r = await apiFetch(`You are a player in "Hues and Clues".
Grid: cols A–J (A=red 0°…J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Clues: "${clue1}" and "${clue2}". Pick the single best cell.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`);
  if (!r) return { id: Math.floor(Math.random() * GRID.length), reasoning: "Best guess!" };
  const col = Math.max(0, COL_LABELS.indexOf((r.col || "E").toUpperCase()));
  const row = Math.max(0, Math.min(9, (r.row || 5) - 1));
  return { id: row * COLS + col, reasoning: r.reasoning || "" };
}

// ── Design tokens ────────────────────────────────────────────────────────────
const T = {
  bg:      "#f7f2e8",
  surface: "#fdf8f0",
  border:  "#e0d4bb",
  text:    "#2a1f0e",
  muted:   "#9a8a72",
  faint:   "#c4b49a",
  accent:  "#b85c3a",
  serif:   "'DM Serif Display', serif",
  sans:    "'Nunito', sans-serif",
};

// ── Small UI components ───────────────────────────────────────────────────────
const btn = (color, large) => ({
  padding: large ? "13px 32px" : "9px 20px",
  background: color, border: "none",
  borderRadius: 8, color: T.surface,
  fontSize: large ? "0.88rem" : "0.74rem",
  fontFamily: T.sans, letterSpacing: "0.1em",
  textTransform: "uppercase", cursor: "pointer",
  fontWeight: 700,
  boxShadow: `0 3px 10px ${color}44`,
  transition: "opacity 0.15s, transform 0.1s",
});

const inputSt = {
  padding: "10px 14px", border: `1.5px solid ${T.border}`,
  borderRadius: 8, fontSize: "1rem",
  fontFamily: T.serif, fontStyle: "italic",
  outline: "none", width: 140, textAlign: "center",
  background: T.surface, color: T.text,
};

function ClueTag({ label, word, accent }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:accent?T.text:T.surface, border:`1.5px solid ${accent?T.text:T.border}`, borderRadius:8, padding:"8px 16px", minWidth:80 }}>
      <span style={{ fontSize:"0.58rem", color:accent?"#b8a98a":T.faint, textTransform:"uppercase", letterSpacing:"0.12em", fontFamily:T.sans }}>{label}</span>
      <span style={{ fontSize:"1.15rem", color:accent?T.surface:T.text, fontStyle:"italic", fontFamily:T.serif, lineHeight:1.1 }}>{word||"…"}</span>
    </div>
  );
}

function Spinner({ label }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, color:T.muted, fontSize:"0.82rem", fontFamily:T.sans }}>
      <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${T.border}`, borderTopColor:T.muted, animation:"spin 0.8s linear infinite", flexShrink:0 }} />
      {label}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function Swatch({ id, showCoord }) {
  if (id === null) return null;
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
      <div style={{ width:48, height:48, borderRadius:10, background:hsl(GRID[id]), border:`2px solid ${T.border}`, boxShadow:"0 2px 8px rgba(0,0,0,0.1)" }} />
      {showCoord && <span style={{ fontSize:"0.68rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em" }}>{COL_LABELS[id%COLS]}{ROW_LABELS[Math.floor(id/COLS)]}</span>}
    </div>
  );
}

function PlayerDot({ color, size = 10 }) {
  return <div style={{ width:size, height:size, borderRadius:"50%", background:color, flexShrink:0 }} />;
}

function ScoreBar({ scores, names, colors, round }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", width:"100%", maxWidth:600, marginBottom:20, padding:"10px 16px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:10 }}>
      <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
        {names.map((n,i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", gap:6 }}>
            <PlayerDot color={colors[i]} size={9} />
            <span style={{ fontSize:"0.78rem", color:T.muted, fontFamily:T.sans }}>{n}</span>
            <span style={{ fontSize:"0.9rem", fontFamily:T.serif, color:T.text }}>{scores[i]}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize:"0.7rem", color:T.faint, fontFamily:T.sans, letterSpacing:"0.08em", whiteSpace:"nowrap" }}>Round {round}/{MAX_ROUNDS}</div>
    </div>
  );
}

function Legend() {
  return (
    <div style={{ marginTop:16, display:"flex", gap:14, fontSize:"0.64rem", color:T.faint, letterSpacing:"0.06em", flexWrap:"wrap", justifyContent:"center", fontFamily:T.sans }}>
      <span>exact = 3pts</span><span>≤2 away = 2pts</span><span>≤4 away = 1pt</span><span>5+ = 0pts</span>
    </div>
  );
}
function TurnBanner({ color, label }) {
  return (
    <div style={{ marginBottom:12, padding:"7px 20px", background:`${color}18`, border:`1.5px solid ${color}55`, borderRadius:20, color, fontSize:"0.76rem", letterSpacing:"0.08em", textTransform:"uppercase", fontWeight:700, fontFamily:T.sans, display:"inline-block" }}>
      {label}
    </div>
  );
}

function ScoreBlock({ label, color, pts, note }) {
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

function ColorGrid({ getOverlay, isClickable, onCell, hovered, setHovered, playerColors }) {
  return (
    <div style={{ display:"inline-block", border:`2px solid ${T.border}`, borderRadius:10, overflow:"hidden", boxShadow:"0 4px 20px rgba(42,31,14,0.12)", userSelect:"none" }}>
      <div style={{ display:"flex", paddingLeft:22, background:T.surface, borderBottom:`1px solid ${T.border}` }}>
        {COL_LABELS.map(l => <div key={l} style={{ width:"clamp(30px,7vw,56px)", textAlign:"center", fontSize:"0.58rem", color:T.faint, padding:"4px 0", fontFamily:T.sans }}>{l}</div>)}
      </div>
      {Array.from({ length: ROWS }, (_, r) => (
        <div key={r} style={{ display:"flex", alignItems:"center" }}>
          <div style={{ width:22, textAlign:"center", fontSize:"0.58rem", color:T.faint, background:T.surface, borderRight:`1px solid ${T.border}`, alignSelf:"stretch", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:T.sans }}>{ROW_LABELS[r]}</div>
          {Array.from({ length: COLS }, (_, c) => {
            const id = r * COLS + c;
            const ov = getOverlay(id);
            const isHov = hovered === id;
            return (
              <div key={id} onClick={() => isClickable && onCell(id)}
                onMouseEnter={() => isClickable && setHovered(id)}
                onMouseLeave={() => setHovered(null)}
                style={{ width:"clamp(30px,7vw,56px)", height:"clamp(30px,7vw,56px)", background:hsl(GRID[id]), cursor:isClickable?"crosshair":"default", position:"relative", transition:"transform 0.1s", transform:isHov?"scale(1.18)":"scale(1)", zIndex:isHov?2:1, boxShadow:isHov?"0 0 0 2px #fff,0 0 0 3px #2a1f0e":"none" }}>
                {ov.includes("target") && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:"inset 0 0 0 2px #2a1f0e", borderRadius:2, zIndex:3 }} />}
                {ov.includes("pick")   && <div style={{ position:"absolute", inset:0, border:"3px solid rgba(255,255,255,0.9)", boxShadow:`inset 0 0 0 2px ${T.accent}`, borderRadius:2, zIndex:3 }} />}
                {ov.filter(o => o.startsWith("p")).map((o, idx) => {
                  const pi = parseInt(o.slice(1));
                  return <div key={o} style={{ position:"absolute", top:idx%2===0?2:"auto", bottom:idx%2===1?2:"auto", right:Math.floor(idx/2)*12+2, width:14, height:14, borderRadius:"50%", background:playerColors[pi], border:"2px solid #fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"7px", fontWeight:800, color:"#fff", zIndex:4, boxShadow:"0 1px 4px rgba(0,0,0,0.25)", fontFamily:T.sans }}>{pi+1}</div>;
                })}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function RevealPanel({ targetId, onNext, isLast, children }) {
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

function FinalScreen({ scores, names, colors, onRestart, onBack, note }) {
  const max = Math.max(...scores);
  const winners = scores.map((s,i) => s===max?i:-1).filter(i=>i>=0);
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:"100%", marginTop:8 }}>
      <div style={{ padding:"32px 28px", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:16, textAlign:"center", maxWidth:480, width:"100%", boxShadow:"0 4px 20px rgba(42,31,14,0.08)" }}>
        <div style={{ fontSize:"2.4rem", marginBottom:12 }}>🎨</div>
        <div style={{ fontFamily:T.serif, fontSize:"1.8rem", color:T.text, marginBottom:4 }}>
          {winners.length > 1 ? "It's a Tie!" : `${names[winners[0]]} Wins!`}
        </div>
        <div style={{ fontSize:"0.7rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.1em", fontFamily:T.sans, marginBottom:24 }}>after {MAX_ROUNDS} rounds</div>
        <div style={{ display:"flex", justifyContent:"center", gap:8, flexWrap:"wrap", marginBottom:24 }}>
          {names.map((n,i) => (
            <div key={i} style={{ padding:"12px 16px", background:scores[i]===max?colors[i]+"18":T.bg, border:`1.5px solid ${scores[i]===max?colors[i]:T.border}`, borderRadius:10, minWidth:72, opacity:scores[i]===max?1:0.7 }}>
              <PlayerDot color={colors[i]} size={8} />
              <div style={{ fontSize:"0.7rem", color:T.muted, fontFamily:T.sans, margin:"4px 0 2px" }}>{n}</div>
              <div style={{ fontSize:"2rem", fontFamily:T.serif, color:T.text }}>{scores[i]}</div>
            </div>
          ))}
        </div>
        {note && <p style={{ fontSize:"0.68rem", color:T.faint, margin:"0 0 16px", fontFamily:T.sans }}>{note}</p>}
        <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
          <button onClick={onRestart} style={btn(T.accent, true)}>Play Again</button>
          <button onClick={onBack} style={{ ...btn(T.muted), background:"transparent", border:`1.5px solid ${T.border}`, color:T.muted, boxShadow:"none" }}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}

function PassGate({ playerName, color, children }) {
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


function AIClueMode({ playerCount, onBack }) {
  const names  = ALL_NAMES.slice(0, playerCount);
  const colors = ALL_COLORS.slice(0, playerCount);

  const [phase, setPhase]         = useState("idle");
  const [targetId, setTargetId]   = useState(null);
  const [clues, setClues]         = useState({ clue1:"", clue2:"" });
  const [guessing, setGuessing]   = useState(0);
  const [guesses, setGuesses]     = useState([]);
  const [pendingGuess, setPendingGuess] = useState(null);
  const [scores, setScores]       = useState(Array(playerCount).fill(0));
  const [round, setRound]         = useState(1);
  const [hovered, setHovered]     = useState(null);
  const [gameOver, setGameOver]   = useState(false);

  const startRound = async () => {
    setPhase("loading");
    setGuesses([]);
    setGuessing(0);
    setPendingGuess(null);
    const id = Math.floor(Math.random() * GRID.length);
    setTargetId(id);
    const fetched = await fetchAIClues(GRID[id]);
    setClues(fetched);
    setPhase("clues"); // show both clues at once
  };

  const confirmGuess = () => {
    if (pendingGuess === null) return;
    const next = [...guesses, pendingGuess];
    setGuesses(next);
    setPendingGuess(null);
    if (next.length < playerCount) {
      setGuessing(g => g + 1);
    } else {
      const pts = next.map(g => calcPoints(g, targetId));
      setScores(s => s.map((v,i) => v + pts[i]));
      setPhase("reveal");
    }
  };

  const nextRound = () => {
    if (round >= MAX_ROUNDS) setGameOver(true);
    else { setRound(r => r+1); startRound(); }
  };

  const restart = () => { setScores(Array(playerCount).fill(0)); setRound(1); setGameOver(false); setPhase("idle"); };

  const getOverlay = (id) => {
    const o = [];
    if (phase === "reveal" && id === targetId) o.push("target");
    if (phase === "reveal") guesses.forEach((g,i) => { if (g === id) o.push(`p${i}`); });
    if (phase === "guessing" && id === pendingGuess) o.push(`p${guessing}`);
    return [...new Set(o)];
  };

  if (gameOver) return <FinalScreen scores={scores} names={names} colors={colors} onRestart={restart} onBack={onBack} />;

  // Both clues shown immediately, no Clue 2 reveal step
  const clueVisible = ["clues","guessing","reveal"].includes(phase);
  // In 1-player mode skip PassGate entirely
  const needsGate = playerCount > 1;

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:"100%" }}>
      <ScoreBar scores={scores} names={names} colors={colors} round={round} />

      {/* Clue / control area — only shown outside guessing phase */}
      {phase !== "guessing" && (
        <div style={{ minHeight:80, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:10, marginBottom:16, textAlign:"center", width:"100%" }}>
          {phase === "loading" && <Spinner label="AI is choosing a color…" />}
          {phase === "idle"    && <button onClick={startRound} style={btn(T.accent, true)}>Start Game</button>}
          {clueVisible && (
            <>
              <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center" }}>
                <ClueTag label="Clue 1" word={clues.clue1} />
                <ClueTag label="Clue 2" word={clues.clue2} accent />
              </div>
              {phase === "clues" && (
                <button onClick={() => setPhase("guessing")} style={btn(colors[0])}>Start Guessing →</button>
              )}
            </>
          )}
        </div>
      )}

      {phase === "guessing" && needsGate && (
        <PassGate playerName={names[guessing]} color={colors[guessing]} key={guessing}>
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, width:"100%" }}>
            <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", marginBottom:4 }}>
              <ClueTag label="Clue 1" word={clues.clue1} />
              <ClueTag label="Clue 2" word={clues.clue2} accent />
            </div>
            <TurnBanner color={colors[guessing]} label={`${names[guessing]} — tap your guess`} />
            <ColorGrid getOverlay={getOverlay} isClickable hovered={hovered} setHovered={setHovered}
              onCell={id => setPendingGuess(id)} playerColors={colors} />
            <button onClick={confirmGuess} disabled={pendingGuess === null}
              style={{ ...btn(colors[guessing]), opacity:pendingGuess===null?0.3:1 }}>
              Confirm Guess
            </button>
          </div>
        </PassGate>
      )}

      {phase === "guessing" && !needsGate && (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, width:"100%" }}>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", marginBottom:4 }}>
            <ClueTag label="Clue 1" word={clues.clue1} />
            <ClueTag label="Clue 2" word={clues.clue2} accent />
          </div>
          <TurnBanner color={colors[0]} label="Tap your guess" />
          <ColorGrid getOverlay={getOverlay} isClickable hovered={hovered} setHovered={setHovered}
            onCell={id => setPendingGuess(id)} playerColors={colors} />
          <button onClick={confirmGuess} disabled={pendingGuess === null}
            style={{ ...btn(colors[0]), opacity:pendingGuess===null?0.3:1 }}>
            Confirm Guess
          </button>
        </div>
      )}

      {phase !== "guessing" && (
        <ColorGrid getOverlay={getOverlay} isClickable={false} hovered={hovered}
          setHovered={setHovered} onCell={()=>{}} playerColors={colors} />
      )}

      {phase === "reveal" && (
        <RevealPanel targetId={targetId} onNext={nextRound} isLast={round >= MAX_ROUNDS}>
          <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap" }}>
            {names.map((n,i) => (
              <ScoreBlock key={i} label={n} color={colors[i]} pts={calcPoints(guesses[i], targetId)} />
            ))}
          </div>
        </RevealPanel>
      )}

      {phase !== "guessing" && <Legend />}
    </div>
  );
}

// ── MODE 2: Players give clues, AI judges ─────────────────────────────────────
function HumanClueMode({ playerCount, onBack }) {
  const names  = ALL_NAMES.slice(0, playerCount);
  const colors = ALL_COLORS.slice(0, playerCount);

  const [phase, setPhase]           = useState("idle");
  const [targetId, setTargetId]     = useState(null);
  const [cluing, setCluing]         = useState(0);
  const [clues, setClues]           = useState([]);
  const [currentInput, setCurrentInput] = useState("");
  const [clueError, setClueError]   = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [aiGuesses, setAiGuesses]   = useState([]);
  const [scores, setScores]         = useState(Array(playerCount).fill(0));
  const [round, setRound]           = useState(1);
  const [hovered, setHovered]       = useState(null);
  const [gameOver, setGameOver]     = useState(false);

  const startRound = () => {
    const id = Math.floor(Math.random() * GRID.length);
    setTargetId(id);
    setClues([]);
    setCluing(0);
    setCurrentInput("");
    setClueError("");
    setAiGuesses([]);
    setPhase("cluing");
  };

  const submitClue = async () => {
    const word = currentInput.trim();
    if (!word || isValidating) return;
    setIsValidating(true);
    setClueError("");
    const result = await validateClueWord(word);
    setIsValidating(false);
    if (!result.ok) { setClueError(result.reason); return; }
    const next = [...clues, word];
    setClues(next);
    setCurrentInput("");
    setClueError("");
    if (next.length < playerCount) {
      setCluing(c => c + 1);
    } else {
      runAI(next);
    }
  };

  const runAI = async (finalClues) => {
    setPhase("ai_thinking");
    const guesses = await Promise.all(finalClues.map(c => fetchAISingleClue(c, GRID[targetId])));
    setAiGuesses(guesses);
    const pts = guesses.map(g => calcPoints(g.id, targetId));
    setScores(s => s.map((v,i) => v + pts[i]));
    setPhase("reveal");
  };

  const nextRound = () => {
    if (round >= MAX_ROUNDS) setGameOver(true);
    else { setRound(r => r+1); startRound(); }
  };

  const restart = () => { setScores(Array(playerCount).fill(0)); setRound(1); setGameOver(false); setPhase("idle"); };

  const getOverlay = (id) => {
    const o = [];
    if (["cluing","ai_thinking"].includes(phase) && id === targetId) o.push("pick");
    if (phase === "reveal") {
      if (id === targetId) o.push("target");
      aiGuesses.forEach((g,i) => { if (g.id === id) o.push(`p${i}`); });
    }
    return [...new Set(o)];
  };

  if (gameOver) return (
    <FinalScreen scores={scores} names={names} colors={colors} onRestart={restart} onBack={onBack}
      note="Score = how close the AI landed to the secret color based on your clue." />
  );

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:"100%" }}>
      <ScoreBar scores={scores} names={names} colors={colors} round={round} />

      <div style={{ marginBottom:16, width:"100%", maxWidth:520, textAlign:"center" }}>
        {phase === "idle" && <button onClick={startRound} style={btn(T.accent, true)}>Start Game</button>}

        {phase === "cluing" && (
          <PassGate playerName={names[cluing]} color={colors[cluing]} key={cluing}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
              <Swatch id={targetId} showCoord />
              <p style={{ margin:0, fontSize:"0.75rem", color:T.muted, fontFamily:T.sans, letterSpacing:"0.06em" }}>
                One word — no color names · {cluing + 1} of {playerCount}
              </p>
              <div style={{ display:"flex", gap:8 }}>
                <input value={currentInput}
                  onChange={e => { setCurrentInput(e.target.value); setClueError(""); }}
                  onKeyDown={e => e.key==="Enter" && !isValidating && submitClue()}
                  placeholder="one word…"
                  disabled={isValidating}
                  style={{ ...inputSt, borderColor: clueError ? "#c94040" : isValidating ? T.faint : T.border }}
                  autoFocus />
                <button onClick={submitClue} disabled={!currentInput.trim() || isValidating}
                  style={{ ...btn(isValidating ? T.muted : colors[cluing]), opacity:(!currentInput.trim()||isValidating)?0.4:1, minWidth:80, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                  {isValidating
                    ? <><div style={{ width:10, height:10, borderRadius:"50%", border:"2px solid rgba(255,255,255,0.4)", borderTopColor:"#fff", animation:"spin 0.7s linear infinite" }} /> Checking</>
                    : "Lock In"
                  }
                </button>
              </div>
              {clueError && <p style={{ margin:0, fontSize:"0.72rem", color:"#c94040", fontFamily:T.sans, fontWeight:700 }}>⚠ {clueError}</p>}
            </div>
          </PassGate>
        )}

        {phase === "ai_thinking" && (
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10 }}>
            <Swatch id={targetId} showCoord />
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", justifyContent:"center" }}>
              {clues.map((c,i) => <ClueTag key={i} label={names[i]} word={c} accent={i%2===1} />)}
            </div>
            <Spinner label="AI is judging all clues…" />
          </div>
        )}

        {phase === "reveal" && (
          <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap" }}>
            {clues.map((c,i) => <ClueTag key={i} label={names[i]} word={c} accent={i%2===1} />)}
          </div>
        )}
      </div>

      {phase !== "cluing" && (
        <ColorGrid getOverlay={getOverlay} isClickable={false} hovered={hovered}
          setHovered={setHovered} onCell={()=>{}} playerColors={colors} />
      )}

      {phase === "reveal" && aiGuesses.length > 0 && (
        <RevealPanel targetId={targetId} onNext={nextRound} isLast={round >= MAX_ROUNDS}>
          <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap", marginBottom:10 }}>
            {names.map((n,i) => {
              const pts = calcPoints(aiGuesses[i].id, targetId);
              return (
                <div key={i} style={{ textAlign:"center", maxWidth:100 }}>
                  <ScoreBlock label={n} color={colors[i]} pts={pts} />
                  <div style={{ fontSize:"0.72rem", color:T.muted, fontFamily:T.sans, fontStyle:"italic", marginTop:4 }}>"{clues[i]}"</div>
                  {aiGuesses[i].reasoning && <div style={{ fontSize:"0.62rem", color:"#7c5cbf", fontStyle:"italic", marginTop:2 }}>{aiGuesses[i].reasoning}</div>}
                </div>
              );
            })}
          </div>
          {(() => {
            const maxPts = Math.max(...aiGuesses.map((g,i) => calcPoints(g.id, targetId)));
            const winners = aiGuesses.map((g,i) => calcPoints(g.id,targetId)===maxPts?i:-1).filter(i=>i>=0);
            return (
              <p style={{ margin:"8px 0 0", fontSize:"0.9rem", fontFamily:T.serif, color:winners.length>1?T.muted:colors[winners[0]] }}>
                {winners.length > 1 ? "Tie this round!" : `${names[winners[0]]}'s clue was closest! 🎯`}
              </p>
            );
          })()}
        </RevealPanel>
      )}

      {phase !== "cluing" && <Legend />}
    </div>
  );
}


// ── Setup flow ────────────────────────────────────────────────────────────────
function SetupFlow({ onStart }) {
  const [mode, setMode] = useState(null);
  const [playerCount, setPlayerCount] = useState(2);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20, alignItems:"center", width:"100%", maxWidth:520 }}>

      {/* Mode cards */}
      <div style={{ width:"100%" }}>
        <div style={{ fontSize:"0.64rem", color:T.faint, textTransform:"uppercase", letterSpacing:"0.15em", fontFamily:T.sans, marginBottom:10, textAlign:"center" }}>Choose a mode</div>
        <div style={{ display:"flex", gap:12, width:"100%" }}>
          {[
            { key:"ai",    emoji:"🤖", title:"AI gives clues",    desc:"AI picks a secret color & gives two hints. Everyone guesses.", color:T.accent },
            { key:"human", emoji:"🧠", title:"Players give clues", desc:"Everyone sees the color & gives one word. AI judges closest.", color:"#7c5cbf" },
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

      {/* Player count */}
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

      {/* Divider */}
      <div style={{ width:"100%", height:"1px", background:T.border }} />

      {/* Start */}
      <button onClick={() => mode && onStart(mode, playerCount)} disabled={!mode}
        style={{ ...btn(mode?(mode==="ai"?"#b85c3a":"#7c5cbf"):"#ccc", true), width:"100%", opacity:mode?1:0.35, letterSpacing:"0.15em" }}>
        {mode ? "Start Game →" : "Select a mode to begin"}
      </button>

      <p style={{ margin:0, fontSize:"0.62rem", color:T.faint, textAlign:"center", fontFamily:T.sans, letterSpacing:"0.06em" }}>
        Pass &amp; Play — share one device between players
      </p>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [game, setGame] = useState(null);

  const Header = ({ subtitle, onBack }) => (
    <div style={{ textAlign:"center", marginBottom:28, position:"relative", width:"100%", maxWidth:640 }}>
      {onBack && (
        <button onClick={onBack} style={{ position:"absolute", left:0, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:T.faint, fontSize:"1.1rem", padding:"4px 8px", fontFamily:T.sans }}>← Back</button>
      )}
      <h1 style={{ fontFamily:T.serif, fontSize:"clamp(2.2rem,6vw,3.4rem)", fontWeight:400, color:T.text, margin:0, lineHeight:1, letterSpacing:"0.01em" }}>
        Hues <span style={{ color:T.accent, fontStyle:"italic" }}>&</span> Clues
      </h1>
      <p style={{ color:T.faint, fontSize:"0.66rem", letterSpacing:"0.2em", margin:"8px 0 0", textTransform:"uppercase", fontFamily:T.sans }}>{subtitle}</p>
    </div>
  );

  const rootStyle = { minHeight:"100vh", background:T.bg, backgroundImage:"radial-gradient(circle, #c4a97018 1px, transparent 1px)", backgroundSize:"28px 28px", display:"flex", flexDirection:"column", alignItems:"center", padding:"28px 16px 48px", fontFamily:T.sans };

  if (!game) return (
    <div style={rootStyle}>
      <Header subtitle="A color deduction game" />
      <SetupFlow onStart={(mode, playerCount) => setGame({ mode, playerCount })} />
    </div>
  );

  return (
    <div style={rootStyle}>
      <Header
        subtitle={game.mode==="ai" ? `AI clues · ${game.playerCount} player${game.playerCount>1?"s":""}` : `Players give clues · ${game.playerCount} player${game.playerCount>1?"s":""}`}
        onBack={() => setGame(null)}
      />
      {game.mode==="ai"
        ? <AIClueMode    playerCount={game.playerCount} onBack={() => setGame(null)} />
        : <HumanClueMode playerCount={game.playerCount} onBack={() => setGame(null)} />
      }
    </div>
  );
}
