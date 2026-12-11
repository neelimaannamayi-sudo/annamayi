/**
 * Annamayi's own illustration kit: every product picture, banner and tile on the site is drawn from these pieces,
 * so the shop never depends on photos from other websites. All shapes are plain SVG with deterministic "randomness"
 * (seeded by the product slug), so the server and the browser draw exactly the same picture.
 */
import type { ReactNode } from "react";

/* ───────────── deterministic randomness ───────────── */

export function seeded(seedText: string) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) { h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r2 = (n: number) => Math.round(n * 10) / 10;

/* ───────────── recipes: what each pickle and cookie looks like ───────────── */

export type PickleKind = "tomato" | "usiri" | "pandu-mirchi" | "gongura" | "pudina" | "allam" | "mango" | "lemon";
export type CookieKind = "butter" | "choco-chip" | "ragi" | "oats" | "almond" | "coconut" | "jaggery";
export type Prop = "tomato" | "amla" | "chilli" | "gongura" | "mint" | "ginger" | "mango" | "lemon" | "cookie" | "garlic";

export type PickleRecipe = { base: string; deep: string; chunks: string[]; flecks: string; oil: string; wall: string; props: Prop[] };

export const pickleRecipes: Record<PickleKind, PickleRecipe> = {
  tomato: { base: "#a8301b", deep: "#6e1a0c", chunks: ["#d4452a", "#8a2212", "#e2643f", "#b93a1f"], flecks: "#e7c46a", oil: "#c2410c", wall: "#f3e2d2", props: ["tomato", "chilli", "garlic"] },
  usiri: { base: "#7d6a22", deep: "#4f420f", chunks: ["#c2b04e", "#a8963a", "#d8c975", "#8f2a12"], flecks: "#e8d48a", oil: "#a3560f", wall: "#eceedb", props: ["amla", "chilli"] },
  "pandu-mirchi": { base: "#931a10", deep: "#5c0d06", chunks: ["#c4291a", "#7a120a", "#d9412b", "#a81e10"], flecks: "#f0d79a", oil: "#b3260f", wall: "#f4ded4", props: ["chilli", "garlic"] },
  gongura: { base: "#3b3818", deep: "#1f1d0a", chunks: ["#55501f", "#2c2911", "#6a6528", "#7a2a12"], flecks: "#c9a24a", oil: "#7a3a10", wall: "#e3e9d6", props: ["gongura", "chilli"] },
  pudina: { base: "#3d5a22", deep: "#203410", chunks: ["#5b7f2f", "#2e4618", "#7d9a3e", "#8a2a14"], flecks: "#d8c06a", oil: "#6b5a12", wall: "#e0ecdb", props: ["mint", "chilli"] },
  allam: { base: "#86541b", deep: "#4f2f0a", chunks: ["#c8964a", "#6e4312", "#ddb070", "#a8742e"], flecks: "#f1d79a", oil: "#9a4a0e", wall: "#f1e5d2", props: ["ginger", "chilli"] },
  mango: { base: "#b4521a", deep: "#702f0a", chunks: ["#e3a24a", "#c66a22", "#f0bf6a", "#8a2a12"], flecks: "#f3d68a", oil: "#b8420e", wall: "#f5e6cf", props: ["mango", "chilli"] },
  lemon: { base: "#a07a1c", deep: "#5e4508", chunks: ["#e3c04a", "#c79a22", "#f2d76a", "#8a2a12"], flecks: "#f6e6a0", oil: "#a8620e", wall: "#f4eed2", props: ["lemon", "chilli"] },
};

export function pickleKind(slug: string, name = ""): PickleKind {
  const s = `${slug} ${name}`.toLowerCase();
  if (/tomat|tamata|thokku/.test(s)) return "tomato";
  if (/usiri|amla|nellikai|gooseberr/.test(s)) return "usiri";
  if (/gongura|sorrel/.test(s)) return "gongura";
  if (/pudina|mint/.test(s)) return "pudina";
  if (/allam|ginger|inji/.test(s)) return "allam";
  if (/mirch|chill|mirapa/.test(s)) return "pandu-mirchi";
  if (/lemon|nimma|lime/.test(s)) return "lemon";
  return "mango";
}

export type CookieRecipe = { dough: string; edge: string; dark: string; bits: string; bitShape: "chip" | "crystal" | "flake" | "slice" | "none"; wall: string };

export const cookieRecipes: Record<CookieKind, CookieRecipe> = {
  butter: { dough: "#eac07a", edge: "#c98a3a", dark: "#a8691f", bits: "#f6dda4", bitShape: "none", wall: "#f5ead8" },
  "choco-chip": { dough: "#dba35c", edge: "#b8752e", dark: "#8d5216", bits: "#3b2314", bitShape: "chip", wall: "#f1e4d4" },
  ragi: { dough: "#7d4b3b", edge: "#5a3226", dark: "#3e2018", bits: "#f3e6d0", bitShape: "crystal", wall: "#efe2d8" },
  oats: { dough: "#d6a45e", edge: "#b07a34", dark: "#8a5a1f", bits: "#f1dfb4", bitShape: "flake", wall: "#f2e8d6" },
  almond: { dough: "#e4b66f", edge: "#c08236", dark: "#97601d", bits: "#f6e3bd", bitShape: "slice", wall: "#f4e9d8" },
  coconut: { dough: "#ebc683", edge: "#c99447", dark: "#a36f25", bits: "#fffaf0", bitShape: "flake", wall: "#f6eedf" },
  jaggery: { dough: "#bd7c3c", edge: "#94571f", dark: "#6c3a10", bits: "#e9c98e", bitShape: "crystal", wall: "#f1e3d0" },
};

export function cookieKind(slug: string, name = ""): CookieKind {
  const s = `${slug} ${name}`.toLowerCase();
  if (/choc/.test(s)) return "choco-chip";
  if (/ragi|millet/.test(s)) return "ragi";
  if (/oat/.test(s)) return "oats";
  if (/almond|badam/.test(s)) return "almond";
  if (/coconut|kobbari/.test(s)) return "coconut";
  if (/jagg|bellam|atta|wheat/.test(s)) return "jaggery";
  return "butter";
}

/* ───────────── setting: wall, light and wooden table ───────────── */

/** Back wall, window light and a wooden table top from `tableY` down. Draws into a w×h box. */
export function Setting({ id, w, h, tableY, wall, wood = "#8a5a34", seed = "t" }: { id: string; w: number; h: number; tableY: number; wall: string; wood?: string; seed?: string }) {
  const rnd = seeded(seed);
  const grain = Array.from({ length: 9 }, (_, i) => {
    const y = tableY + 10 + ((h - tableY) / 9) * i + rnd() * 6;
    const a = 3 + rnd() * 5;
    return `M -10 ${r2(y)} C ${r2(w * 0.25)} ${r2(y - a)}, ${r2(w * 0.5)} ${r2(y + a)}, ${r2(w * 0.75)} ${r2(y - a / 2)} S ${w + 10} ${r2(y + a)}, ${w + 10} ${r2(y)}`;
  });
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall} />
          <stop offset="1" stopColor={wall} stopOpacity=".78" />
        </linearGradient>
        <radialGradient id={`${id}-light`} cx=".22" cy=".12" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wood} />
          <stop offset="1" stopColor="#4a2a14" />
        </linearGradient>
        <linearGradient id={`${id}-vig`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a1608" stopOpacity=".22" />
          <stop offset=".2" stopColor="#2a1608" stopOpacity="0" />
          <stop offset=".8" stopColor="#2a1608" stopOpacity="0" />
          <stop offset="1" stopColor="#2a1608" stopOpacity=".22" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${id}-wall)`} />
      <rect width={w} height={tableY} fill="#5a3010" opacity=".06" />
      <rect y={tableY} width={w} height={h - tableY} fill={`url(#${id}-wood)`} />
      <g stroke="#2e1606" strokeOpacity=".22" strokeWidth="1.4" fill="none">{grain.map((d, i) => <path key={i} d={d} />)}</g>
      <rect y={tableY} width={w} height="3" fill="#c9915a" opacity=".55" />
      <rect y={tableY + 3} width={w} height="10" fill="#2e1606" opacity=".18" />
      <rect width={w} height={h} fill={`url(#${id}-light)`} />
      <rect width={w} height={h} fill={`url(#${id}-vig)`} />
    </g>
  );
}

/** Soft contact shadow. */
export const Shadow = ({ cx, cy, rx, ry = rx * 0.14, o = 0.35 }: { cx: number; cy: number; rx: number; ry?: number; o?: number }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#1e0d03" opacity={o} />
);

/* ───────────── the heart mark, small, for labels ───────────── */

const HEART = "M0 12 C-8 6.5 -12 2 -12 -3 C-12 -7 -9 -10 -5.5 -10 C-3 -10 -1.2 -8.6 0 -6.4 C1.2 -8.6 3 -10 5.5 -10 C9 -10 12 -7 12 -3 C12 2 8 6.5 0 12 Z";
export const HeartMark = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={HEART} fill="#5e260b" stroke="#d81b60" strokeWidth="1.6" />
    <ellipse cx="-4.5" cy="-3.5" rx="3.2" ry="2" fill="#c06a2b" transform="rotate(-30 -4.5 -3.5)" />
    <path d="M1 -4 C-.5 -1 .5 3 3.5 4.2" stroke="#f4e4c1" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <circle cx="5.5" cy="-3.5" r="2.2" fill="#d6953f" />
    <ellipse cx="-3" cy="3.5" rx="2.4" ry="1.6" fill="#89ad35" />
  </g>
);

/* ───────────── label ───────────── */

function labelLines(name: string) {
  const m = name.match(/^(.*?)\s+(pickle|pachadi|pachchadi|achar|cookies?|biscuits?)$/i);
  return m ? { main: m[1], sub: m[2].toUpperCase() } : { main: name, sub: "" };
}

/** Curved paper label, centred on x=0. `w` wide, `h` tall, top at `y`. */
export function JarLabel({ id, name, localName, y, w, h, paper = "#fbf3e3", ink = "#5a2410", accent = "#a8681a" }: { id: string; name: string; localName?: string; y: number; w: number; h: number; paper?: string; ink?: string; accent?: string }) {
  const { main, sub } = labelLines(name);
  const hw = w / 2, bow = 6;
  const size = Math.min(19, (w - 22) / Math.max(4, main.length * 0.56));
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-lab`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".22" />
          <stop offset=".18" stopColor="#000" stopOpacity="0" />
          <stop offset=".75" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
      </defs>
      <path d={`M ${-hw} ${y} Q 0 ${y + bow} ${hw} ${y} L ${hw} ${y + h} Q 0 ${y + h + bow} ${-hw} ${y + h} Z`} fill={paper} />
      <path d={`M ${-hw + 5} ${y + 5} Q 0 ${y + bow + 5} ${hw - 5} ${y + 5} L ${hw - 5} ${y + h - 5} Q 0 ${y + h + bow - 5} ${-hw + 5} ${y + h - 5} Z`} fill="none" stroke={accent} strokeWidth="1" strokeOpacity=".8" />
      <HeartMark x={0} y={y + 17} s={0.78} />
      <text x="0" y={y + 35} textAnchor="middle" fill={accent} fontSize="7" letterSpacing="2.6" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">ANNAMAYI</text>
      <text x="0" y={y + h * 0.5 + size * 0.75 + (sub ? -2 : 4)} textAnchor="middle" fill={ink} fontSize={r2(size)} fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">{main}</text>
      {sub && <text x="0" y={y + h * 0.5 + size * 0.75 + 11} textAnchor="middle" fill={ink} fontSize="7.5" letterSpacing="2.4" fontFamily="Georgia, serif">{sub}</text>}
      {localName && <text x="0" y={y + h - 11} textAnchor="middle" fill={accent} fontSize="10.5" fontFamily="'Nirmala UI', 'Noto Sans Telugu', 'Gautami', sans-serif">{localName}</text>}
      <path d={`M ${-hw} ${y} Q 0 ${y + bow} ${hw} ${y} L ${hw} ${y + h} Q 0 ${y + h + bow} ${-hw} ${y + h} Z`} fill={`url(#${id}-lab)`} />
    </g>
  );
}

/* ───────────── glass pickle jar ───────────── */

/**
 * A glass jar standing with its base centre at (0,0): 160 wide, about 235 tall. Contents are drawn by `kind`.
 * Place it with a transform.
 */
export function PickleJar({ id, kind, name, localName, seed }: { id: string; kind: PickleKind; name?: string; localName?: string; seed: string }) {
  const r = pickleRecipes[kind];
  const rnd = seeded(seed);
  const level = -150;
  const body = "M -62 -186 L -62 -179 Q -80 -173 -80 -150 L -80 -16 Q -80 0 -62 0 L 62 0 Q 80 0 80 -16 L 80 -150 Q 80 -173 62 -179 L 62 -186 Z";
  const inner = "M -74 -150 Q -74 -167 -57 -172 L 57 -172 Q 74 -167 74 -150 L 74 -14 Q 74 -5 62 -5 L -62 -5 Q -74 -5 -74 -14 Z";
  const chunks = Array.from({ length: 70 }, () => {
    const x = -72 + rnd() * 144, y = level + 6 + rnd() * 138;
    return { x: r2(x), y: r2(y), rx: r2(5 + rnd() * 9), ry: r2(3 + rnd() * 6), rot: Math.round(rnd() * 180), c: r.chunks[Math.floor(rnd() * r.chunks.length)], o: r2(0.75 + rnd() * 0.25) };
  });
  const flecks = Array.from({ length: 46 }, () => ({ x: r2(-72 + rnd() * 144), y: r2(level + 4 + rnd() * 140), r: r2(0.9 + rnd() * 1.4) }));
  return (
    <g>
      <defs>
        <clipPath id={`${id}-in`}><path d={inner} /></clipPath>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={r.base} />
          <stop offset="1" stopColor={r.deep} />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a0a02" stopOpacity=".42" />
          <stop offset=".1" stopColor="#fff" stopOpacity=".18" />
          <stop offset=".22" stopColor="#fff" stopOpacity="0" />
          <stop offset=".72" stopColor="#fff" stopOpacity="0" />
          <stop offset=".86" stopColor="#fff" stopOpacity=".16" />
          <stop offset="1" stopColor="#1a0a02" stopOpacity=".5" />
        </linearGradient>
        <linearGradient id={`${id}-hl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".15" stopColor="#fff" stopOpacity=".75" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-cloth`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <rect width="14" height="14" fill="#f7efe3" />
          <rect width="14" height="7" fill="#b3321e" opacity=".55" />
          <rect width="7" height="14" fill="#b3321e" opacity=".55" />
        </pattern>
        <radialGradient id={`${id}-clothshade`} cx=".35" cy=".2" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </radialGradient>
      </defs>
      <Shadow cx={6} cy={0} rx={96} ry={11} o={0.38} />
      {/* contents */}
      <g clipPath={`url(#${id}-in)`}>
        <rect x="-80" y={level} width="160" height="160" fill={`url(#${id}-fill)`} />
        {chunks.map((c, i) => <ellipse key={i} cx={c.x} cy={c.y} rx={c.rx} ry={c.ry} transform={`rotate(${c.rot} ${c.x} ${c.y})`} fill={c.c} opacity={c.o} />)}
        {chunks.slice(0, 26).map((c, i) => <ellipse key={`h${i}`} cx={c.x - c.rx * 0.3} cy={c.y - c.ry * 0.35} rx={r2(c.rx * 0.4)} ry={r2(c.ry * 0.3)} fill="#fff" opacity=".16" />)}
        {flecks.map((f, i) => <circle key={`f${i}`} cx={f.x} cy={f.y} r={f.r} fill={r.flecks} opacity=".85" />)}
        {/* oil layer */}
        <rect x="-80" y={level - 14} width="160" height="16" fill={r.oil} opacity=".78" />
        <rect x="-80" y={level - 14} width="160" height="3" fill="#ffd9a0" opacity=".35" />
        <rect x="-80" y={level - 30} width="160" height="16" fill="#fff" opacity=".05" />
      </g>
      {/* glass */}
      <path d={body} fill={`url(#${id}-glass)`} />
      <rect x="-66" y="-160" width="9" height="138" rx="4.5" fill={`url(#${id}-hl)`} />
      <rect x="-50" y="-150" width="3" height="90" rx="1.5" fill="#fff" opacity=".25" />
      <rect x="60" y="-150" width="4" height="120" rx="2" fill="#fff" opacity=".22" />
      <ellipse cx="0" cy="-5" rx="70" ry="4" fill="#fff" opacity=".18" />
      <path d={body} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" />
      <path d={body} fill="none" stroke="#2a1205" strokeOpacity=".22" strokeWidth=".8" />
      {/* label */}
      {name && <JarLabel id={`${id}-l`} name={name} localName={localName} y={-128} w={128} h={92} />}
      {/* cloth cover tied with twine */}
      <path d="M -70 -186 Q -79 -170 -86 -156 L -64 -162 L -46 -153 L -25 -162 L 0 -152 L 25 -162 L 46 -153 L 64 -162 L 86 -156 Q 79 -170 70 -186 Q 70 -216 0 -219 Q -70 -216 -70 -186 Z" fill={`url(#${id}-cloth)`} />
      <path d="M -70 -186 Q -79 -170 -86 -156 L -64 -162 L -46 -153 L -25 -162 L 0 -152 L 25 -162 L 46 -153 L 64 -162 L 86 -156 Q 79 -170 70 -186 Q 70 -216 0 -219 Q -70 -216 -70 -186 Z" fill={`url(#${id}-clothshade)`} />
      <path d="M -46 -153 L -40 -182 M 0 -152 L 0 -182 M 46 -153 L 40 -182" stroke="#5a1a0a" strokeOpacity=".18" strokeWidth="2" />
      <path d="M -71 -188 Q 0 -178 71 -188 L 71 -181 Q 0 -171 -71 -181 Z" fill="#c9a46a" />
      <path d="M -71 -188 Q 0 -178 71 -188" stroke="#8a6630" strokeWidth="1" fill="none" />
      <path d="M -60 -184 l 4 3 M -45 -182 l 4 3 M -30 -181 l 4 3 M -15 -180 l 4 3 M 0 -180 l 4 3 M 15 -180 l 4 3 M 30 -181 l 4 3 M 45 -182 l 4 3" stroke="#8a6630" strokeWidth="1" />
      <path d="M 52 -182 q 10 -10 18 -2 q -8 6 -18 2 z M 52 -182 q 4 14 -6 22 M 54 -182 q 10 12 6 24" fill="none" stroke="#b08a4e" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

/* ───────────── cookies ───────────── */

/** One cookie seen at an angle (lying on a surface), centred on (0,0), radius `r`. */
export function Cookie({ id, kind, r = 40, seed, tilt = 0.52 }: { id: string; kind: CookieKind; r?: number; seed: string; tilt?: number }) {
  const c = cookieRecipes[kind];
  const rnd = seeded(seed);
  const ry = r * tilt, thick = r * 0.2;
  const n = 26;
  const edge = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 1 + (rnd() - 0.5) * 0.07;
    return [r2(Math.cos(a) * r * k), r2(Math.sin(a) * ry * k)];
  });
  const top = `M ${edge.map((p) => p.join(" ")).join(" L ")} Z`;
  const bits = c.bitShape === "none" ? [] : Array.from({ length: c.bitShape === "chip" ? 9 : 14 }, () => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.78;
    return { x: r2(Math.cos(a) * r * d), y: r2(Math.sin(a) * ry * d), s: r2(r * (0.05 + rnd() * 0.06)), rot: Math.round(rnd() * 180) };
  });
  const cracks = Array.from({ length: 4 }, () => {
    const a = rnd() * Math.PI * 2, d = 0.2 + rnd() * 0.45, len = r * (0.18 + rnd() * 0.2);
    const x = Math.cos(a) * r * d, y = Math.sin(a) * ry * d;
    return `M ${r2(x)} ${r2(y)} q ${r2(len * 0.4)} ${r2(-len * 0.2 * tilt)} ${r2(len)} ${r2(len * 0.15 * tilt)}`;
  });
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-ck`} cx=".42" cy=".38" r=".7">
          <stop offset="0" stopColor={c.dough} />
          <stop offset=".75" stopColor={c.dough} />
          <stop offset="1" stopColor={c.edge} />
        </radialGradient>
      </defs>
      <ellipse cx={r * 0.08} cy={thick + ry * 0.35} rx={r * 1.02} ry={ry * 0.75} fill="#1e0d03" opacity=".28" />
      <path d={`M ${-r} 0 L ${-r} ${thick} A ${r} ${ry} 0 0 0 ${r} ${thick} L ${r} 0 Z`} fill={c.edge} />
      <path d={`M ${-r} ${thick * 0.5} A ${r} ${ry} 0 0 0 ${r} ${thick * 0.5}`} stroke={c.dark} strokeOpacity=".35" fill="none" strokeWidth="1" />
      <path d={top} fill={`url(#${id}-ck)`} />
      {kind === "butter" && [0.78, 0.55, 0.32].map((k) => <ellipse key={k} rx={r * k} ry={ry * k} fill="none" stroke={c.edge} strokeOpacity=".55" strokeWidth={r * 0.035} strokeDasharray={`${r * 0.12} ${r * 0.06}`} />)}
      {cracks.map((d, i) => <path key={i} d={d} stroke={c.dark} strokeOpacity=".45" strokeWidth={r * 0.03} fill="none" strokeLinecap="round" />)}
      {bits.map((b, i) =>
        c.bitShape === "chip" ? <path key={i} d={`M ${b.x - b.s} ${b.y + b.s * 0.5} L ${b.x} ${b.y - b.s} L ${b.x + b.s} ${b.y + b.s * 0.5} Z`} fill={c.bits} />
        : c.bitShape === "crystal" ? <rect key={i} x={b.x} y={b.y} width={b.s * 0.7} height={b.s * 0.7} transform={`rotate(${b.rot} ${b.x} ${b.y})`} fill={c.bits} opacity=".9" />
        : c.bitShape === "slice" ? <ellipse key={i} cx={b.x} cy={b.y} rx={b.s * 1.6} ry={b.s * 0.7} transform={`rotate(${b.rot} ${b.x} ${b.y})`} fill={c.bits} stroke={c.edge} strokeWidth={r * 0.015} />
        : <ellipse key={i} cx={b.x} cy={b.y} rx={b.s * 1.3} ry={b.s * 0.55} transform={`rotate(${b.rot} ${b.x} ${b.y})`} fill={c.bits} opacity=".9" />,
      )}
      <ellipse cx={-r * 0.3} cy={-ry * 0.35} rx={r * 0.35} ry={ry * 0.22} fill="#fff" opacity=".14" />
    </g>
  );
}

/** A neat stack of cookies, bottom centre at (0,0). */
export function CookieStack({ id, kind, r = 44, count = 4, seed }: { id: string; kind: CookieKind; r?: number; count?: number; seed: string }) {
  const step = r * 0.27;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${r2((i % 2 ? 1 : -1) * r * 0.04)} ${r2(-i * step - r * 0.3)})`}>
          <Cookie id={`${id}-${i}`} kind={kind} r={r} seed={`${seed}${i}`} />
        </g>
      ))}
    </g>
  );
}

/** A glass cookie jar with a gold lid, base centre at (0,0); about 190 wide, 250 tall. */
export function CookieJar({ id, kind, name, seed }: { id: string; kind: CookieKind; name?: string; seed: string }) {
  const body = "M -84 -196 L -84 -184 Q -96 -178 -96 -160 L -96 -18 Q -96 0 -78 0 L 78 0 Q 96 0 96 -18 L 96 -160 Q 96 -178 84 -184 L 84 -196 Z";
  return (
    <g>
      <defs>
        <clipPath id={`${id}-in`}><path d="M -90 -160 Q -90 -174 -78 -178 L 78 -178 Q 90 -174 90 -160 L 90 -16 Q 90 -6 78 -6 L -78 -6 Q -90 -6 -90 -16 Z" /></clipPath>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a0a02" stopOpacity=".3" />
          <stop offset=".1" stopColor="#fff" stopOpacity=".25" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".75" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".9" stopColor="#fff" stopOpacity=".22" />
          <stop offset="1" stopColor="#1a0a02" stopOpacity=".36" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8d98a" />
          <stop offset=".35" stopColor="#d99a2b" />
          <stop offset=".6" stopColor="#f2c562" />
          <stop offset="1" stopColor="#8f5a14" />
        </linearGradient>
      </defs>
      <Shadow cx={6} cy={0} rx={112} ry={12} o={0.36} />
      <path d={body} fill="#fff" opacity=".18" />
      <g clipPath={`url(#${id}-in)`}>
        {Array.from({ length: 7 }, (_, row) =>
          Array.from({ length: 3 }, (_, col) => (
            <g key={`${row}-${col}`} transform={`translate(${-56 + col * 56 + (row % 2) * 22} ${-14 - row * 23}) rotate(${((row * 3 + col) % 5) * 9 - 18})`}>
              <Cookie id={`${id}-c${row}${col}`} kind={kind} r={36} seed={`${seed}${row}${col}`} tilt={0.42} />
            </g>
          )),
        )}
      </g>
      <path d={body} fill={`url(#${id}-glass)`} />
      <rect x="-82" y="-166" width="10" height="148" rx="5" fill="#fff" opacity=".45" />
      <rect x="74" y="-160" width="4" height="130" rx="2" fill="#fff" opacity=".25" />
      <path d={body} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.6" />
      <path d={body} fill="none" stroke="#2a1205" strokeOpacity=".2" strokeWidth=".8" />
      {name && <JarLabel id={`${id}-l`} name={name} y={-122} w={132} h={84} paper="#f3e1c2" />}
      {/* lid */}
      <rect x="-90" y="-222" width="180" height="30" rx="7" fill={`url(#${id}-gold)`} />
      {Array.from({ length: 22 }, (_, i) => <rect key={i} x={-86 + i * 8} y="-219" width="2" height="24" fill="#8f5a14" opacity=".25" />)}
      <ellipse cx="0" cy="-222" rx="90" ry="7" fill="#f8d98a" />
      <ellipse cx="0" cy="-222" rx="80" ry="5" fill="#e3ab42" />
      <ellipse cx="0" cy="-232" rx="22" ry="6" fill="#d99a2b" />
      <rect x="-22" y="-240" width="44" height="9" rx="3" fill={`url(#${id}-gold)`} />
      <ellipse cx="0" cy="-240" rx="22" ry="5" fill="#f8d98a" />
    </g>
  );
}

/* ───────────── props for the table ───────────── */

export function PropItem({ id, kind, seed = "p" }: { id: string; kind: Prop; seed?: string }) {
  switch (kind) {
    case "tomato":
      return (
        <g>
          <defs><radialGradient id={`${id}-t`} cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#ff7a55" /><stop offset=".55" stopColor="#d4321c" /><stop offset="1" stopColor="#7e1408" /></radialGradient></defs>
          <Shadow cx={3} cy={22} rx={28} ry={5} />
          <ellipse cx="0" cy="0" rx="28" ry="24" fill={`url(#${id}-t)`} />
          <ellipse cx="-9" cy="-9" rx="7" ry="4" fill="#fff" opacity=".45" transform="rotate(-25 -9 -9)" />
          <path d="M0 -22 l -9 -2 l 6 4 l -8 5 l 10 -3 l 1 7 l 3 -7 l 9 3 l -6 -6 l 7 -3 l -9 0 z" fill="#3f7a2a" />
          <path d="M0 -24 q 1 -6 4 -8" stroke="#3f7a2a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "amla":
      return (
        <g>
          <defs><radialGradient id={`${id}-a`} cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#f4f6b8" /><stop offset=".6" stopColor="#c3c766" /><stop offset="1" stopColor="#7d8a2a" /></radialGradient></defs>
          <Shadow cx={2} cy={19} rx={22} ry={4} />
          <circle r="21" fill={`url(#${id}-a)`} />
          {[-12, -4, 4, 12].map((x) => <path key={x} d={`M ${x} -19 Q ${x * 1.5} 0 ${x} 19`} stroke="#8a9536" strokeOpacity=".45" fill="none" strokeWidth="1" />)}
          <ellipse cx="-7" cy="-8" rx="6" ry="3.5" fill="#fff" opacity=".5" transform="rotate(-30 -7 -8)" />
        </g>
      );
    case "chilli":
      return (
        <g>
          <defs><linearGradient id={`${id}-c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0402a" /><stop offset=".6" stopColor="#b3180c" /><stop offset="1" stopColor="#6e0a04" /></linearGradient></defs>
          <Shadow cx={4} cy={9} rx={44} ry={4} />
          <path d="M -40 0 C -30 -12 0 -12 30 -4 C 40 -1 46 4 50 10 C 40 6 30 8 18 8 C 0 9 -26 8 -40 4 Z" fill={`url(#${id}-c)`} />
          <path d="M -30 -4 C -10 -10 10 -9 30 -3" stroke="#fff" strokeOpacity=".4" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M -40 2 q -6 -2 -8 -8 q -2 -6 -8 -8" stroke="#3f6a22" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M -44 -2 q 4 -6 10 -4 q -2 6 -10 4 z" fill="#4f7f2a" />
        </g>
      );
    case "garlic":
      return (
        <g>
          <defs><radialGradient id={`${id}-g`} cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#d9c8a8" /></radialGradient></defs>
          <Shadow cx={2} cy={16} rx={20} ry={4} />
          <path d="M 0 -22 C 6 -14 22 -8 20 4 C 18 16 6 18 0 18 C -6 18 -18 16 -20 4 C -22 -8 -6 -14 0 -22 Z" fill={`url(#${id}-g)`} />
          <path d="M 0 -18 C -4 -6 -4 8 0 18 M -10 -8 C -14 2 -12 10 -8 16 M 10 -8 C 14 2 12 10 8 16" stroke="#b8a27a" strokeOpacity=".7" fill="none" strokeWidth="1" />
        </g>
      );
    case "ginger":
      return (
        <g>
          <defs><linearGradient id={`${id}-gi`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9c48a" /><stop offset="1" stopColor="#a87a3e" /></linearGradient></defs>
          <Shadow cx={4} cy={16} rx={52} ry={5} />
          <path d="M -46 8 C -50 -4 -38 -12 -28 -8 C -26 -20 -10 -24 -4 -12 C 4 -26 22 -22 22 -8 C 34 -14 50 -4 44 8 C 40 18 -40 20 -46 8 Z" fill={`url(#${id}-gi)`} />
          <path d="M -28 -8 C -24 2 -24 10 -26 14 M -4 -12 C 0 0 -2 10 -4 15 M 22 -8 C 24 2 22 10 20 15" stroke="#8a6030" strokeOpacity=".5" strokeWidth="1.2" fill="none" />
          <path d="M -36 4 q 6 -2 10 1 M 0 2 q 6 -2 10 1 M 28 2 q 5 -2 9 1" stroke="#7a5022" strokeOpacity=".4" fill="none" />
          <ellipse cx="-14" cy="-8" rx="10" ry="3" fill="#fff" opacity=".3" />
        </g>
      );
    case "mint":
    case "gongura": {
      const mint = kind === "mint";
      const rnd = seeded(seed + kind);
      const leaves = Array.from({ length: mint ? 7 : 5 }, (_, i) => ({ t: i, side: i % 2 ? 1 : -1, len: (mint ? 20 : 30) - i * (mint ? 1.6 : 2.5), rot: (rnd() - 0.5) * 12 }));
      return (
        <g>
          <defs><linearGradient id={`${id}-lf`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={mint ? "#7fc24a" : "#4f7a2a"} /><stop offset="1" stopColor={mint ? "#2f6a1e" : "#1f3d12"} /></linearGradient></defs>
          <Shadow cx={10} cy={6} rx={50} ry={5} o={0.25} />
          <path d="M -50 4 C -20 0 10 -6 46 -14" stroke={mint ? "#4f8a2a" : "#8a2a1a"} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {leaves.map((l) => {
            const x = -40 + l.t * (mint ? 13 : 18), y = 3 - l.t * (mint ? 2.6 : 3.4);
            const ang = l.side * (mint ? 55 : 48) - 20 + l.rot;
            return (
              <g key={l.t} transform={`translate(${r2(x)} ${r2(y)}) rotate(${r2(ang)})`}>
                {mint
                  ? <path d={`M0 0 C ${l.len * 0.3} ${-l.len * 0.45} ${l.len * 0.85} ${-l.len * 0.4} ${l.len} 0 C ${l.len * 0.85} ${l.len * 0.4} ${l.len * 0.3} ${l.len * 0.45} 0 0 Z`} fill={`url(#${id}-lf)`} />
                  : <path d={`M0 0 C ${l.len * 0.2} ${-l.len * 0.3} ${l.len * 0.5} ${-l.len * 0.5} ${l.len * 0.62} ${-l.len * 0.36} L ${l.len * 0.55} ${-l.len * 0.12} C ${l.len * 0.8} ${-l.len * 0.2} ${l.len} ${-l.len * 0.05} ${l.len} 0 C ${l.len} ${l.len * 0.05} ${l.len * 0.8} ${l.len * 0.2} ${l.len * 0.55} ${l.len * 0.12} L ${l.len * 0.62} ${l.len * 0.36} C ${l.len * 0.5} ${l.len * 0.5} ${l.len * 0.2} ${l.len * 0.3} 0 0 Z`} fill={`url(#${id}-lf)`} />}
                <path d={`M0 0 L ${l.len * 0.9} 0`} stroke={mint ? "#cfe8a8" : "#a8402a"} strokeOpacity=".6" strokeWidth=".9" />
              </g>
            );
          })}
        </g>
      );
    }
    case "mango":
      return (
        <g>
          <defs><radialGradient id={`${id}-m`} cx=".35" cy=".35" r=".8"><stop offset="0" stopColor="#c8e06a" /><stop offset=".6" stopColor="#6a9a2a" /><stop offset="1" stopColor="#3a5e14" /></radialGradient></defs>
          <Shadow cx={3} cy={22} rx={36} ry={5} />
          <path d="M -34 4 C -36 -18 -10 -26 10 -22 C 32 -18 40 0 30 14 C 20 26 -30 26 -34 4 Z" fill={`url(#${id}-m)`} />
          <ellipse cx="-10" cy="-10" rx="10" ry="4" fill="#fff" opacity=".35" transform="rotate(-15 -10 -10)" />
        </g>
      );
    case "lemon":
      return (
        <g>
          <defs><radialGradient id={`${id}-le`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff6a0" /><stop offset=".6" stopColor="#efcf2a" /><stop offset="1" stopColor="#b08c0a" /></radialGradient></defs>
          <Shadow cx={3} cy={18} rx={28} ry={4} />
          <path d="M -30 0 C -26 -18 26 -18 30 0 C 26 18 -26 18 -30 0 Z" fill={`url(#${id}-le)`} />
        </g>
      );
    case "cookie":
      return <Cookie id={id} kind="butter" r={30} seed={seed} />;
  }
}

/** Scatter of mustard seeds / crumbs on the table. */
export function Scatter({ seed, x, y, w, h, color = "#5a2a10", n = 18, size = 1.6 }: { seed: string; x: number; y: number; w: number; h: number; color?: string; n?: number; size?: number }) {
  const rnd = seeded(seed);
  return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={r2(x + rnd() * w)} cy={r2(y + rnd() * h)} r={r2(size * (0.6 + rnd() * 0.8))} fill={color} opacity=".8" />)}</g>;
}

export const Svg = ({ w, h, label, children, className = "", slice = true, view }: { w: number; h: number; label?: string; children: ReactNode; className?: string; slice?: boolean; view?: string }) => (
  <svg viewBox={view ?? `0 0 ${w} ${h}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`block h-full w-full ${className}`} preserveAspectRatio={slice ? "xMidYMid slice" : "xMidYMid meet"}>
    {children}
  </svg>
);
