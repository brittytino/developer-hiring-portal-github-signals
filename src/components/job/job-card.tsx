import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { matchLabel, type JobMatch } from "@/lib/scoring";
import { STAGE_LABEL } from "@/lib/pipeline";
import { cn, difficultyLabel, statusColor, timeAgo, workTypeLabel } from "@/lib/utils";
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

/** One role in a `.rows` list. */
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
  return (
    <article className="row-link relative flex gap-3.5 p-4 sm:gap-4 sm:p-5">
      <Avatar square src={job.logoUrl} name={job.company} size={46} />
      <div className="min-w-0 flex-1">
        <h3 className="pr-9 text-[1.0625rem] font-semibold leading-snug">
          <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0">{job.title}</Link>
        </h3>
        <p className="text-[var(--text-2)]">{job.company}</p>
        <p className="mt-1.5 text-sm text-[var(--muted)]">
          {[jobPlace(job), workTypeLabel(job.workType), difficultyLabel(job.difficulty)].join(", ")}
        </p>
        {job.salary && <p className="tabular mt-0.5 text-sm font-medium">{job.salary}</p>}
        {skills.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">
            {skills.slice(0, 5).map((s) => (
              <li key={s} className={cn("tag", matched.has(s) && "bg-[var(--blue-dim)] text-[var(--blue)]")}>{s}</li>
            ))}
            {skills.length > 5 && <li className="self-center text-sm text-[var(--muted)]">and {skills.length - 5} more</li>}
          </ul>
        )}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--muted)]">
          {applicationStatus ? (
            <span className={cn("font-semibold", statusColor(applicationStatus))}>
              {applicationStatus === "applied" ? "You applied" : `Your application: ${STAGE_LABEL[applicationStatus].toLowerCase()}`}
            </span>
          ) : match ? (
            <span className="font-semibold text-[var(--text)]">{matchLabel(match.score)}, {match.score}%</span>
          ) : null}
          <span>{note ?? `Posted ${timeAgo(job.createdAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`}</span>
        </p>
      </div>
      {canSave && <BookmarkButton jobId={job.id} initialSaved={isSaved} isLoggedIn={isLoggedIn} className="absolute right-2 top-2 sm:right-3 sm:top-3" />}
    </article>
  );
}
