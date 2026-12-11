import { useId } from "react";
import type { Tone } from "@/lib/data.ts";
import { CookieJar, CookieStack, JarLabel, PickleJar, PropItem, Scatter, Setting, Shadow, Svg, cookieKind, cookieRecipes, pickleKind, pickleRecipes } from "./art/kit.tsx";

/** Brand colours per tone, still used for avatars, accents and coming-soon tiles. */
export const tones: Record<Tone, { bg: string; deep: string; soft: string; ink: string; label: string }> = {
  chilli: { bg: "#b3321e", deep: "#7d2112", soft: "#e9a08a", ink: "#3b0f08", label: "#fbf3e6" },
  turmeric: { bg: "#e2a128", deep: "#a56c0e", soft: "#f4d28b", ink: "#4a2f05", label: "#fffaf0" },
  leaf: { bg: "#3d6a3a", deep: "#244222", soft: "#9fbf8f", ink: "#16290f", label: "#f6f3e8" },
  ink: { bg: "#2b2521", deep: "#15110e", soft: "#6f625a", ink: "#1f1a17", label: "#f3ead9" },
  clay: { bg: "#d8c2a2", deep: "#9f7f55", soft: "#ecdcc4", ink: "#3d2c18", label: "#fffaf1" },
  plum: { bg: "#6b2f45", deep: "#43182a", soft: "#c48aa0", ink: "#2b0c18", label: "#fbf1f3" },
};

const W = 400, H = 500, TABLE = 322;

/**
 * Annamayi's own product picture, used until a kitchen uploads a real photo:
 * a labelled glass jar of the pickle (or a jar and stack of the cookie) on a wooden table, with its ingredients beside it.
 */
export default function ProductArt({
  slug, name, localName, category, className = "",
}: {
  slug: string; name: string; localName?: string; category: string; tone?: Tone; size?: "card" | "hero"; className?: string;
}) {
  const id = `pa${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  if (category === "cookies" || category === "bakes") {
    const kind = cookieKind(slug, name);
    return (
      <Svg w={W} h={H} label={name} className={className}>
        <Setting id={id} w={W} h={H} tableY={TABLE} wall={cookieRecipes[kind].wall} seed={slug} />
        <g transform="translate(236 432) scale(.94)"><CookieJar id={`${id}j`} kind={kind} name={name} seed={slug} /></g>
        <g transform="translate(86 446)"><CookieStack id={`${id}s`} kind={kind} r={46} count={4} seed={slug} /></g>
        <Scatter seed={slug} x={30} y={438} w={340} h={16} color={cookieRecipes[kind].edge} n={14} size={2} />
      </Svg>
    );
  }

  if (category === "pickles") {
    const kind = pickleKind(slug, name);
    const r = pickleRecipes[kind];
    const [a, b = a] = r.props;
    return (
      <Svg w={W} h={H} label={name} className={className}>
        <Setting id={id} w={W} h={H} tableY={TABLE} wall={r.wall} seed={slug} />
        <g transform="translate(200 432) scale(1.08)"><PickleJar id={`${id}j`} kind={kind} name={name} localName={localName} seed={slug} /></g>
        <g transform="translate(66 444) rotate(-8)"><PropItem id={`${id}a`} kind={a} seed={slug} /></g>
        <g transform="translate(338 448) rotate(10) scale(.9)"><PropItem id={`${id}b`} kind={b} seed={`${slug}b`} /></g>
        <Scatter seed={slug} x={120} y={440} w={170} h={14} color="#3a1a08" n={16} />
      </Svg>
    );
  }

  // Anything else (categories that are coming soon): a kraft pouch with the Annamayi label.
  return (
    <Svg w={W} h={H} label={name} className={className}>
      <Setting id={id} w={W} h={H} tableY={TABLE} wall="#f1e6d6" seed={slug} />
      <g transform="translate(200 432)">
        <Shadow cx={6} cy={0} rx={100} ry={11} />
        <path d="M -86 -250 L 86 -250 L 92 -20 Q 92 0 72 0 L -72 0 Q -92 0 -92 -20 Z" fill="#c9a06a" />
        <path d="M -86 -250 L 86 -250 L 86 -232 L -86 -232 Z" fill="#a87d48" />
        <path d="M -86 -238 L 86 -238" stroke="#8a6230" strokeDasharray="4 3" />
        <path d="M -92 -20 L -86 -250 L -70 -250 L -76 -10 Z" fill="#000" opacity=".08" />
        <JarLabel id={`${id}l`} name={name} localName={localName} y={-190} w={136} h={110} />
      </g>
    </Svg>
  );
}
