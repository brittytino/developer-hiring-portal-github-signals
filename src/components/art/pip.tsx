import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Pip, the Crew penguin. One character, drawn from the same parts in every pose, so it can
 * turn up on any screen without a new image file. Light comes from the upper left: every
 * form has a base, a shadow on its right and a small highlight.
 */
export type PipPose =
  | "wave" | "code" | "search" | "celebrate" | "read" | "sleep" | "lost"
  | "mail" | "chat" | "calendar" | "trophy" | "point" | "shield" | "bell";

const C = {
  ink: "#262A5E", inkDeep: "#1A1D47", inkLight: "#3D438A", face: "#FFFFFF", faceShade: "#DDE3F8",
  blue: "#3A55FF", blueDeep: "#2438CC", blueLight: "#6F86FF", orange: "#FF9A3D", orangeDeep: "#EE7A1C",
  coral: "#FF6D5A", sun: "#FFC94A", sunDeep: "#F0A92B", mint: "#2CC592", paper: "#FFFFFF", paperShade: "#DCE2F5", eye: "#14163A",
};

type Eyes = "open" | "happy" | "closed" | "down" | "side" | "wide";

function Face({ eyes, beak = "closed", glasses }: { eyes: Eyes; beak?: "closed" | "open"; glasses?: boolean }) {
  const look = eyes === "down" ? [0, 4] : eyes === "side" ? [4, 0] : [0, 0];
  return (
    <>
      {/* head */}
      <path d="M118 24c36 0 62 25 62 59 0 33-26 55-60 55S60 116 60 83c0-34 24-59 58-59Z" fill={C.ink} />
      <path d="M150 32c19 10 30 28 30 51 0 33-26 55-60 55-12 0-23-3-32-8 44 4 78-22 78-60 0-15-6-28-16-38Z" fill={C.inkDeep} />
      <path d="M78 52c7-9 16-15 27-17" stroke={C.inkLight} strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* tuft */}
      <path d="M113 27c-5-9-3-16 4-20 0 6 3 9 7 10 4-3 8-3 12-1-5 3-7 7-8 12Z" fill={C.ink} />
      {/* face */}
      <path d="M120 68c7-11 17-16 28-14 14 3 21 16 19 32-3 25-23 42-47 42S76 111 73 86c-2-16 5-29 19-32 11-2 21 3 28 14Z" fill={C.face} />
      <path d="M160 62c6 6 8 14 7 24-3 25-23 42-47 42-9 0-17-2-24-6 36 2 60-21 64-60Z" fill={C.faceShade} />
      {/* cheeks */}
      <ellipse cx="88" cy="103" rx="8" ry="5" fill={C.coral} opacity=".45" />
      <ellipse cx="152" cy="103" rx="8" ry="5" fill={C.coral} opacity=".45" />
      {/* eyes */}
      {[98, 142].map((x) =>
        eyes === "happy" ? (
          <path key={x} d={`M${x - 8} 89q8-11 16 0`} stroke={C.eye} strokeWidth="5" strokeLinecap="round" fill="none" />
        ) : eyes === "closed" ? (
          <path key={x} d={`M${x - 8} 87q8 7 16 0`} stroke={C.eye} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        ) : (
          <g key={x} transform={`translate(${look[0]} ${look[1]})`}>
            <ellipse cx={x} cy="86" rx={eyes === "wide" ? 8 : 7} ry={eyes === "wide" ? 10.5 : 9} fill={C.eye} />
            <circle cx={x - 2.4} cy="82.4" r="2.6" fill="#fff" />
          </g>
        )
      )}
      {glasses && (
        <g fill="none" stroke={C.eye} strokeWidth="3.5">
          <circle cx="98" cy="87" r="16" fill="#fff" fillOpacity=".18" /><circle cx="142" cy="87" r="16" fill="#fff" fillOpacity=".18" />
          <path d="M114 85q6-4 12 0" />
        </g>
      )}
      {/* beak */}
      {beak === "open" && <path d="M108 105q12 22 24 0Z" fill={C.coral} />}
      <path d="M120 93c7 0 15 6 15 10 0 4-8 7-15 7s-15-3-15-7c0-4 8-10 15-10Z" fill={C.orange} />
      <path d="M135 103c0 4-8 7-15 7s-15-3-15-7c9 3 21 3 30 0Z" fill={C.orangeDeep} />
    </>
  );
}

function Body() {
  return (
    <>
      <path d="M78 208c-4 8-1 16 14 16h20c6 0 6-14-2-16ZM162 208c4 8 1 16-14 16h-20c-6 0-6-14 2-16Z" fill={C.orange} />
      <path d="M92 224h20c4 0 5-6 3-11-6 5-20 7-36 5 2 4 6 6 13 6ZM148 224h-20c-4 0-5-6-3-11 6 5 20 7 36 5-2 4-6 6-13 6Z" fill={C.orangeDeep} />
      <path d="M72 184c0 24 18 33 48 33s48-9 48-33Z" fill={C.ink} />
      <path d="M90 186c0 18 10 26 30 26s30-8 30-26Z" fill={C.face} />
      {/* hoodie */}
      <path d="M84 126c-14 14-20 40-19 66 0 6 4 9 10 9h90c6 0 10-3 10-9 1-26-5-52-19-66Z" fill={C.blue} />
      <path d="M156 126c14 14 20 40 19 66 0 6-4 9-10 9h-28c14-20 17-48 8-75Z" fill={C.blueDeep} />
      <path d="M66 184c30 6 78 6 108 0l1 8c0 6-4 9-10 9H75c-6 0-10-3-10-9Z" fill={C.blueDeep} />
      {/* hood, lying round the neck */}
      <path d="M76 128c4 18 22 25 44 25s40-7 44-25c-12 9-28 12-44 12s-32-3-44-12Z" fill={C.blueLight} />
      <path d="M108 150v16M132 150v13" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
    </>
  );
}

/** The mark from the logo, printed on the hoodie. */
const Mark = () => (
  <g transform="translate(120 177)">
    <path d="M5-8.6a10 10 0 1 0 0 17.2" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    <circle cx="9.5" r="3" fill="#fff" />
  </g>
);

/** Sleeve with a flipper at the end. */
function Arm({ d, end, angle = 0, right }: { d: string; end: [number, number]; angle?: number; right?: boolean }) {
  return (
    <>
      <ellipse cx={end[0]} cy={end[1]} rx="10" ry="15" transform={`rotate(${angle} ${end[0]} ${end[1]})`} fill={right ? C.inkDeep : C.ink} />
      <path d={d} stroke={right ? C.blueDeep : C.blue} strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}
const LeftDown = () => <Arm d="M80 142q-14 14-17 34" end={[60, 188]} angle={8} />;
const RightDown = () => <Arm right d="M160 142q14 14 17 34" end={[180, 188]} angle={-8} />;

const Sparkle = ({ x, y, s = 1, fill = C.sun }: { x: number; y: number; s?: number; fill?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-11C1.5-3 3-1.5 11 0 3 1.5 1.5 3 0 11-1.5 3-3 1.5-11 0-3-1.5-1.5-3 0-11Z" fill={fill} />
);

const POSES: Record<PipPose, ReactNode> = {
  wave: (
    <>
      <Body /><Mark /><LeftDown />
      <g className="pip-wave"><Arm right d="M160 144q24-4 34-30" end={[199, 98]} angle={18} /></g>
      <Face eyes="open" beak="open" />
    </>
  ),
  point: (
    <>
      <Body /><Mark /><RightDown />
      <Arm d="M80 144q-22 0-40-10" end={[26, 128]} angle={-68} />
      <Face eyes="open" beak="open" glasses />
    </>
  ),
  code: (
    <>
      <Body />
      <Arm d="M80 144q-14 16-6 34" end={[84, 186]} angle={-50} /><Arm right d="M160 144q14 16 6 34" end={[156, 186]} angle={50} />
      <Face eyes="down" glasses />
      <path d="M66 162h108c5 0 8 3 8 8l4 46H54l4-46c0-5 3-8 8-8Z" fill="#2B2F52" />
      <path d="M140 162h34c5 0 8 3 8 8l4 46h-62Z" fill="#20233F" />
      <path d="M44 214h152c3 0 4 2 3 4-2 6-6 8-12 8H53c-6 0-10-2-12-8-1-2 0-4 3-4Z" fill="#C9D1EC" />
      <path d="M41 218c26 3 132 3 158 0-2 6-6 8-12 8H53c-6 0-10-2-12-8Z" fill="#9AA5CC" />
      <g transform="translate(118 189)"><path d="M6-10a12 12 0 1 0 0 20" fill="none" stroke="#7E93FF" strokeWidth="6" strokeLinecap="round" /><circle cx="11.5" r="3.6" fill="#7E93FF" /></g>
    </>
  ),
  search: (
    <>
      <Body /><Mark /><LeftDown /><Face eyes="wide" />
      <g transform="rotate(-14 150 92)">
        <path d="M150 122v46" stroke={C.sunDeep} strokeWidth="11" strokeLinecap="round" />
        <circle cx="142" cy="88" r="33" fill="#BFE3FF" fillOpacity=".55" stroke={C.inkDeep} strokeWidth="8" />
        <ellipse cx="142" cy="89" rx="12" ry="15" fill={C.eye} /><circle cx="138" cy="83" r="4.4" fill="#fff" />
        <path d="M120 76q6-12 18-14" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
      <Arm right d="M160 144q18 10 14 22" end={[168, 158]} angle={40} />
    </>
  ),
  celebrate: (
    <>
      <g className="pip-confetti">
        <Sparkle x={40} y={42} /><Sparkle x={206} y={36} s={1.2} fill={C.coral} /><Sparkle x={222} y={150} s={0.7} />
        <rect x="58" y="14" width="13" height="7" rx="2" fill={C.mint} transform="rotate(28 58 14)" /><rect x="178" y="8" width="13" height="7" rx="2" fill={C.sun} transform="rotate(-32 178 8)" />
        <rect x="18" y="104" width="13" height="7" rx="2" fill={C.coral} transform="rotate(-20 18 104)" /><rect x="212" y="84" width="13" height="7" rx="2" fill={C.blueLight} transform="rotate(40 212 84)" />
      </g>
      <Body /><Mark />
      <Arm d="M80 144q-24-4-34-30" end={[41, 98]} angle={-18} /><Arm right d="M160 144q24-4 34-30" end={[199, 98]} angle={18} />
      <Face eyes="happy" beak="open" />
    </>
  ),
  trophy: (
    <>
      <Sparkle x={36} y={60} /><Sparkle x={208} y={58} s={0.8} fill={C.coral} />
      <Body />
      <Face eyes="happy" beak="open" />
      <g transform="translate(120 146)">
        <path d="M-24 6h-12c-2 18 6 26 18 27M24 6h12c2 18-6 26-18 27" fill="none" stroke={C.sunDeep} strokeWidth="6" />
        <path d="M-26 0h52c0 26-8 40-20 43v9h12v10h-36V52h12v-9C-18 40-26 26-26 0Z" fill={C.sun} />
        <path d="M12 0h14c0 26-8 40-20 43v9h12v10H4V44C12 34 14 18 12 0Z" fill={C.sunDeep} />
        <path d="m0 9 4 8 9 1-6.500 6 1.500 9-8-4-8 4 1.500-9-6.500-6 9-1Z" fill="#fff" />
      </g>
      <Arm d="M80 144q-14 18 0 32" end={[92, 184]} angle={-58} /><Arm right d="M160 144q14 18 0 32" end={[148, 184]} angle={58} />
    </>
  ),
  read: (
    <>
      <Body /><Face eyes="down" glasses />
      <path d="M120 160c-16-10-36-12-54-8v48c18-4 38-2 54 8Z" fill={C.paper} /><path d="M120 160c16-10 36-12 54-8v48c-18-4-38-2-54 8Z" fill={C.paperShade} />
      <path d="M78 166c10-1 20 0 30 5M78 178c10-1 20 0 30 5M132 171c10-5 20-6 30-5M132 183c10-5 20-6 30-5" stroke="#A9B5DC" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Arm d="M78 146q-18 14-16 32" end={[68, 186]} angle={-30} /><Arm right d="M162 146q18 14 16 32" end={[172, 186]} angle={30} />
    </>
  ),
  sleep: (
    <>
      <g fill={C.blueLight} className="pip-zzz"><path d="M184 62h20v5l-12 14h12v6h-21v-5l12-14h-11Z" /><path d="M210 30h15v4l-9 11h9v5h-16v-4l9-11h-8Z" opacity=".7" /></g>
      <Body /><Mark />
      <Arm d="M80 146q-10 20 8 34" end={[100, 186]} angle={-66} /><Arm right d="M160 146q10 20-8 34" end={[140, 186]} angle={66} />
      <g transform="rotate(7 120 130)"><Face eyes="closed" /></g>
    </>
  ),
  lost: (
    <>
      <path d="M190 22c10-6 24 0 24 12 0 11-14 11-14 22" stroke={C.sun} strokeWidth="8" strokeLinecap="round" fill="none" /><circle cx="200" cy="71" r="5" fill={C.sun} />
      <Body /><Face eyes="side" />
      <path d="M54 156l33 8 33-8 33 8 33-8v50l-33 8-33-8-33 8-33-8Z" fill={C.paper} />
      <path d="M87 164l33-8v50l-33 8ZM153 164l33-8v50l-33 8Z" fill={C.paperShade} />
      <path d="M68 192c14-20 30 8 46-10s24-6 34-6" stroke={C.coral} strokeWidth="4" strokeDasharray="7 7" fill="none" strokeLinecap="round" />
      <path d="m156 168 12 12m0-12-12 12" stroke={C.coral} strokeWidth="5" strokeLinecap="round" />
      <Arm d="M78 144q-22 14-24 32" end={[56, 186]} angle={-20} /><Arm right d="M162 144q22 14 24 32" end={[184, 186]} angle={20} />
    </>
  ),
  mail: (
    <>
      <Body /><Face eyes="open" beak="open" />
      <g transform="rotate(-4 120 178)">
        <rect x="70" y="150" width="100" height="62" rx="8" fill={C.paper} /><path d="M70 204l38-32h24l38 32c0 5-3 8-8 8H78c-5 0-8-3-8-8Z" fill={C.paperShade} />
        <path d="M72 153l42 34c4 3 8 3 12 0l42-34" fill="none" stroke="#A9B5DC" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="120" cy="184" r="10" fill={C.coral} /><path d="m115 184 4 4 6-7" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      <Arm d="M78 146q-18 14-14 32" end={[72, 186]} angle={-36} /><Arm right d="M162 146q18 14 14 32" end={[168, 182]} angle={36} />
    </>
  ),
  chat: (
    <>
      <path d="M176 10h44c8 0 13 5 13 13v20c0 8-5 13-13 13h-22l-14 12v-13c-13 0-20-4-20-13V23c0-8 4-13 12-13Z" fill={C.blue} />
      <path d="M180 27h36M180 39h23" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M18 30h30c7 0 11 4 11 11v13c0 7-4 11-11 11h-5v11L31 65H18C11 65 7 61 7 54V41c0-7 4-11 11-11Z" fill={C.sun} />
      <Body /><Mark /><LeftDown /><Arm right d="M160 144q24 0 36-24" end={[201, 108]} angle={22} />
      <Face eyes="open" beak="open" />
    </>
  ),
  calendar: (
    <>
      <Body /><Face eyes="happy" />
      <rect x="74" y="146" width="92" height="70" rx="9" fill={C.paper} /><path d="M74 155c0-5 4-9 9-9h74c5 0 9 4 9 9v11H74Z" fill={C.coral} />
      <path d="M94 140v12M146 140v12" stroke={C.inkDeep} strokeWidth="6" strokeLinecap="round" />
      {[0, 1, 2, 3].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={84 + c * 19} y={174 + r * 18} width="14" height="13" rx="3" fill={c === 2 && r === 0 ? C.blue : C.paperShade} />))}
      <Arm d="M78 146q-18 14-13 34" end={[74, 188]} angle={-34} /><Arm right d="M162 146q18 14 13 34" end={[166, 188]} angle={34} />
    </>
  ),
  shield: (
    <>
      <Body /><Face eyes="open" />
      <path d="M120 142c14 9 28 12 42 12 0 34-14 54-42 66-28-12-42-32-42-66 14 0 28-3 42-12Z" fill={C.mint} />
      <path d="M120 142c14 9 28 12 42 12 0 34-14 54-42 66Z" fill="#1FA578" />
      <path d="m103 180 12 12 23-24" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Arm d="M78 146q-16 14-10 32" end={[78, 186]} angle={-40} /><Arm right d="M162 146q16 14 10 32" end={[162, 186]} angle={40} />
    </>
  ),
  bell: (
    <>
      <Body /><Mark /><LeftDown /><Face eyes="happy" beak="open" />
      <path d="M176 66q-7 10-5 22M224 58q8 9 7 21" stroke={C.sunDeep} strokeWidth="5" strokeLinecap="round" fill="none" />
      <Arm right d="M160 144q24-2 36-22" end={[200, 112]} angle={20} />
      <g transform="rotate(12 200 80)"><path d="M200 48c14 0 20 10 20 23 0 11 3 15 7 20h-54c4-5 7-9 7-20 0-13 6-23 20-23Z" fill={C.sun} /><path d="M207 49c9 3 13 12 13 22 0 11 3 15 7 20h-20c5-12 5-28 0-42Z" fill={C.sunDeep} /><circle cx="200" cy="96" r="7" fill={C.orangeDeep} /></g>
    </>
  ),
};

export function Pip({ pose = "wave", size, className, shadow = true, title }: { pose?: PipPose; /** Width in px; leave out to size it with classes. */ size?: number | string; className?: string; shadow?: boolean; /** Set only when the picture says something the text doesn't. */ title?: string }) {
  return (
    <svg viewBox="0 0 240 236" width={size} className={cn("pip h-auto max-w-full shrink-0 overflow-visible", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {shadow && <ellipse cx="120" cy="225" rx="74" ry="8" fill="#0E1030" opacity=".16" />}
      {POSES[pose]}
    </svg>
  );
}
