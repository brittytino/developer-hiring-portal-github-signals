import Link from "next/link";
import { BarChart2, Clock3, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Ring } from "@/components/ui/charts";
import { matchLabel, type JobMatch } from "@/lib/scoring";
import { STAGE_LABEL } from "@/lib/pipeline";
import { cn, difficultyLabel, timeAgo, workTypeLabel } from "@/lib/utils";
import type { ApplicationStatus } from "@prisma/client";
import { BookmarkButton } from "./bookmark-button";

export type JobCardJob = {
  id: string;
  slug: string;
  title: string;
  company: string;
  logoUrl?: string | null;
  location?: string | null;
  salary?: string | null;
  difficulty: string;
  workType: string;
  isRemote: boolean;
  skills: string[];
  createdAt: Date;
  _count?: { applications: number };
};

/** Where the job is done, in words. */
export const jobPlace = (job: Pick<JobCardJob, "isRemote" | "location">) =>
  job.isRemote ? (job.location && !/remote/i.test(job.location) ? `${job.location} or remote` : "Remote") : job.location || "On site";

/** One role as a card. Lay them out in `<div className="job-grid">`. */
export function JobCard({
  job, applicationStatus, isSaved = false, isLoggedIn = false, canSave = true, match, note,
}: {
  job: JobCardJob;
  applicationStatus?: ApplicationStatus;
  isSaved?: boolean;
  isLoggedIn?: boolean;
  /** Hiring accounts don't save jobs. */
  canSave?: boolean;
  match?: JobMatch;
  /** Replaces the "Posted …" line. */
  note?: string;
}) {
  const matched = new Set(match?.matchedSkills);
  // Skills the reader has come first, so a match is visible before the list is cut off.
  const skills = [...job.skills].sort((a, b) => Number(matched.has(b)) - Number(matched.has(a)));
  const facts = [{ icon: MapPin, text: jobPlace(job) }, { icon: Clock3, text: workTypeLabel(job.workType) }, { icon: BarChart2, text: difficultyLabel(job.difficulty) }];
  return (
    <article className="panel card-link relative flex min-w-0 flex-col p-5">
      <div className="flex items-start gap-3.5">
        <Avatar square src={job.logoUrl} name={job.company} size={52} />
        <div className="min-w-0 flex-1 pr-9">
          <h3 className="text-[1.125rem] font-bold leading-snug tracking-tight">
            <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0 after:rounded-[22px]">{job.title}</Link>
          </h3>
          <p className="mt-0.5 text-[var(--muted)]">{job.company}</p>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-medium text-[var(--text-2)]">
        {facts.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-1.5"><Icon className="h-4 w-4 shrink-0 text-[var(--muted-2)]" strokeWidth={2.2} />{text}</li>)}
      </ul>
      {skills.length > 0 && (
        <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Skills">
          {skills.slice(0, 4).map((s) => <li key={s} className={cn("tag", matched.has(s) && "tone-blue")}>{s}</li>)}
          {skills.length > 4 && <li className="self-center text-sm text-[var(--muted)]">and {skills.length - 4} more</li>}
        </ul>
      )}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div className="min-w-0">
          {job.salary && <p className="tabular font-bold">{job.salary}</p>}
          <p className="text-sm text-[var(--muted)]">{note ?? `Posted ${timeAgo(job.createdAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`}</p>
        </div>
        {applicationStatus ? (
          <p className={cn("shrink-0 rounded-xl px-3 py-1.5 text-sm font-bold", applicationStatus === "offer" ? "tone-sun" : applicationStatus === "rejected" ? "bg-[var(--surface-2)] text-[var(--muted)]" : "tone-mint")}>
            {applicationStatus === "applied" ? "You applied" : applicationStatus === "rejected" ? "Closed" : STAGE_LABEL[applicationStatus]}
          </p>
        ) : match ? (
          <Ring value={match.score} size={54} stroke={6} color={match.score >= 75 ? "var(--mint)" : match.score >= 50 ? "var(--blue)" : "var(--surface-4)"} label={`${matchLabel(match.score)}, ${match.score}%`}>
            <span className="tabular text-[0.9375rem] font-extrabold tracking-tight">{match.score}%</span>
          </Ring>
        ) : null}
      </div>
      {canSave && <BookmarkButton jobId={job.id} initialSaved={isSaved} isLoggedIn={isLoggedIn} className="absolute right-2.5 top-2.5" />}
    </article>
  );
}
