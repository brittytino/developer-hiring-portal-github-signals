import { cn } from "@/lib/utils";
import type { SignalComponent } from "@/lib/scoring";

/**
 * The Signal at a glance: five segments, each as wide as its share of the score and filled
 * by the points earned. The same bar appears everywhere a person's Signal is shown.
 */
export function SignalBar({ components, className, height = 8 }: { components: SignalComponent[]; className?: string; height?: number }) {
  const label = components.map((c) => `${c.label} ${Math.round(c.points)} of ${c.weight}`).join(", ");
  return (
    <div role="img" aria-label={label} title={label} className={cn("flex w-full gap-[3px]", className)}>
      {components.map((c) => (
        <span key={c.key} className="overflow-hidden rounded-[2px] bg-[var(--surface-4)]" style={{ flexGrow: c.weight, flexBasis: 0, height }}>
          <span className="block h-full bg-[var(--blue)] transition-[width] duration-500" style={{ width: `${(c.points / c.weight) * 100}%` }} />
        </span>
      ))}
    </div>
  );
}
