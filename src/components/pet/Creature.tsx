import type { Mood, Rest } from "./mood";
import s from "./pet.module.css";

// A little tear-off calendar page. Its forehead strip is the countdown, and its thread is its ear.
export const STRIPS = { ink: ["Raat", "#14273d"], teal: ["Deewar", "#1f6f66"], plum: ["Jamun", "#6b3a78"], leaf: ["Neem", "#4c7a2b"], sky: ["Aasman", "#2f6ea8"], earth: ["Mitti", "#8a5426"] } as const;
export const PAPERS = { cream: ["Malai", "#fffaf0"], mint: ["Pudina", "#e3f4e8"], sky: ["Barsaat", "#e2eefa"], lilac: ["Lavender", "#efe6f8"], haldi: ["Haldi", "#ffeeb8"] } as const;
export const WEARS = { none: "Nothing", helmet: "Helmet", chashma: "Chashma", moochh: "Moochh", genda: "Genda", crown: "Crown" } as const;
export type Strip = keyof typeof STRIPS;
export type Paper = keyof typeof PAPERS;
export type Wear = keyof typeof WEARS;

const INK = "#14273d", GOLD = "#f0a91f", BLUSH = "#f4a07c", TEAR = "#8fd0ee";
interface Props { mood: Mood; label: string; strip: Strip; paper: Paper; wear: Wear; /** It's waiting for you. The only time it's red. */ you?: boolean; pinned?: boolean; walking?: boolean; bed?: Rest | null; calm?: boolean; className?: string }

const line = { fill: "none", stroke: INK, strokeWidth: 4.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Eye({ x, mood }: { x: number; mood: Mood }) {
  if (mood === "asleep") return <path {...line} d={`M${x - 10} 119q10 9 20 0`} />;
  if (mood === "sleepy") return <path {...line} d={`M${x - 10} 119q10 3 20 0`} />;
  if (mood === "party" || mood === "loved") return <path {...line} strokeWidth={5} d={`M${x - 10} 123q10-14 20 0`} />;
  if (mood === "dizzy") return <path {...line} strokeWidth={3.2} className={s.spiral} style={{ transformOrigin: `${x}px 118px` }} d={`M${x} 118c3-3 6 1 3 4s-9 1-9-4 6-10 12-7 8 11 3 16`} />;
  if (mood === "panic") return <><circle cx={x} cy={118} r={13.5} fill="#fff" stroke={INK} strokeWidth={3.6} /><circle cx={x} cy={118} r={4.2} fill={INK} /></>;
  const wet = mood === "late", big = mood === "alert" || mood === "hanging" ? 1.14 : wet ? 1.12 : 1;
  return (
    <g style={{ transform: `translate(${x}px, 118px) scale(${big})` }}>
      <ellipse rx={9.6} ry={11.6} fill={INK} />
      <circle cx={-3} cy={-4.4} r={3.7} fill="#fff" />
      <circle cx={3.2} cy={4} r={wet ? 3 : 1.8} fill="#fff" opacity={wet ? 0.95 : 0.8} />
      {wet && <path d="M-8 7q8 6 16 0-2 5-8 5t-8-5Z" fill={TEAR} />}
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case "asleep": return <ellipse cx={100} cy={136} rx={4.2} ry={5} fill={INK} />;
    case "sleepy": return <g className={s.yawn}><ellipse cx={100} cy={138} rx={9} ry={10.5} fill={INK} /><path d="M94 144q6-5 12 0-2.500 4-6 4t-6-4Z" fill={BLUSH} /></g>;
    case "alert": return <path {...line} strokeWidth={4} d="M95 135q5 2.5 10 0" />;
    case "nervous": case "dizzy": return <path {...line} strokeWidth={3.8} d="M88 136q4-5 8 0t8 0 8 0" />;
    case "panic": return <><path d="M89 141q0-10 11-10t11 10-11 10-11-10Z" fill={INK} /><path d="M93 146q7-5 14 0-3 4-7 4t-7-4Z" fill={BLUSH} /></>;
    case "late": return <path {...line} strokeWidth={4} d="M92 140q8-8 16 0" />;
    case "party": case "hanging": return <><path d="M88 130h24q0 15-12 15t-12-15Z" fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" /><path d="M93 140q7-5 14 0-3 4-7 4t-7-4Z" fill={BLUSH} /></>;
    default: return <path {...line} strokeWidth={3.8} d="M90 131q0 6 5 6t5-6q0 6 5 6t5-6" />;
  }
}

/** A line with an outline, so an arm or a leg reads on any wallpaper. */
const Limb = ({ d, className, at, fill }: { d: string; className: string; at: string; fill: string }) => (
  <g className={className} style={{ transformOrigin: at }}>
    <path d={d} fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={fill} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const PETALS = Array.from({ length: 9 }, (_, i) => i * 40);
const Genda = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {PETALS.map((r) => <ellipse key={r} rx={5.4} ry={7} cy={-9} transform={`rotate(${r})`} fill={GOLD} stroke={INK} strokeWidth={2.4} />)}
    {PETALS.map((r) => <ellipse key={r} rx={3.8} ry={5} cy={-4.6} transform={`rotate(${r + 20})`} fill="#ffc94d" />)}
    <circle r={3.6} fill="#e07f12" />
  </g>
);

function OnHead({ mood, wear }: { mood: Mood; wear: Wear }) {
  if (mood === "party") return (
    <g className={s.hat}><path d="M78 57 100 8l22 49q-22 9-44 0Z" fill="#fffaf0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="m84.5 43 21-22 5 11-27 27-4-3ZM98 61l18-18 5 11-6 6Z" fill={GOLD} /><circle cx={100} cy={8} r={6.5} fill={GOLD} stroke={INK} strokeWidth={3.4} /></g>
  );
  if (wear === "helmet") return (
    <g><path d="M56 58q0-36 44-36t44 36Z" fill="#ffc52e" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M91 23q-2 16-1 33h20q1-17-1-33-9-3-18 0Z" fill="#ffdc75" stroke={INK} strokeWidth={3} /><path d="M46 60q54-9 108 0" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" /><path d="M47 60q53-8.5 106 0" fill="none" stroke="#ffc52e" strokeWidth={5} strokeLinecap="round" /></g>
  );
  if (wear === "crown") return (
    <g><path d="m66 58-5-32 19 14 20-23 20 23 19-14-5 32q-34-7-68 0Z" fill={GOLD} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {[61, 100, 139].map((x) => <circle key={x} cx={x} cy={x === 100 ? 17 : 26} r={4.6} fill="#fffaf0" stroke={INK} strokeWidth={3} />)}<circle cx={100} cy={46} r={4.4} fill="#2f8f83" /></g>
  );
  if (mood === "asleep" || mood === "sleepy") return ( // a nightcap
    <g><path d="M60 57C64 20 104 6 134 18c22 9 32 26 34 46-9-14-22-19-30-9l-2 3Z" fill="#7ea6cf" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M92 17q12 10 11 34M122 15q14 10 16 32" fill="none" stroke="#fffaf0" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      <path d="M56 58q42-9 86 0" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" /><path d="M57 58q41-8.5 84 0" fill="none" stroke="#fffaf0" strokeWidth={6.5} strokeLinecap="round" /><circle cx={168} cy={68} r={7.5} fill="#fffaf0" stroke={INK} strokeWidth={3.6} /></g>
  );
  return null;
}

const WOOD = "#c98a4b", PATCHES = ["#8fd0ee", "#ffe0a3", "#b9dcc0", "#f4c3a8", "#cdbfe6"];
/** The back of its bed. On a nail there is no floor, so the bed hangs from it like a jhoola. */
const Bed = ({ hangs }: { hangs: boolean }) => (
  <g className={s.bed}>
    {hangs && [[100, 8, 17, 62], [100, 8, 183, 62]].map(([a, b, c, d]) => <g key={c} fill="none" strokeLinecap="round"><path d={`M${a} ${b} ${c} ${d}`} stroke={INK} strokeWidth={9} /><path d={`M${a} ${b} ${c} ${d}`} stroke={GOLD} strokeWidth={4} /></g>)}
    <path d="M17 196V82q83-52 166 0v114Z" fill={WOOD} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
    <path d="M30 92q70-40 140 0" fill="none" stroke="#fffaf0" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" />
    {[17, 183].map((x) => <g key={x}><path d={`M${x} 74v126`} stroke={INK} strokeWidth={15} strokeLinecap="round" /><path d={`M${x} 74v126`} stroke={WOOD} strokeWidth={7} strokeLinecap="round" /><circle cx={x} cy={66} r={8} fill={GOLD} stroke={INK} strokeWidth={4} /></g>)}
    <path className={s.pillow} d="M36 92q64-10 128 0 12 2 9 14-4 24 0 46 2 12-9 12H36q-11 0-9-12 4-22 0-46-3-12 9-14Z" fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
  </g>
);
/** A patchwork quilt, pulled up to its chin, with both hands on the edge. */
const Quilt = ({ page }: { page: string }) => (
  <g className={s.quilt}>
    {PATCHES.map((colour, i) => <path key={colour} d={`M${15 + i * 34} 170h34L${46 + i * 36} 200h-36Z`} fill={colour} />)}
    <path d="M49 170l-3 30M83 170l-1 30M117 170l1 30M151 170l3 30" fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={2.2} strokeDasharray="4 5" strokeLinecap="round" />
    <path d="M15 170l-5 30h180l-5-30" fill="none" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
    <path d="M14 171q86-15 172 0" fill="none" stroke={INK} strokeWidth={18} strokeLinecap="round" />
    <path d="M14 171q86-15 172 0" fill="none" stroke="#fffaf0" strokeWidth={10} strokeLinecap="round" />
    {[64, 136].map((x) => <ellipse key={x} cx={x} cy={164} rx={9.5} ry={8} fill={page} stroke={INK} strokeWidth={4} />)}
  </g>
);

const EAR: Partial<Record<Mood, string>> = {
  alert: "M80 58C72 6 128 6 120 58", late: "M80 58C62 40 34 40 40 58S92 60 112 58", nervous: "M80 58C64 26 100 16 120 58",
  panic: "M80 58C70 4 130 4 120 58", dizzy: "M80 58C62 40 40 52 58 62S96 62 112 58",
};

export function Creature({ mood, label, strip, paper, wear, you = false, pinned = false, walking = false, bed = null, calm = false, className = "" }: Props) {
  const page = PAPERS[paper][1], top = you ? "#c4202f" : STRIPS[strip][1];
  const up = pinned || mood === "hanging", tucked = bed === "in", covered = mood === "party" || mood === "asleep" || mood === "sleepy" || wear === "helmet" || wear === "crown";
  const hold = mood === "nervous" || mood === "loved"; // hands on its face
  const arms = hold ? <>
    <Limb className={s.armL} at="40px 150px" d="M40 152q11-1 17-9" fill={page} />
    <Limb className={s.armR} at="160px 150px" d="M160 152q-11-1-17-9" fill={page} />
  </> : <>
    <Limb className={s.armL} at="42px 130px" d="M42 130q-15 3-18 20" fill={page} />
    <Limb className={s.armR} at="158px 130px" d="M158 130q15 3 18 20" fill={page} />
  </>;
  return (
    <svg aria-hidden viewBox="0 0 200 208" className={`${s.pet} ${className}`} data-mood={mood} data-up={up || undefined} data-walking={walking || undefined} data-bed={bed ?? undefined} data-calm={calm || undefined}>
      <g className={s.hop}>
        {/* the thread: a taut loop when it hangs, a floppy ear when it stands */}
        {bed && <Bed hangs={pinned} />}
        {(up ? !tucked : !covered) && <>
          <path d={up ? "M80 58 100 6l20 52" : EAR[mood] ?? "M80 58C70 16 130 16 120 58"} className={s.ear} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
          <path d={up ? "M80 58 100 6l20 52" : EAR[mood] ?? "M80 58C70 16 130 16 120 58"} className={s.ear} fill="none" stroke={GOLD} strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" />
        </>}
        {pinned && <g><circle cx={100} cy={8} r={7.5} fill="#c9d2d6" stroke={INK} strokeWidth={3.6} /><circle cx={98} cy={6} r={2.2} fill="#fff" /></g>}
        {!tucked && <>
          <Limb className={s.legL} at="80px 176px" d="M80 174v18" fill={GOLD} />
          <Limb className={s.legR} at="120px 176px" d="M120 174v18" fill={GOLD} />
        </>}
        <g className={s.body}>
          {!hold && !tucked && arms}
          {/* the pages under this one */}
          <path d="M43 78h115l2 94q0 10-10 10H51q-10 0-10-10Z" fill="#cdbf9f" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M42 170q58 8 117 0" fill="none" stroke={INK} strokeWidth={2} opacity={0.35} />
          <g className={s.page}>
            <path d="M52 56h96q12 0 12.5 12l1.5 80-22 24H51q-12 0-12-12l1-92q0-12 12-12Z" fill={page} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M52 56h96q12 0 12.5 12l.4 21H39.800l.2-21q0-12 12-12Z" fill={top} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M46 94.500h108" stroke={INK} strokeOpacity={0.28} strokeWidth={2.4} strokeDasharray="1 6" strokeLinecap="round" />
            {/* the corner that wants to be torn off */}
            <path d="M162 148q-13-3-21 2-3 8-1 22Z" fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" className={s.corner} />
            <circle cx={80} cy={59} r={4.2} fill={INK} /><circle cx={120} cy={59} r={4.2} fill={INK} />
            <text x={100} y={82} textAnchor="middle" className={s.count} fill="#fffaf0">{label}</text>
            <g className={s.face}>
              <ellipse cx={58} cy={134} rx={8.5} ry={5.2} fill={BLUSH} opacity={mood === "loved" || mood === "party" ? 1 : 0.7} />
              <ellipse cx={142} cy={134} rx={8.5} ry={5.2} fill={BLUSH} opacity={mood === "loved" || mood === "party" ? 1 : 0.7} />
              <g className={s.eyes}><Eye x={75} mood={mood} /><Eye x={125} mood={mood} /></g>
              {(mood === "nervous" || mood === "late" || mood === "panic") && <path {...line} strokeWidth={3.6} d={mood === "panic" ? "m62 102 12-5M138 102l-12-5" : "m64 105 12-5M136 105l-12-5"} />}
              {(wear !== "moochh" || mood === "panic" || mood === "party") && <Mouth mood={mood} />}
              {wear === "moochh" && <path d="M100 135q-6-6-13-2-8 5-15-3 0 12 13 12 10 0 15-5 5 5 15 5 13 0 13-12-7 8-15 3-7-4-13 2Z" fill={INK} stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
              {wear === "chashma" && <g fill="rgb(255 255 255 / 0.22)" stroke={INK} strokeWidth={4}><circle cx={75} cy={118} r={18} /><circle cx={125} cy={118} r={18} /><path d="M93 116q7-5 14 0" fill="none" /></g>}
            </g>
          </g>
          {hold && arms}
          <OnHead mood={mood} wear={wear} />
          {wear === "genda" && <Genda x={48} y={60} />}
        </g>
        {tucked && <Quilt page={page} />}
        {(mood === "nervous" || mood === "panic") && <path className={s.sweat} d="M168 84q8 11 0 16-8-5 0-16Z" fill={TEAR} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
        {mood === "panic" && <path className={`${s.sweat} ${s.second}`} d="M30 90q8 11 0 16-8-5 0-16Z" fill={TEAR} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
        {mood === "late" && [66, 134].map((x, i) => <path key={x} className={`${s.tear} ${i ? s.second : ""}`} d={`M${x} 128q7 9 0 14-7-5 0-14Z`} fill={TEAR} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />)}
        {mood === "asleep" && ["M184 88h11l-11 13h11", "M188 56h9l-9 11h9"].map((d, i) => <path key={d} className={`${s.zed} ${i ? s.second : ""}`} d={d} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />)}
        {mood === "loved" && [[24, 84], [178, 70], [166, 40]].map(([x, y], i) => <path key={x} className={`${s.heart} ${i === 1 ? s.second : ""}`} transform={`translate(${x} ${y}) scale(${i === 2 ? 0.7 : 1})`} d="M0 9C-14-1-8-11 0-4 8-11 14-1 0 9Z" fill={BLUSH} stroke={INK} strokeWidth={3} strokeLinejoin="round" />)}
        {mood === "dizzy" && [[58, 34], [100, 12], [150, 30]].map(([x, y], i) => <path key={x} className={`${s.zed} ${i === 1 ? s.second : ""}`} transform={`translate(${x} ${y}) scale(1.3)`} d="m0-7 2 5 5 1-4 3.5 1 5.5-4-3-4 3 1-5.5-4-3.5 5-1Z" fill={GOLD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />)}
        {mood === "alert" && <path d="M174 60v16M174 86v.5" fill="none" stroke={GOLD} strokeWidth={6.5} strokeLinecap="round" />}
      </g>
    </svg>
  );
}
