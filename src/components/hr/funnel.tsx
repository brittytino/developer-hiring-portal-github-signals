import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import { STAGE_LABEL } from "@/lib/pipeline";
import { cn } from "@/lib/utils";
import { STAGE_FILL } from "@/components/hr/stage-tone";

export type FunnelRow = { stage: ApplicationStatus; count: number; note?: string; href?: string };

/** One bar per stage, as long as its share of `total`. Numbers are always written out. */
export function Funnel({ rows, total, height = 34 }: { rows: FunnelRow[]; total: number; height?: number }) {
  return (
    <ul className="space-y-1.5">
      {rows.map(({ stage, count, note, href }) => {
        const body = (
          <>
            <span className="text-[0.9375rem] font-semibold">{STAGE_LABEL[stage]}</span>
            <span aria-hidden className="overflow-hidden rounded-xl bg-[var(--surface-2)]" style={{ height }}>
              <span className="block h-full rounded-xl" style={{ width: total && count ? `${Math.max(4, (count / total) * 100)}%` : 0, background: STAGE_FILL[stage] }} />
            </span>
            <span className="text-right leading-tight">
              <span className={cn("figure text-xl", count === 0 && "text-[var(--muted-2)]")}>{count}</span>
              {note && <span className="block text-xs text-[var(--muted)]">{note}</span>}
            </span>
          </>
        );
        const cls = cn("grid items-center gap-3", note ? "grid-cols-[5.75rem_minmax(0,1fr)_4.5rem]" : "grid-cols-[5.75rem_minmax(0,1fr)_2.25rem]");
        return <li key={stage}>{href ? <Link href={href} className={cn(cls, "row-link -mx-2 rounded-2xl px-2 py-1")}>{body}</Link> : <div className={cn(cls, "py-1")}>{body}</div>}</li>;
      })}
    </ul>
  );
}
