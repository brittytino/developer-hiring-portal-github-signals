import { ClipboardCheck, Code2, Gauge, GitCommitHorizontal, GitMerge, MessagesSquare, PartyPopper, Send, Star, UserCheck, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/ui/stat-tile";
import type { Milestone, MilestoneKey } from "@/lib/insights";
import { cn } from "@/lib/utils";

const LOOK: Record<MilestoneKey, { icon: LucideIcon; tone: Tone; fill: string }> = {
  completion: { icon: UserCheck, tone: "mint", fill: "var(--mint)" },
  signal: { icon: Gauge, tone: "blue", fill: "var(--blue)" },
  stars: { icon: Star, tone: "sun", fill: "var(--sun)" },
  mergedPRs: { icon: GitMerge, tone: "violet", fill: "var(--violet)" },
  commits: { icon: GitCommitHorizontal, tone: "coral", fill: "var(--coral)" },
  languages: { icon: Code2, tone: "mint", fill: "var(--mint)" },
  applications: { icon: Send, tone: "blue", fill: "var(--blue)" },
  tasksSubmitted: { icon: ClipboardCheck, tone: "violet", fill: "var(--violet)" },
  interviews: { icon: MessagesSquare, tone: "coral", fill: "var(--coral)" },
  offers: { icon: PartyPopper, tone: "sun", fill: "var(--sun)" },
};
const num = (n: number) => Math.floor(n).toLocaleString("en-IN");

/** Earned badges in colour; the rest say how far along they are. */
export function MilestoneGrid({ items }: { items: Milestone[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((m) => {
        const { icon: Icon, tone, fill } = LOOK[m.key];
        return (
          <li key={m.id} className={cn("flex min-w-0 flex-col rounded-[22px] p-4 sm:p-5", m.done ? `tone-${tone}` : "panel")}>
            <span aria-hidden className="relative grid h-[60px] w-[60px] place-items-center">
              <svg viewBox="0 0 60 60" className="absolute inset-0"><path d="M30 2c3.4 0 6 3.4 9.200 4.700s7.500.7 9.900 3.100 1.800 6.700 3.100 9.900S57 26.600 57 30s-3.500 6-4.800 9.200-.7 7.500-3.100 9.900-6.700 1.800-9.900 3.100S33.400 58 30 58s-6-4.500-9.200-5.800-7.500-.7-9.900-3.100-1.800-6.700-3.100-9.900S3 33.400 3 30s3.500-7.100 4.800-10.300.7-7.500 3.100-9.900 6.700-1.800 9.900-3.100S26.600 2 30 2Z" fill={m.done ? fill : "var(--surface-3)"} /></svg>
              <Icon className={cn("relative h-7 w-7", m.done ? (tone === "sun" || tone === "mint" ? "text-[#14163A]" : "text-white") : "text-[var(--muted-2)]")} strokeWidth={2.2} />
            </span>
            <p className={cn("mt-3 font-bold leading-snug", m.done ? "text-[var(--text)]" : "text-[var(--text-2)]")}>{m.title}</p>
            <p className="text-sm text-[var(--text-2)]">{m.text}</p>
            <div className="mt-auto pt-3">
              {m.done ? <p className="text-sm font-bold">Earned</p> : (
                <>
                  <p className="tabular mb-1.5 text-sm font-semibold text-[var(--muted)]">{num(m.value)} of {num(m.target)}</p>
                  <div aria-hidden className="progress-bar"><div className="progress-fill" style={{ width: `${(m.value / m.target) * 100}%`, background: fill }} /></div>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
