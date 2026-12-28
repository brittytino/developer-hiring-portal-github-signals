import Link from "next/link";
import { ChevronDown, TrendingUp } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { Tone } from "@/components/ui/stat-tile";
import type { SkillGap } from "@/lib/insights";
import { cn, difficultyLabel } from "@/lib/utils";

/** What learning the skill would change, in one sentence, from the same match score shown on roles. */
function gain({ unlock: { opens, best } }: SkillGap) {
  if (opens.length) return opens.length === 1 ? `Makes ${opens[0]!.title} at ${opens[0]!.company} a good match.` : `Makes ${opens.length} more roles a good match.`;
  if (best) return `Lifts your match with ${best.job.title} from ${best.from}% to ${best.to}%.`;
  return null;
}

/** One missing skill: how many roles ask, what it would unlock, and the roles themselves. */
export function GapCard({ gap, totalJobs, tone }: { gap: SkillGap; totalJobs: number; tone: Tone }) {
  const roles = gap.jobs.length, text = gain(gap);
  return (
    <li className="panel overflow-hidden">
      <details className="group">
        <summary className="flex list-none items-start gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className={cn("grid h-[68px] w-[68px] shrink-0 place-items-center content-center rounded-[20px]", `tone-${tone}`)}>
            <span className="figure text-[1.75rem]">{roles}</span>
            <span className="text-xs font-semibold">{roles === 1 ? "role" : "roles"}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-[1.1875rem] font-bold leading-snug tracking-tight">{gap.name}</span>
            <span className="block text-sm text-[var(--muted)]">
              Asked by {roles} of {totalJobs}{gap.atLevel !== null && (gap.atLevel ? `, ${gap.atLevel} at your level` : ", none at your level")}{gap.has === "close" && ". You know something close"}
            </span>
            {text && <span className="mt-2 flex items-start gap-2 text-[var(--text-2)]"><TrendingUp className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--mint-ink)]" />{text}</span>}
          </span>
          <ChevronDown aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[var(--muted-2)] transition-transform group-open:rotate-180" />
        </summary>
        <ul className="border-t border-[var(--border)] p-2">
          {gap.jobs.slice(0, 6).map((j) => (
            <li key={j.id}>
              <Link href={`/jobs/${j.slug}`} className="row-link flex items-center gap-3 rounded-2xl p-2.5">
                <Avatar square src={j.logoUrl} name={j.company} size={40} />
                <span className="min-w-0"><span className="block truncate font-semibold">{j.title}</span><span className="block truncate text-sm text-[var(--muted)]">{j.company}, {difficultyLabel(j.difficulty).toLowerCase()}</span></span>
              </Link>
            </li>
          ))}
          {roles > 6 && <li><Link href={`/jobs?q=${encodeURIComponent(gap.name)}`} className="link block p-2.5">See all {roles}</Link></li>}
        </ul>
      </details>
    </li>
  );
}
