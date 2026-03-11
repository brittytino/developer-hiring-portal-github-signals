import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { StatCard } from "@/components/dashboard/stat-card";
import { CandidateCard } from "@/components/profile/candidate-card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Briefcase,
  TrendingUp,
  Clock,
  CheckCircle,
  Filter,
  Search,
} from "lucide-react";
import { cn, statusColor } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "HR Dashboard",
  description: "Discover and evaluate developer candidates using real GitHub signals.",
  robots: { index: false, follow: false },
};

interface SearchParams {
  lang?: string;
  exp?: string;
  stars?: string;
  loc?: string;
  avail?: string;
  q?: string;
}

export default async function HRDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const params = await searchParams;

  // Build candidate filter
  const where: Record<string, unknown> = { role: "candidate" };

  const profileWhere: Record<string, unknown> = {};

  if (params.lang) {
    profileWhere.topLanguages = { has: params.lang };
  }
  if (params.exp) {
    profileWhere.experienceLevel = params.exp;
  }
  if (params.stars) {
    profileWhere.stars = { gte: parseInt(params.stars, 10) };
  }
  if (params.loc) {
    profileWhere.location = { contains: params.loc, mode: "insensitive" };
  }
  if (params.avail) {
    profileWhere.availability = { contains: params.avail, mode: "insensitive" };
  }

  if (Object.keys(profileWhere).length > 0) {
    where.profile = profileWhere;
  }

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { email: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const [candidates, stats, recentApplications] = await Promise.all([
    prisma.user.findMany({
      where: { ...where, slug: { not: null } },
      include: { profile: true },
      orderBy: [
        { profile: { reputationScore: "desc" } },
        { createdAt: "desc" },
      ],
      take: 30,
    }),
    prisma.$transaction([
      prisma.user.count({ where: { role: "candidate" } }),
      prisma.job.count({ where: { isActive: true, postedById: session.user.id } }),
      prisma.application.count(),
      prisma.application.count({ where: { status: "offer" } }),
    ]),
    prisma.application.findMany({
      where: {
        job: { postedById: session.user.id },
      },
      include: {
        user: { select: { name: true, image: true, slug: true } },
        job: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const [totalCandidates, activeJobs, totalApps, offers] = stats;

  const languages = [
    "TypeScript",
    "JavaScript",
    "Python",
    "Go",
    "Rust",
    "Java",
    "Ruby",
    "C++",
  ];

  const experienceLevels = [
    { value: "junior", label: "Junior" },
    { value: "mid", label: "Mid-Level" },
    { value: "senior", label: "Senior" },
    { value: "staff", label: "Staff" },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            HR <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="mt-1 text-gray-400 text-sm">
            Code-first candidate signals — no resume required.
          </p>
        </div>
        <a
          href="/hr/jobs/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
        >
          Post a Job
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Candidates" value={totalCandidates} icon={Users} color="blue" />
        <StatCard label="Active Jobs" value={activeJobs} icon={Briefcase} color="purple" />
        <StatCard label="Applications" value={totalApps} icon={TrendingUp} color="orange" />
        <StatCard label="Offers Made" value={offers} icon={CheckCircle} color="green" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Candidates panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <form method="GET" className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  name="q"
                  defaultValue={params.q}
                  type="text"
                  placeholder="Search candidates..."
                  className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#111827] border border-white/[0.08] text-white placeholder-gray-500 text-sm focus:outline-none focus:border-[#2563EB]/60 transition-all"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors flex items-center gap-1.5"
              >
                <Filter className="h-4 w-4" />
                Filter
              </button>
              {Object.values(params).some(Boolean) && (
                <a
                  href="/hr/dashboard"
                  className="h-10 px-3 rounded-lg border border-white/[0.08] text-sm text-gray-400 hover:text-white flex items-center"
                >
                  Clear
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Language filter */}
              <select
                name="lang"
                defaultValue={params.lang ?? ""}
                className="h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] text-sm text-gray-300 focus:outline-none focus:border-[#2563EB]/60 cursor-pointer"
              >
                <option value="">All languages</option>
                {languages.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>

              {/* Experience */}
              <select
                name="exp"
                defaultValue={params.exp ?? ""}
                className="h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] text-sm text-gray-300 focus:outline-none focus:border-[#2563EB]/60 cursor-pointer"
              >
                <option value="">All levels</option>
                {experienceLevels.map((e) => (
                  <option key={e.value} value={e.value}>{e.label}</option>
                ))}
              </select>

              {/* Min stars */}
              <select
                name="stars"
                defaultValue={params.stars ?? ""}
                className="h-9 px-3 rounded-lg bg-[#111827] border border-white/[0.08] text-sm text-gray-300 focus:outline-none focus:border-[#2563EB]/60 cursor-pointer"
              >
                <option value="">Any stars</option>
                <option value="10">10+ stars</option>
                <option value="50">50+ stars</option>
                <option value="100">100+ stars</option>
                <option value="500">500+ stars</option>
                <option value="1000">1000+ stars</option>
              </select>
            </div>
          </form>

          {/* Candidate grid */}
          <div className="text-sm text-gray-500 mb-2">
            {candidates.length} candidate{candidates.length !== 1 ? "s" : ""} found
          </div>

          {candidates.length === 0 ? (
            <div className="text-center py-16 rounded-xl bg-[#111827] border border-white/[0.06]">
              <Users className="h-10 w-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-400">No candidates match your filters.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {candidates.map((c) => (
                <CandidateCard
                  key={c.id}
                  candidate={{ ...c, slug: c.slug! }}
                  href={`/hr/candidates/${c.slug}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Pipeline */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#60A5FA]" />
              Application Pipeline
            </h3>

            {[
              { label: "Applied", status: "applied", color: "bg-blue-500" },
              { label: "Reviewing", status: "reviewing", color: "bg-yellow-500" },
              { label: "Interview", status: "interview", color: "bg-purple-500" },
              { label: "Offer", status: "offer", color: "bg-green-500" },
              { label: "Rejected", status: "rejected", color: "bg-red-500" },
            ].map(({ label, status, color }) => (
              <PipelineRow
                key={status}
                label={label}
                status={status}
                color={color}
                hrId={session.user.id}
              />
            ))}
          </div>

          {/* Recent applications */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#60A5FA]" />
              Recent Activity
            </h3>
            <div className="space-y-3">
              {recentApplications.length === 0 && (
                <p className="text-sm text-gray-500">No applications yet.</p>
              )}
              {recentApplications.map((app) => (
                <div key={app.id} className="flex items-center gap-2.5">
                  {app.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={app.user.image}
                      alt={app.user.name ?? ""}
                      className="h-7 w-7 rounded-full flex-shrink-0"
                    />
                  ) : (
                    <div className="h-7 w-7 rounded-full bg-[#2563EB] flex items-center justify-center text-white text-xs flex-shrink-0">
                      {app.user.name?.[0]}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      {app.user.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {app.job.title}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-xs rounded-full px-2 py-0.5 capitalize",
                      statusColor(app.status)
                    )}
                  >
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

async function PipelineRow({
  label,
  status,
  color,
  hrId,
}: {
  label: string;
  status: string;
  color: string;
  hrId: string;
}) {
  const count = await prisma.application.count({
    where: {
      status: status as never,
      job: { postedById: hrId },
    },
  });

  return (
    <div className="flex items-center gap-3 mb-3 last:mb-0">
      <div className={cn("h-2.5 w-2.5 rounded-full flex-shrink-0", color)} />
      <span className="flex-1 text-sm text-gray-300">{label}</span>
      <Badge variant="secondary">{count}</Badge>
    </div>
  );
}
