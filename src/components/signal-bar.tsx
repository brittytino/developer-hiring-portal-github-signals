import { cn } from "@/lib/utils";
import type { SignalComponent } from "@/lib/scoring";

/** Each part of the Signal keeps one colour everywhere. */
export const SIGNAL_COLORS: Record<SignalComponent["key"], string> = { impact: "#3A55FF", contributions: "#8A6BFF", activity: "#2CC592", craft: "#FFC94A", community: "#FF6D5A" };

/**
 * The Signal at a glance: five segments, each as wide as its share of the score and filled
 * by the points earned. The same bar appears everywhere a person's Signal is shown.
 */
export function SignalBar({ components, className, height = 8 }: { components: SignalComponent[]; className?: string; height?: number }) {
  const label = components.map((c) => `${c.label} ${Math.round(c.points)} of ${c.weight}`).join(", ");
  return (
    <div role="img" aria-label={label} title={label} className={cn("flex w-full gap-[3px]", className)}>
      {components.map((c) => (
        <span key={c.key} className="overflow-hidden rounded-full bg-[var(--surface-3)]" style={{ flexGrow: c.weight, flexBasis: 0, height }}>
          <span className="block h-full rounded-full" style={{ background: SIGNAL_COLORS[c.key], width: `${(c.points / c.weight) * 100}%` }} />
        </span>
      ))}
    </div>
  );
}

/** The five parts written out, each with its own bar and colour. */
export function SignalParts({ components }: { components: SignalComponent[] }) {
  return (
    <ul className="space-y-2.5">
      {components.map((c) => (
        <li key={c.key} className="grid grid-cols-[6.75rem_minmax(0,1fr)_3.25rem] items-center gap-3 text-[0.9375rem]">
          <span className="font-medium">{c.label}</span>
          <span aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--surface-3)]"><span className="block h-full rounded-full" style={{ background: SIGNAL_COLORS[c.key], width: `${(c.points / c.weight) * 100}%` }} /></span>
          <span className="tabular text-right font-semibold">{Math.round(c.points)}/{c.weight}</span>
        </li>
      ))}
    </ul>
  );
}
