import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { JobCard } from "@/components/job/job-card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Zap, Briefcase, Sparkles } from "lucide-react";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";

export const metadata: Metadata = {
  title: "Browse Developer Jobs",
  description:
    "Explore developer jobs filtered by skill, seniority, and remote preference. Code-first hiring — GitHub signals visible upfront.",
  openGraph: {
    title: "Browse Developer Jobs | Crew",
    description:
      "Explore developer jobs filtered by skill, seniority, and remote preference.",
    url: "https://crew.tinobritty.me/jobs",
  },
  twitter: {
    title: "Browse Developer Jobs | Crew",
    description:
      "Explore developer jobs filtered by skill, seniority, and remote preference.",
  },
  alternates: { canonical: "https://crew.tinobritty.me/jobs" },
};
export const revalidate = 60;

interface SearchParams {
  q?: string;
  skill?: string;
  type?: string;
  diff?: string;
  remote?: string;
}

const difficulties = ["entry", "mid", "senior", "staff"];
const workTypes = [
  { value: "full_time", label: "Full-time" },
  { value: "contract", label: "Contract" },
  { value: "freelance", label: "Freelance" },
  { value: "open_source", label: "Open Source" },
];

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  const params = await searchParams;

  await expireJobsIfNeeded();

  const now = new Date();
  const where: Record<string, unknown> = {
    isActive: true,
    status: "live",
    AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
  };

  if (params.q) {
    const search = {
      OR: [
        { title: { contains: params.q, mode: "insensitive" } },
        { company: { contains: params.q, mode: "insensitive" } },
        { description: { contains: params.q, mode: "insensitive" } },
      ],
    };
    where.AND = [...(where.AND as unknown[]), search];
  }

  if (params.skill) {
    where.skills = { has: params.skill };
  }

  if (params.type && params.type !== "all") {
    where.workType = params.type;
  }

  if (params.diff && params.diff !== "all") {
    where.difficulty = params.diff;
  }

  if (params.remote === "true") {
    where.isRemote = true;
  }

  const [jobs, appliedIds] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { applications: true } } },
    }),
    session?.user
      ? prisma.application
          .findMany({
            where: { userId: session.user.id },
            select: { jobId: true, status: true },
          })
          .then((apps) => new Map(apps.map((a) => [a.jobId, a.status])))
      : Promise.resolve(new Map<string, string>()),
  ]);

  // Get all unique skills for filter chips
  const allSkills = [
    ...new Set(
      jobs.flatMap((j) => (Array.isArray(j.skills) ? j.skills : []))
    ),
  ].slice(0, 20);

  return (
    <div className="space-y-8">
      {/* Header */}
      <AnimatedPanel delay={0.1} className="panel p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-56 w-56 rounded-full opacity-60" style={{ background: "radial-gradient(circle, rgba(37,99,235,0.18) 0%, transparent 70%)" }} />
        <div className="absolute -bottom-28 -left-24 h-56 w-56 rounded-full opacity-60" style={{ background: "radial-gradient(circle, rgba(14,165,233,0.16) 0%, transparent 70%)" }} />
        <div className="relative">
          <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: "var(--muted)" }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--blue)" }} />
            Code-first roles
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight" style={{ color: "var(--text)" }}>
            Find work that values real signal.
          </h1>
          <p className="mt-2 text-sm sm:text-base" style={{ color: "var(--muted-2)" }}>
            {jobs.length} open position{jobs.length !== 1 ? "s" : ""} from verified hiring teams.
            Hiring access is manually reviewed to protect candidate trust.
          </p>
        </div>
      </AnimatedPanel>

      {/* Search & Filter bar */}
      <AnimatedPanel delay={0.2} variant="none">
        <form method="GET" className="space-y-4">
        {/* Search input */}
        <div className="relative">
          <input
            name="q"
            defaultValue={params.q}
            type="text"
            placeholder="Search jobs, companies, technologies..."
            className="field pl-10 h-11 leading-[2.75rem]"
          />
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm" style={{ color: "var(--muted-2)" }}>
            <Filter className="h-4 w-4" />
            Filters:
          </div>

          {/* Difficulty */}
          <select
            name="diff"
            defaultValue={params.diff ?? "all"}
            className="field h-9 w-auto cursor-pointer"
          >
            <option value="all">All levels</option>
            {difficulties.map((d) => (
              <option key={d} value={d}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>

          {/* Work type */}
          <select
            name="type"
            defaultValue={params.type ?? "all"}
            className="field h-9 w-auto cursor-pointer"
          >
            <option value="all">All types</option>
            {workTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {/* Remote toggle */}
          <label className="field flex items-center gap-2 h-9 w-auto cursor-pointer">
            <input
              type="checkbox"
              name="remote"
              value="true"
              defaultChecked={params.remote === "true"}
              className="accent-[#2563EB]"
            />
            Remote only
          </label>

          <button type="submit" className="btn btn-primary">
            Search
          </button>

          {(params.q || params.skill || params.type || params.diff || params.remote) && (
            <Link href="/jobs" className="btn btn-ghost">
              Clear
            </Link>
          )}
        </div>

        {/* Skill chips */}
        {allSkills.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {allSkills.map((skill) => (
              <a key={skill} href={`/jobs?skill=${encodeURIComponent(skill)}`}>
                <Badge
                  variant={params.skill === skill ? "default" : "secondary"}
                >
                  {skill}
                </Badge>
              </a>
            ))}
          </div>
        )}
      </form>
      </AnimatedPanel>

      {/* Jobs grid */}
      {jobs.length === 0 ? (
        <AnimatedPanel delay={0.3} className="text-center py-20 p-8 glass-blue">
          <Briefcase className="h-12 w-12 mx-auto mb-4" style={{ color: "var(--muted)" }} />
          <h3 className="text-xl font-bold" style={{ color: "var(--muted-2)" }}>No jobs found</h3>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            Try adjusting your search or filters.
          </p>
        </AnimatedPanel>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {jobs.map((job, i) => (
            <AnimatedPanel key={job.id} delay={0.3 + i * 0.05} variant="none" className="h-full">
              <JobCard
                job={job}
                applied={appliedIds.has(job.id)}
                applicationStatus={appliedIds.get(job.id)}
              />
            </AnimatedPanel>
          ))}
        </div>
      )}

      {/* Stats strip */}
      <AnimatedPanel delay={0.5} variant="none" className="flex items-center justify-center gap-8 py-6 border-t" style={{ borderColor: "var(--border)", color: "var(--muted-2)" }}>
        <span className="flex items-center gap-2 text-sm">
          <Zap className="h-4 w-4" style={{ color: "var(--blue)" }} />
          Code-first evaluation
        </span>
        <span className="flex items-center gap-2 text-sm">
          <Briefcase className="h-4 w-4" style={{ color: "var(--green)" }} />
          {jobs.filter((j) => j.isRemote).length} remote positions
        </span>
      </AnimatedPanel>
    </div>
  );
}
