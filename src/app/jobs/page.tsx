import type { Metadata } from "next";
import Link from "next/link";
import type { ApplicationStatus, JobDifficulty, Prisma, WorkType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { matchProfileToJob, matchSelect, normalizeSkill, signalFromProfile, type JobMatch } from "@/lib/scoring";
import { JobCard } from "@/components/job/job-card";
import { JobsFilterClient } from "@/components/job/jobs-filter-client";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = {
  title: "Browse Developer Jobs",
  description:
    "Developer jobs by skill, level and location. Teams here read your code before your resume.",
  openGraph: {
    title: "Browse Developer Jobs | Crew",
    description: "Explore developer jobs filtered by skill, seniority, and remote preference.",
    url: "https://crew.tinobritty.in/jobs",
  },
  twitter: {
    title: "Browse Developer Jobs | Crew",
    description: "Explore developer jobs filtered by skill, seniority, and remote preference.",
  },
  alternates: { canonical: "https://crew.tinobritty.in/jobs" },
};
const PER_PAGE = 12;
/** Match is worked out in code, so a match-sorted list is ranked from the newest roles only. */
const MATCH_POOL = 300;
const LEVELS = ["entry", "mid", "senior", "staff"];
const TYPES = ["full_time", "contract", "freelance", "open_source"];

type Params = { q?: string; skill?: string; type?: string; diff?: string; remote?: string; sort?: string; page?: string };

export default async function JobsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  const userId = session?.user?.id;
  const isCandidate = session?.user?.role === "candidate";

  await expireJobsIfNeeded();
  const live = liveJobsWhere();

  // Every spelling of each skill in open roles, so "Typescript" and "TypeScript" are one filter.
  const openSkills = await prisma.job.findMany({ where: live, select: { skills: true } });
  const spellings = new Map<string, Map<string, number>>();
  for (const { skills } of openSkills) {
    for (const s of skills) {
      const key = normalizeSkill(s);
      if (!key) continue;
      const names = spellings.get(key) ?? new Map<string, number>();
      names.set(s, (names.get(s) ?? 0) + 1);
      spellings.set(key, names);
    }
  }
  const uses = (names: Map<string, number>) => [...names.values()].reduce((a, b) => a + b, 0);
  const popularSkills = [...spellings.values()]
    .sort((a, b) => uses(b) - uses(a))
    .slice(0, 12)
    .map((names) => [...names].sort((a, b) => b[1] - a[1])[0][0]);

  const q = params.q?.trim();
  const and: Prisma.JobWhereInput[] = [];
  if (q) {
    const wanted = normalizeSkill(q);
    const text = { contains: q, mode: "insensitive" as const };
    and.push({ OR: [{ title: text }, { company: text }, { description: text }, { skills: { hasSome: [...(spellings.get(wanted)?.keys() ?? []), q] } }] });
  }
  if (params.skill) and.push({ skills: { hasSome: [...(spellings.get(normalizeSkill(params.skill))?.keys() ?? []), params.skill] } });
  if (params.type && TYPES.includes(params.type)) and.push({ workType: params.type as WorkType });
  if (params.diff && LEVELS.includes(params.diff)) and.push({ difficulty: params.diff as JobDifficulty });
  if (params.remote === "true") and.push({ isRemote: true });
  const where: Prisma.JobWhereInput = { AND: [live, ...and] };

  const profile = isCandidate ? await prisma.candidateProfile.findUnique({ where: { userId }, select: matchSelect }) : null;
  const signal = profile ? signalFromProfile(profile).score : 0;
  const byMatch = !!profile && params.sort === "match";

  const total = await prisma.job.count({ where });
  const totalPages = Math.max(1, Math.ceil((byMatch ? Math.min(total, MATCH_POOL) : total) / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1), totalPages);
  const start = (page - 1) * PER_PAGE;

  const [rows, applications, saved] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      skip: byMatch ? 0 : start,
      take: byMatch ? MATCH_POOL : PER_PAGE,
      select: {
        id: true, slug: true, title: true, company: true, logoUrl: true, location: true, salary: true,
        difficulty: true, workType: true, isRemote: true, skills: true, createdAt: true,
      },
    }),
    userId ? prisma.application.findMany({ where: { userId }, select: { jobId: true, status: true } }) : [],
    userId ? prisma.savedJob.findMany({ where: { userId }, select: { jobId: true } }) : [],
  ]);
  const statusByJob = new Map<string, ApplicationStatus>(applications.map((a) => [a.jobId, a.status]));
  const savedIds = new Set(saved.map((s) => s.jobId));

  let jobs: { job: (typeof rows)[number]; match?: JobMatch }[] = rows.map((job) => ({ job, match: profile ? matchProfileToJob(profile, job, signal) : undefined }));
  if (byMatch) jobs = jobs.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0)).slice(start, start + PER_PAGE);

  const filtered = and.length > 0;

  return (
    <div className="page max-w-[52rem]">
      <PageHeader
        title="Open roles"
        sub={isCandidate ? "Ranked against your skills, Signal and level." : "Teams here read your code before your resume."}
        how="jobs"
      />
      <JobsFilterClient skills={popularSkills} canSort={!!profile} />
      <p className="mb-3 text-sm text-[var(--muted)]" aria-live="polite">
        {total === 0 ? "No roles" : `${total.toLocaleString("en-IN")} ${total === 1 ? "role" : "roles"}`}{filtered ? " match your filters" : " open now"}
      </p>
      {jobs.length > 0 ? (
        <div className="rows">
          {jobs.map(({ job, match }) => (
            <JobCard
              key={job.id}
              job={job}
              match={match}
              applicationStatus={statusByJob.get(job.id)}
              isSaved={savedIds.has(job.id)}
              isLoggedIn={!!userId}
              canSave={!userId || isCandidate}
            />
          ))}
        </div>
      ) : filtered ? (
        <EmptyState title="Nothing matches yet" action={<Link href="/jobs" className="btn btn-primary">Show all roles</Link>}>
          Try fewer filters, or a broader search.
        </EmptyState>
      ) : (
        <EmptyState title="No open roles right now">New roles appear here as soon as they are approved.</EmptyState>
      )}
      <Pagination page={page} totalPages={totalPages} path="/jobs" params={params} />
    </div>
  );
}
