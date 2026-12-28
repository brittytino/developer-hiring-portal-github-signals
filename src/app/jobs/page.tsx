import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Building2, ChevronRight } from "lucide-react";
import type { ApplicationStatus, JobDifficulty, Prisma, WorkType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { matchProfileToJob, matchSelect, normalizeSkill, signalFromProfile, type JobMatch } from "@/lib/scoring";
import { JobCard } from "@/components/job/job-card";
import { JobFilters, JobSearch } from "@/components/job/jobs-filter-client";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";
import { IconTile } from "@/components/ui/stat-tile";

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

export default async function JobsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [session, raw] = await Promise.all([auth(), searchParams]);
  // A repeated parameter arrives as a list; the first one counts.
  const params: Params = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, [value].flat()[0]]));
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

  // The same filters, in the names the alert form reads.
  const alert = new URLSearchParams({ new: "1" });
  if (q) alert.set("q", q);
  if (params.skill) alert.set("skills", params.skill);
  if (params.diff && LEVELS.includes(params.diff)) alert.set("difficulty", params.diff);
  if (params.type && TYPES.includes(params.type)) alert.set("workType", params.type);
  if (params.remote === "true") alert.set("remote", "1");

  return (
    <div className="page">
      <PageHero search
        title="Open roles"
        sub={isCandidate ? "Each one shows how well it fits your skills, Signal and level." : "Teams here read your code before your resume."}
        how="jobs" pose="search" mood="day"
      >
        <JobSearch />
      </PageHero>
      <JobFilters skills={popularSkills} canSort={!!profile} />
      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="section-title" aria-live="polite">
          {total === 0 ? "No roles" : `${total.toLocaleString("en-IN")} ${total === 1 ? "role" : "roles"}`}{filtered ? (total === 1 ? " matches" : " match") : " open now"}
        </p>
        <Link href="/companies" className="link inline-flex items-center gap-1.5"><Building2 className="h-4 w-4" /> Browse by company</Link>
      </div>
      {jobs.length > 0 ? (
        <div className="job-grid">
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
        <EmptyState
          pose="search" title="Nothing matches yet"
          action={<>{isCandidate && <Link href={`/alerts?${alert}`} className="btn btn-primary">Alert me when one opens</Link>}<Link href="/jobs" className={isCandidate ? "btn btn-ghost" : "btn btn-primary"}>Show all roles</Link></>}
        >
          Try fewer filters, or a broader search.
        </EmptyState>
      ) : (
        <EmptyState title="No open roles right now">New roles appear here as soon as they are approved.</EmptyState>
      )}
      {isCandidate && jobs.length > 0 && (
        <Link href={`/alerts?${alert}`} className="tone-sun card-link mt-5 flex items-center gap-4 rounded-[22px] border border-transparent p-4 sm:p-5">
          <IconTile icon={Bell} tone="sun" className="bg-[var(--surface)]" />
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold leading-snug text-[var(--text)]">Alert me about roles like this</span>
            <span className="block text-[var(--text-2)]">{filtered ? "We'll start with the filters you've set, and tell you when a match goes live." : "Choose your skills and level once, and we'll tell you when a match goes live."}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </Link>
      )}
      <Pagination page={page} totalPages={totalPages} path="/jobs" params={params} />
    </div>
  );
}
