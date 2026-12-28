import { useId } from "react";
import { cn } from "@/lib/utils";

/** Where Pip lives. Each mood is one time of day; every page keeps the same mood each visit. */
export type SceneMood = "day" | "dawn" | "aurora" | "dusk";

// The left of the sky is always deep enough for white text (4.5:1 or better).
const MOODS: Record<SceneMood, { sky: [string, string]; far: string; ice: string; iceShade: string; sea: string; seaLight: string; orb: string; star?: boolean }> = {
  day:    { sky: ["#2A40E0", "#6D8CFF"], far: "#8EA6FF", ice: "#F4F7FF", iceShade: "#C5D2FF", sea: "#1C2DAE", seaLight: "#3D55E8", orb: "#FFC94A" },
  dawn:   { sky: ["#A83252", "#FF9673"], far: "#FFB59C", ice: "#FFF6F0", iceShade: "#FFD3C2", sea: "#7E2350", seaLight: "#B0446A", orb: "#FFE08A" },
  aurora: { sky: ["#0B5F5C", "#25A98C"], far: "#58C7AC", ice: "#F0FFFA", iceShade: "#B4E8D6", sea: "#07444A", seaLight: "#127A78", orb: "#FFE9A8" },
  dusk:   { sky: ["#33268C", "#8468EE"], far: "#A48FF5", ice: "#F5F2FF", iceShade: "#CFC3FF", sea: "#221A66", seaLight: "#4A3AB0", orb: "#FFE3A1", star: true },
};

/** Icebergs and sea, anchored bottom right so it can be cropped to any width. Purely decorative. */
export function Scene({ mood = "day", className }: { mood?: SceneMood; className?: string }) {
  const id = useId();
  const m = MOODS[mood];
  return (
    <div aria-hidden className={cn("absolute inset-0", className)}>
    <svg viewBox="0 0 1200 320" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 h-full w-full">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2=".35"><stop offset=".3" stopColor={m.sky[0]} /><stop offset="1" stopColor={m.sky[1]} /></linearGradient></defs>
      <rect width="1200" height="320" fill={`url(#${id})`} />
      {m.star && [[700, 40], [790, 88], [880, 30], [960, 70], [1130, 44], [640, 110], [1060, 22]].map(([x, y], i) => <path key={x} transform={`translate(${x} ${y}) scale(${i % 2 ? 0.5 : 0.8})`} d="M0-8C1-2 2-1 8 0 2 1 1 2 0 8-1 2-2 1-8 0-2-1-1-2 0-8Z" fill="#fff" opacity=".8" />)}
      {mood === "aurora" && <path d="M560 0c60 50 40 110 130 120s90-70 190-60 120 70 320 20V0Z" fill="#7BF0C8" opacity=".2" />}
      <circle cx="848" cy="84" r="42" fill={m.orb} />
      {mood === "dusk" && <circle cx="866" cy="74" r="36" fill="#6A53D4" />}
      {(mood === "day" || mood === "dawn") && <g fill="#fff" opacity=".28"><path d="M690 122h118a17 17 0 0 0 0-34 13 13 0 0 0-8 2 31 31 0 0 0-58-4 22 22 0 0 0-34 10 13 13 0 0 0-18 26Z" /><path d="M1080 74h86a13 13 0 0 0 0-26h-5a24 24 0 0 0-45-3 17 17 0 0 0-26 8 11 11 0 0 0-10 21Z" /></g>}
      {/* far range */}
      <path d="M560 262l92-92 38 30 66-86 62 74 44-30 84 104Z" fill={m.far} opacity=".55" />
      <path d="M900 262l86-116 34 32 52-70 128 154Z" fill={m.far} opacity=".75" />
      {/* near iceberg */}
      <path d="M648 268l40-74 30 14 44-68 40 52 18-10 46 86Z" fill={m.ice} /><path d="M762 140l40 52 18-10 46 86H784l-26-54Z" fill={m.iceShade} />
      {/* sea */}
      <path d="M0 262c50-10 90 8 150 0s100-8 160 2 110-8 170-2 100 8 160 0 110-8 170 2 110-8 170-2 100 4 220-4v64H0Z" fill={m.seaLight} />
      <path d="M0 286c60-8 100 8 160 2s110-8 170 0 110 6 170 0 100-8 170 0 110 6 170 0 100-6 160 0 100 4 200-4v40H0Z" fill={m.sea} />
      {/* floe Pip stands on */}
      <path d="M912 276c30-12 90-16 146-14 60 2 96 8 108 20-14 18-66 26-130 26-66 0-118-10-124-32Z" fill={m.iceShade} />
      <path d="M912 274c30-12 90-16 146-14 60 2 96 8 108 18-20 12-70 18-130 18-66 0-116-8-124-22Z" fill={m.ice} />
    </svg>
      {/* On a phone the picture is cropped tight, so the words get plain sky behind them. */}
      <div className="absolute inset-0 sm:hidden" style={{ background: `linear-gradient(90deg, ${m.sky[0]} 50%, transparent 84%)` }} />
    </div>
  );
}
