import { Check } from "lucide-react";
import type { SkillDemand } from "@/lib/insights";

/** The most requested skills, with the person's own ticked and in the lead colour. */
export function DemandList({ demand, totalJobs }: { demand: SkillDemand[]; totalJobs: number }) {
  return (
    <ul className="space-y-3.5">
      {demand.map((d) => (
        <li key={d.key}>
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 font-semibold">
              <span className="truncate">{d.name}</span>
              {d.has === "yes" && <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--mint-ink)]"><Check className="h-4 w-4" strokeWidth={3} />Yours</span>}
              {d.has === "close" && <span className="shrink-0 text-sm font-medium text-[var(--muted)]">Close to yours</span>}
            </span>
            <span className="tabular shrink-0 font-semibold">{d.jobs.length}</span>
          </div>
          <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div className="h-full rounded-full" style={{ width: `${(d.jobs.length / totalJobs) * 100}%`, background: d.has === "yes" ? "var(--mint)" : d.has === "close" ? "color-mix(in srgb, var(--mint) 45%, var(--surface-4))" : "var(--blue)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
