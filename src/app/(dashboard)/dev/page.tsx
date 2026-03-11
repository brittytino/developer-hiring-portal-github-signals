import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { StatCard } from "@/components/dashboard/stat-card";
import { JobCard } from "@/components/job/job-card";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  GitBranch,
  Users,
  Briefcase,
  Activity,
  TrendingUp,
  Code2,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { formatNumber, experienceLevelLabel, statusColor } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Developer Dashboard" };

const statusIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  applied: Clock,
  reviewing: Activity,
  interview: Users,
  offer: CheckCircle,
  rejected: XCircle,
};

export default async function DevDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      profile: true,
      applications: {
        include: { job: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  });

  if (!user) redirect("/login");

  const profile = user.profile;
  const skills = Array.isArray(profile?.skills)
    ? (profile.skills as string[])
    : [];

  // Fetch recent jobs
  const recentJobs = await prisma.job.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 4,
    include: { _count: { select: { applications: true } } },
  });

  const appliedJobIds = new Set(user.applications.map((a) => a.jobId));

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Good morning,{" "}
            <span className="gradient-text">
              {user.name?.split(" ")[0] ?? "Dev"}
            </span>{" "}
            👋
          </h1>
          <p className="mt-1 text-gray-400 text-sm">
            Here&rsquo;s what&rsquo;s happening with your profile today.
          </p>
        </div>
        {profile?.reputationScore && (
          <div className="glass-blue rounded-xl px-5 py-3 flex items-center gap-3">
            <div>
              <p className="text-xs text-gray-400 font-medium">Reputation Score</p>
              <p className="text-2xl font-bold text-white">
                {Math.round(profile.reputationScore)}
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-[#2563EB]/20 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-[#60A5FA]" />
            </div>
          </div>
        )}
      </div>

      {/* GitHub Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="GitHub Stars"
          value={profile?.stars ?? 0}
          icon={Star}
          color="orange"
        />
        <StatCard
          label="Repositories"
          value={profile?.repoCount ?? 0}
          icon={GitBranch}
          color="blue"
        />
        <StatCard
          label="Followers"
          value={profile?.followers ?? 0}
          icon={Users}
          color="purple"
        />
        <StatCard
          label="Applications"
          value={user.applications.length}
          icon={Briefcase}
          color="green"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile overview */}
        <div className="lg:col-span-1 space-y-4">
          {/* Profile card */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
            {/* Avatar */}
            <div className="flex items-center gap-4 mb-6">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? "avatar"}
                  className="h-16 w-16 rounded-full ring-2 ring-[#2563EB]/40"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-[#2563EB] to-[#818CF8] flex items-center justify-center text-white font-bold text-2xl">
                  {user.name?.[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold text-white">{user.name}</h2>
                <p className="text-sm text-gray-400">
                  {profile?.primaryRole ?? "Developer"}
                </p>
                {profile?.experienceLevel && (
                  <Badge variant="secondary" className="mt-1">
                    {experienceLevelLabel(profile.experienceLevel)}
                  </Badge>
                )}
              </div>
            </div>

            {/* GitHub username */}
            {profile?.githubUsername && (
              <a
                href={`https://github.com/${profile.githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-[#60A5FA] transition-colors mb-4"
              >
                <Code2 className="h-4 w-4" />
                @{profile.githubUsername}
              </a>
            )}

            {/* Top languages */}
            {profile?.topLanguages && profile.topLanguages.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                  Top Languages
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.topLanguages.map((lang) => (
                    <Badge key={lang} variant="secondary">
                      {lang}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            {skills.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                  Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.slice(0, 8).map((s) => (
                    <Badge key={s} variant="default">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Top repo */}
            {profile?.topRepo && (
              <div className="mt-4 pt-4 border-t border-white/[0.06]">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                  Top Repository
                </p>
                <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2">
                  <GitBranch className="h-4 w-4 text-[#60A5FA]" />
                  <span className="font-mono text-sm text-white truncate">
                    {profile.topRepo}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Contribution graph placeholder */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
              Contribution Activity
            </p>
            <ContributionGraph username={profile?.githubUsername} />
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Applications */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">
                Recent Applications
              </h2>
              <a
                href="/applications"
                className="text-xs text-[#60A5FA] hover:text-[#2563EB] transition-colors"
              >
                View all →
              </a>
            </div>

            {user.applications.length === 0 ? (
              <div className="text-center py-8">
                <Briefcase className="h-10 w-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No applications yet.</p>
                <a
                  href="/jobs"
                  className="mt-2 inline-block text-sm text-[#60A5FA] hover:underline"
                >
                  Browse jobs →
                </a>
              </div>
            ) : (
              <div className="space-y-3">
                {user.applications.map((app) => {
                  const Icon = statusIcon[app.status] ?? Clock;
                  return (
                    <div
                      key={app.id}
                      className="flex items-center gap-3 rounded-lg bg-white/[0.02] border border-white/[0.04] px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {app.job.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {app.job.company}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
                          statusColor(app.status)
                        )}
                      >
                        <Icon className="h-3 w-3" />
                        {app.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Jobs */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">
                Recommended Jobs
              </h2>
              <a
                href="/jobs"
                className="text-xs text-[#60A5FA] hover:text-[#2563EB] transition-colors"
              >
                Browse all →
              </a>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {recentJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  applied={appliedJobIds.has(job.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContributionGraph({ username }: { username?: string | null }) {
  if (!username) {
    return (
      <div className="text-center text-xs text-gray-600 py-4">
        Connect GitHub to see contribution graph
      </div>
    );
  }

  // Render GitHub contribution graph via img
  return (
    <div className="overflow-hidden rounded-lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://ghchart.rshah.org/2563EB/${username}`}
        alt={`${username}'s GitHub contributions`}
        className="w-full opacity-90"
        style={{ filter: "brightness(0.9) contrast(1.1)" }}
      />
    </div>
  );
}
