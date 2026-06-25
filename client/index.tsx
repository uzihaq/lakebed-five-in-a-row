import { useAuth, useMutation, useQuery } from "lakebed/client";
import { useRef, useState } from "preact/hooks";

const N = 15, CELL = 38, PAD = 28, SIZE = (N - 1) * CELL + PAD * 2;
const STAR = [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]];
const FONT = "system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const PURPLE = "#6965db", BOARD = "#e7c896", LINE_C = "#b98e57";
const at = (i: number) => PAD + i * CELL;

type Stone = { id: string; x: string; y: string; player: string };
type Game = { id: string; p1: string; p2: string; turn: string; winner: string; line: string };
const label = (p: string) => (p === "1" ? "Black" : "White");

export function App() {
  const auth = useAuth();
  const games = useQuery<Game[]>("game");
  const stones = useQuery<Stone[]>("stones");
  const joinM = useMutation<[string], void>("join");
  const placeM = useMutation<[string], void>("place");
  const resetM = useMutation<[string], void>("reset");
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<[number, number] | null>(null);

  const g = games && games[0];
  const turn = g ? g.turn : "1", winner = g ? g.winner : "";
  const line: number[][] = g && g.line ? JSON.parse(g.line) : [];
  const me = auth.userId;
  const seat = g ? (me === g.p1 ? "1" : me === g.p2 ? "2" : "") : "";
  const claimed = !!(g && g.p1 && g.p2);
  const myTurn = !winner && (claimed ? seat === turn : true);
  const stoneAt = (x: number, y: number) => stones.find((s) => Number(s.x) === x && Number(s.y) === y);

  function coords(e: any): [number, number] | null {
    const r = svgRef.current!.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * SIZE, py = (e.clientY - r.top) / r.height * SIZE;
    const ix = Math.round((px - PAD) / CELL), iy = Math.round((py - PAD) / CELL);
    return ix < 0 || iy < 0 || ix >= N || iy >= N ? null : [ix, iy];
  }
  function onMove(e: any) { const c = coords(e); setHover(c && !stoneAt(c[0], c[1]) && myTurn ? c : null); }
  function onClick(e: any) { const c = coords(e); if (!c || winner || stoneAt(c[0], c[1]) || !myTurn) return; placeM(JSON.stringify({ x: c[0], y: c[1] })); setHover(null); }

  const status = winner ? `${label(winner)} wins!` : !claimed ? "Open table — tap to play" : myTurn ? "Your move" : `${label(turn)} to move`;
  const seatLine = (n: string) => { const id = g && (n === "1" ? g.p1 : g.p2); return !id ? "open" : id === me ? "you" : "taken"; };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#faf7f1", color: "#1e1e1e", fontFamily: FONT, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, overflow: "auto", userSelect: "none" }}>
      <style>{`@keyframes pop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}@keyframes draw{to{stroke-dashoffset:0}}`}</style>

      {/* header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>Five in a Row</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff", border: "1px solid #ececef", borderRadius: 999, padding: "7px 14px", boxShadow: "0 3px 12px -8px rgba(0,0,0,.3)" }}>
          {!winner && <span style={{ width: 13, height: 13, borderRadius: "50%", background: turn === "1" ? "#26262b" : "#fff", border: "1.5px solid " + (turn === "1" ? "#26262b" : "#c9c9cf") }} />}
          <span style={{ fontSize: 14, fontWeight: 600, color: winner ? PURPLE : "#333" }}>{status}</span>
        </div>
      </div>

      {/* board */}
      <svg ref={svgRef} width="min(86vw, 86vh)" viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ borderRadius: 14, boxShadow: "0 12px 34px -14px rgba(0,0,0,.4)", touchAction: "none", cursor: myTurn ? "pointer" : "default" }}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)} onClick={onClick}>
        <rect x="0" y="0" width={SIZE} height={SIZE} fill={BOARD} />
        {Array.from({ length: N }).map((_, i) => <g key={i}><line x1={at(i)} y1={at(0)} x2={at(i)} y2={at(N - 1)} stroke={LINE_C} stroke-width="1" /><line x1={at(0)} y1={at(i)} x2={at(N - 1)} y2={at(i)} stroke={LINE_C} stroke-width="1" /></g>)}
        {STAR.map(([x, y], i) => <circle key={i} cx={at(x)} cy={at(y)} r="3.4" fill={LINE_C} />)}

        {hover && <circle cx={at(hover[0])} cy={at(hover[1])} r={CELL * 0.44} fill={turn === "1" ? "#26262b" : "#fdfdfd"} opacity="0.32" />}

        {stones.map((s) => {
          const x = Number(s.x), y = Number(s.y), isWin = line.some((c) => c[0] === x && c[1] === y);
          return <circle key={s.id} cx={at(x)} cy={at(y)} r={CELL * 0.44} fill={s.player === "1" ? "#26262b" : "#fdfdfd"} stroke={s.player === "1" ? "#000" : "#c9c9cf"} stroke-width="1"
            style={{ transformBox: "fill-box", transformOrigin: "center", animation: isWin ? "pulse 1s ease-in-out infinite" : "pop .18s ease-out", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.28))" } as any} />;
        })}

        {winner && line.length >= 2 && <line x1={at(line[0][0])} y1={at(line[0][1])} x2={at(line[line.length - 1][0])} y2={at(line[line.length - 1][1])} stroke={PURPLE} stroke-width="6" stroke-linecap="round" opacity="0.85"
          style={{ strokeDasharray: 800, strokeDashoffset: 800, animation: "draw .5s ease-out forwards" } as any} />}
      </svg>

      {/* footer controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        <div style={{ display: "flex", gap: 6, fontSize: 12.5, color: "#555" }}>
          <span style={chip}>● Black: <b style={{ color: "#222" }}>{seatLine("1")}</b></span>
          <span style={chip}>○ White: <b style={{ color: "#222" }}>{seatLine("2")}</b></span>
        </div>
        {!seat && (!claimed) && <button style={primary} onClick={() => joinM("")}>Take a seat</button>}
        <button style={ghost} onClick={() => { if (confirm("Reset the board?")) resetM(""); }}>Reset</button>
        <span style={{ fontSize: 11.5, color: "#9aa0a6" }}>live · share the URL</span>
      </div>
    </div>
  );
}

const chip = { background: "#fff", border: "1px solid #ececef", borderRadius: 8, padding: "6px 10px" } as any;
const primary = { padding: "9px 16px", borderRadius: 10, border: "none", cursor: "pointer", background: PURPLE, color: "#fff", fontSize: 13.5, fontWeight: 700 } as any;
const ghost = { padding: "9px 14px", borderRadius: 10, border: "1px solid #e2e2e6", cursor: "pointer", background: "#fff", color: "#444", fontSize: 13, fontWeight: 600 } as any;
