import type { Tone } from "@/lib/data.ts";

/**
 * Illustrated "packaging" artwork used until real product photos are uploaded.
 * Each product gets a vessel drawn for its category (jar, tin, handi, box…) and a paper label.
 */

export const tones: Record<Tone, { bg: string; deep: string; soft: string; ink: string; label: string }> = {
  chilli: { bg: "#b3321e", deep: "#7d2112", soft: "#e9a08a", ink: "#3b0f08", label: "#fbf3e6" },
  turmeric: { bg: "#e2a128", deep: "#a56c0e", soft: "#f4d28b", ink: "#4a2f05", label: "#fffaf0" },
  leaf: { bg: "#3d6a3a", deep: "#244222", soft: "#9fbf8f", ink: "#16290f", label: "#f6f3e8" },
  ink: { bg: "#2b2521", deep: "#15110e", soft: "#6f625a", ink: "#1f1a17", label: "#f3ead9" },
  clay: { bg: "#d8c2a2", deep: "#9f7f55", soft: "#ecdcc4", ink: "#3d2c18", label: "#fffaf1" },
  plum: { bg: "#6b2f45", deep: "#43182a", soft: "#c48aa0", ink: "#2b0c18", label: "#fbf1f3" },
};

function splitName(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= 14 || words.length === 1) return [name];
  let best = 1, diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (d < diff) { diff = d; best = i; }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

type Vessel = { body: React.ReactNode; label: { x: number; y: number; w: number; h: number } };

function vessel(category: string, c: (typeof tones)[Tone]): Vessel {
  switch (category) {
    case "pickles":
      return {
        body: (
          <g>
            <rect x="122" y="92" width="156" height="34" rx="6" fill={c.deep} />
            <rect x="118" y="120" width="164" height="12" rx="4" fill={c.ink} opacity=".35" />
            <path d="M110 140 Q110 128 124 128 H276 Q290 128 290 140 V318 Q290 340 266 340 H134 Q110 340 110 318 Z" fill="#fff" opacity=".2" />
            <path d="M110 140 Q110 128 124 128 H276 Q290 128 290 140 V318 Q290 340 266 340 H134 Q110 340 110 318 Z" fill="none" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <path d="M124 150 V300" stroke="#fff" strokeOpacity=".45" strokeWidth="8" strokeLinecap="round" />
            <path d="M200 92 q-30 -22 -6 -40" stroke={c.ink} strokeOpacity=".4" strokeWidth="2.5" fill="none" />
          </g>
        ),
        label: { x: 128, y: 190, w: 144, h: 96 },
      };
    case "podis-masalas":
      return {
        body: (
          <g>
            <rect x="120" y="96" width="160" height="26" rx="5" fill={c.deep} />
            <rect x="124" y="120" width="152" height="224" rx="10" fill={c.label} opacity=".18" stroke={c.label} strokeOpacity=".5" strokeWidth="3" />
            <path d="M124 140 H276 M124 324 H276" stroke={c.label} strokeOpacity=".45" strokeWidth="2" />
          </g>
        ),
        label: { x: 134, y: 178, w: 132, h: 110 },
      };
    case "sweets":
    case "millets-health": {
      const isMillet = category === "millets-health";
      return {
        body: isMillet ? (
          <g>
            <path d="M126 130 Q120 110 140 104 L170 112 Q200 98 230 112 L260 104 Q280 110 274 130 L290 320 Q292 344 268 344 H132 Q108 344 110 320 Z" fill={c.label} opacity=".2" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <path d="M140 132 Q200 146 260 132" stroke={c.deep} strokeWidth="6" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <ellipse cx="200" cy="318" rx="120" ry="22" fill={c.deep} opacity=".55" />
            {[ [150, 280], [200, 280], [250, 280], [175, 240], [225, 240], [200, 202] ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="27" fill={c.soft} />
                <circle cx={x - 8} cy={y - 9} r="6" fill="#fff" opacity=".35" />
                <circle cx={x + 6} cy={y + 4} r="2" fill={c.deep} opacity=".5" />
                <circle cx={x - 4} cy={y + 10} r="1.6" fill={c.deep} opacity=".5" />
              </g>
            ))}
          </g>
        ),
        label: isMillet ? { x: 132, y: 172, w: 136, h: 110 } : { x: 112, y: 96, w: 176, h: 76 },
      };
    }
    case "snacks":
      return {
        body: (
          <g>
            <path d="M118 108 H282 L276 136 Q290 230 278 330 Q276 344 262 344 H138 Q124 344 122 330 Q110 230 124 136 Z" fill={c.label} opacity=".2" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <path d="M118 108 H282" stroke={c.deep} strokeWidth="10" strokeLinecap="round" />
            <path d="M126 118 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6" stroke={c.label} strokeOpacity=".45" strokeWidth="2" fill="none" />
          </g>
        ),
        label: { x: 134, y: 184, w: 132, h: 104 },
      };
    case "ready-meals":
      return {
        body: (
          <g>
            <ellipse cx="200" cy="148" rx="96" ry="18" fill={c.deep} />
            <path d="M104 150 Q96 300 200 336 Q304 300 296 150 Z" fill={c.label} opacity=".2" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <path d="M100 150 Q200 176 300 150" stroke={c.label} strokeOpacity=".5" strokeWidth="5" fill="none" />
            <path d="M168 120 q-14 -20 4 -38 M200 116 q-14 -22 4 -44 M232 120 q-14 -20 4 -38" stroke={c.label} strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        ),
        label: { x: 132, y: 196, w: 136, h: 86 },
      };
    case "festive":
      return {
        body: (
          <g>
            <rect x="100" y="150" width="200" height="190" rx="8" fill={c.label} opacity=".16" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <rect x="92" y="128" width="216" height="34" rx="6" fill={c.deep} stroke={c.label} strokeOpacity=".4" strokeWidth="2" />
            <rect x="190" y="128" width="20" height="212" fill="#e2a128" opacity=".9" />
            <path d="M200 128 q-46 -48 -54 -8 q-2 16 54 8 q56 8 54 -8 q-8 -40 -54 8" fill="#e2a128" />
          </g>
        ),
        label: { x: 122, y: 206, w: 156, h: 92 },
      };
    default: // bakes
      return {
        body: (
          <g>
            <rect x="96" y="170" width="208" height="166" rx="10" fill={c.label} opacity=".2" stroke={c.label} strokeOpacity=".55" strokeWidth="3" />
            <path d="M96 170 L130 128 H270 L304 170" fill={c.deep} opacity=".8" />
            <path d="M130 128 L150 170 M270 128 L250 170" stroke={c.label} strokeOpacity=".4" strokeWidth="2" />
          </g>
        ),
        label: { x: 120, y: 200, w: 160, h: 100 },
      };
  }
}

export default function ProductArt({
  slug, name, localName, category, tone, size = "card", className = "",
}: {
  slug: string; name: string; localName?: string; category: string; tone: Tone; size?: "card" | "hero"; className?: string;
}) {
  const c = tones[tone];
  const { body, label } = vessel(category, c);
  const lines = splitName(name);
  const pid = `pat-${slug}`;

  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={name} className={`block h-full w-full ${className}`} preserveAspectRatio="xMidYMid meet" overflow="visible" style={{ overflow: "visible" }}>
      <defs>
        <pattern id={pid} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
          <circle cx="4" cy="4" r="1.6" fill={c.label} opacity=".16" />
          <path d="M16 18 q3 -6 6 0" stroke={c.label} strokeOpacity=".12" strokeWidth="1.4" fill="none" />
        </pattern>
        <radialGradient id={`${pid}-glow`} gradientUnits="userSpaceOnUse" cx="200" cy="160" r="420">
          <stop offset="0%" stopColor="#fff" stopOpacity=".18" />
          <stop offset="100%" stopColor="#000" stopOpacity=".12" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-400" width="1200" height="1200" fill={c.bg} />
      <rect x="-400" y="-400" width="1200" height="1200" fill={`url(#${pid})`} />
      <rect x="-400" y="-400" width="1200" height="1200" fill={`url(#${pid}-glow)`} />
      <ellipse cx="200" cy="350" rx="130" ry="14" fill="#000" opacity=".14" />
      {body}
      {(
        <g>
          <rect x={label.x} y={label.y} width={label.w} height={label.h} rx="6" fill={c.label} />
          <rect x={label.x + 5} y={label.y + 5} width={label.w - 10} height={label.h - 10} rx="4" fill="none" stroke={c.bg} strokeOpacity=".5" strokeWidth="1" strokeDasharray="2 3" />
          <text x="200" textAnchor="middle" fill={c.ink} style={{ fontFamily: "var(--font-display)", fontStyle: "italic" }}>
            {lines.map((l, i) => (
              <tspan key={i} x="200" y={label.y + label.h / 2 + (i - (lines.length - 1) / 2) * 19 + (localName ? -4 : 6)} fontSize={lines.length > 1 ? 17 : 19} fontWeight={500}>
                {l}
              </tspan>
            ))}
          </text>
          {localName && (
            <text x="200" y={label.y + label.h - 14} textAnchor="middle" fill={c.bg} fontSize="12" style={{ fontFamily: "var(--font-sans)" }}>
              {localName}
            </text>
          )}
        </g>
      )}
      <text x="22" y="380" fill={c.label} fillOpacity=".7" fontSize="10" letterSpacing="2.5" style={{ fontFamily: "var(--font-sans)" }}>
        HOME-MADE · ANNAMAYI
      </text>
    </svg>
  );
}
