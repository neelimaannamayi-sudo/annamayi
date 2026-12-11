/* Banner and tile illustrations, all drawn from Annamayi's own art kit (no outside images). */
import { useId } from "react";
import { CookieJar, CookieStack, Cookie, JarLabel, PickleJar, PropItem, Scatter, Setting, Shadow, Svg, cookieKind, pickleKind, type CookieKind, type PickleKind } from "./kit.tsx";

const useSvgId = (p: string) => `${p}${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

/** Homepage hero: the launch range on the kitchen table. */
export function HeroScene({ className = "" }: { className?: string }) {
  const id = useSvgId("hero");
  return (
    <Svg w={800} h={680} view="20 250 760 430" label="Annamayi pickles and cookies on a wooden kitchen table" className={className}>
      <Setting id={id} w={800} h={680} tableY={440} wall="#f3e4d0" seed="hero" />
      <g transform="translate(138 560) scale(.8)"><CookieJar id={`${id}cj`} kind="butter" name="Butter Cookies" seed="hero-c" /></g>
      <g transform="translate(320 566) scale(.98)"><PickleJar id={`${id}g`} kind="gongura" name="Gongura Pickle" localName="గోంగూర పచ్చడి" seed="hero-g" /></g>
      <g transform="translate(672 562) scale(.94)"><PickleJar id={`${id}m`} kind="pandu-mirchi" name="Pandu Mirchi Pickle" localName="పండు మిర్చి" seed="hero-m" /></g>
      <g transform="translate(498 588) scale(1.12)"><PickleJar id={`${id}t`} kind="tomato" name="Tomato Pickle" localName="టమాటా పచ్చడి" seed="hero-t" /></g>
      <g transform="translate(210 636)"><CookieStack id={`${id}cs`} kind="choco-chip" r={40} count={3} seed="hero-cs" /></g>
      <g transform="translate(76 640) rotate(-6)"><PropItem id={`${id}gi`} kind="ginger" /></g>
      <g transform="translate(372 650) rotate(4)"><PropItem id={`${id}ch`} kind="chilli" /></g>
      <g transform="translate(640 652) rotate(-4)"><PropItem id={`${id}mi`} kind="mint" seed="hero" /></g>
      <g transform="translate(752 640)"><PropItem id={`${id}am`} kind="amla" /></g>
      <Scatter seed="hero" x={260} y={640} w={300} h={26} color="#3a1a08" n={22} />
    </Svg>
  );
}

const PICKLE_ROW: [PickleKind, string, string][] = [
  ["tomato", "Tomato Pickle", "టమాటా"], ["usiri", "Usiri Pickle", "ఉసిరి"], ["pandu-mirchi", "Pandu Mirchi Pickle", "పండు మిర్చి"],
  ["gongura", "Gongura Pickle", "గోంగూర"], ["pudina", "Pudina Pickle", "పుదీనా"], ["allam", "Allam Pickle", "అల్లం"],
];
const COOKIE_ROW: [CookieKind, string][] = [["butter", "Butter Cookies"], ["ragi", "Ragi Jaggery Cookies"], ["choco-chip", "Chocolate Chip Cookies"], ["oats", "Oats Almond Cookies"]];

/** Wide banner for a category page. The left ~40% is kept calm for the heading. */
export function CategoryBanner({ slug, className = "" }: { slug: string; className?: string }) {
  const id = useSvgId("cb");
  const W = 1600, H = 560;
  if (slug === "pickles") {
    return (
      <Svg w={W} h={H} className={className}>
        <Setting id={id} w={W} h={H} tableY={380} wall="#f1dfca" seed="cat-pickles" />
        {PICKLE_ROW.map(([k, name, local], i) => (
          <g key={k} transform={`translate(${700 + i * 150} ${i % 2 ? 488 : 510}) scale(${i % 2 ? 0.82 : 0.9})`}>
            <PickleJar id={`${id}${i}`} kind={k} name={name} localName={local} seed={`cat${k}`} />
          </g>
        ))}
        <g transform="translate(640 530) rotate(-8)"><PropItem id={`${id}c`} kind="chilli" /></g>
        <g transform="translate(1530 528)"><PropItem id={`${id}a`} kind="amla" /></g>
        <g transform="translate(1110 540) rotate(5)"><PropItem id={`${id}m`} kind="mint" seed="cb" /></g>
      </Svg>
    );
  }
  if (slug === "cookies") {
    return (
      <Svg w={W} h={H} className={className}>
        <Setting id={id} w={W} h={H} tableY={380} wall="#f3e6d4" seed="cat-cookies" />
        <g transform="translate(860 500) scale(.86)"><CookieJar id={`${id}j1`} kind="butter" name="Butter Cookies" seed="cbj1" /></g>
        <g transform="translate(1300 494) scale(.8)"><CookieJar id={`${id}j2`} kind="ragi" name="Ragi Jaggery Cookies" seed="cbj2" /></g>
        <g transform="translate(1080 536)"><CookieStack id={`${id}s1`} kind="choco-chip" r={50} count={5} seed="cbs1" /></g>
        <g transform="translate(1500 540)"><CookieStack id={`${id}s2`} kind="oats" r={44} count={3} seed="cbs2" /></g>
        <g transform="translate(680 530)"><Cookie id={`${id}c1`} kind="almond" r={42} seed="cbc1" /></g>
        <Scatter seed="cbc" x={640} y={520} w={900} h={30} color="#b07a34" n={30} size={2.2} />
      </Svg>
    );
  }
  return <ComingSoonArt slug={slug} className={className} wide />;
}

/** Art for a category that isn't open yet: a sealed kraft parcel with a "coming soon" tag. */
export function ComingSoonArt({ slug, name, className = "", wide = false }: { slug: string; name?: string; className?: string; wide?: boolean }) {
  const id = useSvgId("cs");
  const W = wide ? 1600 : 400, H = wide ? 560 : 320;
  const cx = wide ? 1150 : 200, base = wide ? 500 : 290, s = wide ? 1.3 : 0.8;
  return (
    <Svg w={W} h={H} className={className}>
      <Setting id={id} w={W} h={H} tableY={wide ? 380 : 220} wall="#efe7dc" wood="#9a7454" seed={`soon${slug}`} />
      <g transform={`translate(${cx} ${base}) scale(${s})`}>
        <Shadow cx={8} cy={0} rx={130} ry={12} />
        <path d="M -120 -150 L 120 -150 L 120 0 L -120 0 Z" fill="#c9a06a" />
        <path d="M -120 -150 L -96 -186 L 144 -186 L 120 -150 Z" fill="#dcb880" />
        <path d="M 120 -150 L 144 -186 L 144 -36 L 120 0 Z" fill="#a87d48" />
        <path d="M -12 -150 L 12 -186 L 34 -186 L 10 -150 Z" fill="#c9a46a" opacity=".9" />
        <rect x="-12" y="-150" width="22" height="150" fill="#d8bb86" />
        {name && <JarLabel id={`${id}l`} name={name} y={-128} w={130} h={74} />}
        <g transform="translate(96 -126) rotate(14)">
          <path d="M -6 0 L 66 0 L 80 14 L 66 28 L -6 28 Z" fill="#b3321e" />
          <circle cx="2" cy="14" r="3.5" fill="#f7efe3" />
          <text x="38" y="19" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily="Georgia, serif" letterSpacing="1">SOON</text>
        </g>
      </g>
    </Svg>
  );
}

/** 5:3 tile art for the open categories. */
export function CategoryTileArt({ slug, className = "" }: { slug: string; className?: string }) {
  const id = useSvgId("ct");
  if (slug === "cookies") {
    return (
      <Svg w={500} h={300} className={className}>
        <Setting id={id} w={500} h={300} tableY={190} wall="#f3e6d4" seed="tile-cookies" />
        <g transform="translate(300 276) scale(.62)"><CookieJar id={`${id}j`} kind="butter" name="Butter Cookies" seed="tile-cj" /></g>
        <g transform="translate(150 280)"><CookieStack id={`${id}s`} kind="choco-chip" r={44} count={4} seed="tile-cs" /></g>
        <g transform="translate(430 282)"><CookieStack id={`${id}s2`} kind="ragi" r={34} count={2} seed="tile-cs2" /></g>
      </Svg>
    );
  }
  return (
    <Svg w={500} h={300} className={className}>
      <Setting id={id} w={500} h={300} tableY={190} wall="#f1dfca" seed="tile-pickles" />
      <g transform="translate(140 270) scale(.6)"><PickleJar id={`${id}a`} kind="gongura" name="Gongura Pickle" seed="tile-a" /></g>
      <g transform="translate(250 280) scale(.68)"><PickleJar id={`${id}b`} kind="tomato" name="Tomato Pickle" seed="tile-b" /></g>
      <g transform="translate(360 270) scale(.6)"><PickleJar id={`${id}c`} kind="pandu-mirchi" name="Pandu Mirchi Pickle" seed="tile-c" /></g>
      <g transform="translate(450 284) scale(.7)"><PropItem id={`${id}d`} kind="chilli" /></g>
      <g transform="translate(48 282) scale(.7)"><PropItem id={`${id}e`} kind="amla" /></g>
    </Svg>
  );
}

/** Kitchen page banner: a row of that kitchen's own products on the table. */
export function KitchenBanner({ items, className = "" }: { items: { slug: string; name: string; category: string }[]; className?: string }) {
  const id = useSvgId("kb");
  const W = 1600, H = 440;
  const row = items.slice(0, 7);
  const gap = row.length ? Math.min(190, 1300 / row.length) : 0;
  const start = W / 2 - ((row.length - 1) * gap) / 2;
  return (
    <Svg w={W} h={H} className={className}>
      <Setting id={id} w={W} h={H} tableY={290} wall="#f1e2cf" seed="kitchen" />
      {row.map((p, i) => (
        <g key={p.slug} transform={`translate(${start + i * gap} ${i % 2 ? 392 : 404}) scale(${i % 2 ? 0.6 : 0.65})`}>
          {p.category === "cookies" || p.category === "bakes"
            ? <CookieJar id={`${id}${i}`} kind={cookieKind(p.slug, p.name)} seed={p.slug} />
            : <PickleJar id={`${id}${i}`} kind={pickleKind(p.slug, p.name)} seed={p.slug} />}
        </g>
      ))}
      <Scatter seed="kb" x={200} y={410} w={1200} h={20} color="#3a1a08" n={30} />
    </Svg>
  );
}
