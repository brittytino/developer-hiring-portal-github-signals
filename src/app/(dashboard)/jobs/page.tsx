import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { JobCard } from "@/components/job/job-card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Zap, Briefcase } from "lucide-react";
import type { Metadata } from "next";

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

  const where: Record<string, unknown> = { isActive: true };

  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { company: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ];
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
  const allSkills = [...new Set(jobs.flatMap((j) => j.skills))].slice(0, 20);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">
          Jobs <span className="gradient-text">Feed</span>
        </h1>
        <p className="mt-1 text-gray-400 text-sm">
          {jobs.length} open position{jobs.length !== 1 ? "s" : ""} — code-first
          companies only.
        </p>
      </div>

      {/* Search & Filter bar */}
      <form method="GET" className="space-y-4">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <input
            name="q"
            defaultValue={params.q}
            type="text"
            placeholder="Search jobs, companies, technologies..."
            className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#111827] border border-white/[0.08] text-white placeholder-gray-500 text-sm focus:outline-none focus:border-[#2563EB]/60 focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
          />
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Filter className="h-4 w-4" />
            Filters:
          </div>

          {/* Difficulty */}
          <select
            name="diff"
            defaultValue={params.diff ?? "all"}
            className="h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] text-sm text-gray-300 focus:outline-none focus:border-[#2563EB]/60 cursor-pointer"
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
            className="h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] text-sm text-gray-300 focus:outline-none focus:border-[#2563EB]/60 cursor-pointer"
          >
            <option value="all">All types</option>
            {workTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {/* Remote toggle */}
          <label className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] cursor-pointer text-sm text-gray-300 hover:border-[#2563EB]/40 transition-colors">
            <input
              type="checkbox"
              name="remote"
              value="true"
              defaultChecked={params.remote === "true"}
              className="accent-[#2563EB]"
            />
            Remote only
          </label>

          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
          >
            Search
          </button>

          {(params.q || params.skill || params.type || params.diff || params.remote) && (
            <a
              href="/jobs"
              className="h-9 px-3 rounded-lg border border-white/[0.08] text-sm text-gray-400 hover:text-white flex items-center"
            >
              Clear
            </a>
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

      {/* Jobs grid */}
      {jobs.length === 0 ? (
        <div className="text-center py-24">
          <Briefcase className="h-14 w-14 text-gray-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-400">No jobs found</h3>
          <p className="text-gray-600 mt-1">
            Try adjusting your search or filters.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              applied={appliedIds.has(job.id)}
              applicationStatus={appliedIds.get(job.id)}
            />
          ))}
        </div>
      )}

      {/* Stats strip */}
      <div className="flex items-center justify-center gap-8 py-6 border-t border-white/[0.06] text-sm text-gray-500">
        <span className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#60A5FA]" />
          Code-first evaluation
        </span>
        <span className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-green-400" />
          {jobs.filter((j) => j.isRemote).length} remote positions
        </span>
      </div>
    </div>
  );
}
