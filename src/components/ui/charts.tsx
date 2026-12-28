import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Charts drawn in HTML and SVG on the server. Values are always written out, never colour alone. */

export type Datum = { label: string; value: number; color?: string; href?: string };

/** A share of a whole, with the number in the middle. */
export function Ring({ value, max = 100, size = 132, stroke = 13, color = "var(--blue)", children, label }: { value: number; max?: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2, len = 2 * Math.PI * r, part = Math.max(0, Math.min(1, value / max));
  return (
    <div role="img" aria-label={label} className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        {part > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len * part} ${len}`} />}
      </svg>
      <div className="relative text-center">{children ?? <span className="figure" style={{ fontSize: size * 0.32 }}>{Math.round(value)}</span>}</div>
    </div>
  );
}

/** Horizontal bars, longest first as given. */
export function BarList({ data, max, format = (n) => String(n), color = "var(--blue)" }: { data: Datum[]; max?: number; format?: (n: number) => string; color?: string }) {
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[0.9375rem]"><span className="min-w-0 truncate font-medium">{d.label}</span><span className="tabular shrink-0 font-semibold">{format(d.value)}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-3)]"><div className="h-full rounded-full" style={{ width: `${d.value > 0 ? Math.max(2, (d.value / top) * 100) : 0}%`, background: d.color ?? color }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Values over time. Labels under every nth column so they never collide. */
export function Columns({ data, height = 160, color = "var(--blue)", unit }: { data: Datum[]; height?: number; color?: string; /** What is being counted, for the tooltip and screen readers. */ unit: string }) {
  const top = Math.max(1, ...data.map((d) => d.value)), every = Math.ceil(data.length / 6);
  return (
    <div role="img" aria-label={`${unit}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
      <div className="flex items-end gap-[3px] border-b border-[var(--border-2)] sm:gap-1.5" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} title={`${d.label}: ${d.value} ${unit}`} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className={cn("tabular text-center text-xs font-semibold", d.value === top && d.value > 0 ? "text-[var(--text)]" : "invisible group-hover:visible")}>{d.value}</span>
            <span className="rounded-t-md transition-opacity group-hover:opacity-80" style={{ height: `${(d.value / top) * 86}%`, background: d.color ?? color, minHeight: d.value ? 4 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-xs text-[var(--muted)] sm:gap-1.5">{data.map((d, i) => <span key={i} className={cn("flex min-w-0 flex-1 overflow-visible whitespace-nowrap", i === data.length - 1 && data.length > 3 && "justify-end")}><span className="shrink-0">{i % every === 0 ? d.label : ""}</span></span>)}</div>
    </div>
  );
}

/** One bar split into named shares, with the names underneath. */
export function ShareBar({ data, height = 16 }: { data: Datum[]; height?: number }) {
  const total = data.reduce((n, d) => n + d.value, 0) || 1;
  return (
    <div>
      <div className="flex gap-[3px] overflow-hidden rounded-full" style={{ height }} aria-hidden>{data.map((d) => <span key={d.label} style={{ flexGrow: d.value, flexBasis: 0, background: d.color }} />)}</div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {data.map((d) => <li key={d.label} className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-3.5 rounded-[4px]" style={{ background: d.color }} /><span className="font-medium">{d.label}</span><span className="tabular text-[var(--muted)]">{Math.round((d.value / total) * 100)}%</span></li>)}
      </ul>
    </div>
  );
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178C6", JavaScript: "#E8C41C", Python: "#3E7CB1", Go: "#00ADD8", Rust: "#C9683C", Java: "#B07219", "C++": "#F34B7D", C: "#7A7F87", "C#": "#2E9E3F",
  Ruby: "#B3202C", PHP: "#6A72AC", Swift: "#F05138", Kotlin: "#9B6BFF", Dart: "#00A8B5", HTML: "#E34C26", CSS: "#6B47B8", SCSS: "#C6538C", Shell: "#6DB33F", HCL: "#844FBA", "Jupyter Notebook": "#DA5B0B", Vue: "#41B883", Svelte: "#FF3E00", Elixir: "#6E4A7E", Scala: "#C22D40", Lua: "#3B49B0", Zig: "#EC915C", Solidity: "#8A6BFF",
};
const FALLBACK = ["#3A55FF", "#FF6D5A", "#2CC592", "#8A6BFF", "#F0A92B"];
/** GitHub's colour for a language, so it looks the way developers already know it. */
export const languageColor = (name: string) => LANGUAGE_COLORS[name] ?? FALLBACK[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % FALLBACK.length]!;
