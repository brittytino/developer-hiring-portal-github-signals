import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { JobCard } from "@/components/job/job-card";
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
  MapPin,
  Globe,
  Twitter,
  ExternalLink,
  GitFork,
} from "lucide-react";
import { formatNumber, experienceLevelLabel, statusColor } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { MagneticButton } from "@/components/ui/magnetic-button";

export const metadata: Metadata = { title: "Developer Dashboard" };

const statusIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  applied: Clock,
  reviewing: Activity,
  interview: Users,
  offer: CheckCircle,
  rejected: XCircle,
};

interface PinnedRepo {
  name: string;
  url: string;
  description?: string;
  stargazerCount: number;
  forkCount: number;
  primaryLanguage?: { name: string; color: string } | null;
}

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
  const skills = Array.isArray(profile?.skills) ? (profile.skills as string[]) : [];
  const pinnedRepos = Array.isArray(profile?.pinnedRepos) ? (profile.pinnedRepos as unknown as PinnedRepo[]) : [];
  const languageBreakdown = (profile?.languageBreakdown as unknown as Record<string, number> | null) ?? {};
  const topLangs = Object.entries(languageBreakdown)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const totalLangBytes = topLangs.reduce((s, [, v]) => s + v, 0);

  const now = new Date();

  await expireJobsIfNeeded();

  const recentJobs = await prisma.job.findMany({
    where: {
      isActive: true,
      status: "live",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 4,
    include: { _count: { select: { applications: true } } },
  });

  const appliedJobIds = new Set(user.applications.map((a) => a.jobId));

  const stats = [
    { label: "Stars", value: profile?.stars ?? 0, icon: Star, accent: "#f59e0b" },
    { label: "Repos", value: profile?.repoCount ?? 0, icon: GitBranch, accent: "#2563eb" },
    { label: "Followers", value: profile?.followers ?? 0, icon: Users, accent: "#8b5cf6" },
    { label: "Applied", value: user.applications.length, icon: Briefcase, accent: "#22c55e" },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <AnimatedPanel variant="none" delay={0.1} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div>
          <h1 className="page-title drop-shadow-md">
            Welcome back,{" "}
            <span className="gradient-text">{user.name?.split(" ")[0] ?? "Dev"}</span>
          </h1>
          <p className="page-sub">Here&rsquo;s your developer profile overview.</p>
        </div>
        {profile?.reputationScore != null && (
          <div
            className="flex items-center gap-3 px-5 py-3 rounded-2xl premium-card"
            style={{
              background: "var(--blue-dim)",
              border: "1px solid rgba(37,99,235,0.2)",
            }}
          >
            <div>
              <p className="text-[11px] font-medium" style={{ color: "var(--muted-2)" }}>
                Reputation Score
              </p>
              <p className="text-2xl font-bold leading-none mt-0.5" style={{ color: "var(--text)" }}>
                {Math.round(profile.reputationScore)}
              </p>
            </div>
            <div
              className="h-10 w-10 rounded-full flex items-center justify-center"
              style={{ background: "rgba(37,99,235,0.15)" }}
            >
              <TrendingUp className="h-5 w-5" style={{ color: "var(--blue-light)" }} />
            </div>
          </div>
        )}
      </AnimatedPanel>

      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, accent }, idx) => (
          <AnimatedPanel key={label} variant="premium-card" delay={0.15 + idx * 0.05} className="p-5 flex items-center gap-4">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: `${accent}18`, border: `1px solid ${accent}40`, boxShadow: `0 0 12px ${accent}20` }}
            >
              <Icon className="h-5 w-5" style={{ color: accent }} />
            </div>
            <div>
              <p className="text-2xl font-black tracking-tight leading-none drop-shadow-sm" style={{ color: "var(--text)" }}>
                {formatNumber(value)}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider mt-1" style={{ color: "var(--muted-2)" }}>
                {label}
              </p>
            </div>
          </AnimatedPanel>
        ))}
      </div>

      {/* GitHub not synced callout */}
      {!profile?.githubUsername && (
        <AnimatedPanel delay={0.3} variant="glass-blue" className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-tight text-white mb-1">
              Connect your GitHub account
            </p>
            <p className="text-xs" style={{ color: "var(--blue-light)" }}>
              Add your GitHub username to auto-populate stars, repos, languages, and pinned projects.
            </p>
          </div>
          <Link href="/profile" className="btn btn-primary flex-shrink-0 btn-sm ring-2 ring-blue-500/50">
            Set up profile →
          </Link>
        </AnimatedPanel>
      )}

      {profile?.githubUsername && profile.repoCount === 0 && profile.stars === 0 && (
        <div
          className="rounded-xl px-5 py-4 flex items-center justify-between gap-4"
          style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)" }}
        >
          <div>
            <p className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>
              GitHub data not loaded yet
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: "var(--muted-2)" }}>
              Go to <strong>Profile</strong> and click <strong>Sync GitHub</strong> to fetch your stats.
            </p>
          </div>
          <Link href="/profile" className="btn btn-ghost flex-shrink-0 btn-sm">
            Profile → Sync
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Profile card */}
        <div className="lg:col-span-1 space-y-6">
          <AnimatedPanel delay={0.35} variant="premium-card" className="p-6">
            {/* Avatar + basic info */}
            <div className="flex items-center gap-3 mb-4">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? "avatar"}
                  className="h-14 w-14 rounded-full flex-shrink-0"
                  style={{ boxShadow: "0 0 0 2px var(--blue), 0 0 0 4px var(--blue-dim)" }}
                />
              ) : (
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0"
                  style={{ background: "linear-gradient(135deg, var(--blue) 0%, #818cf8 100%)" }}
                >
                  {user.name?.[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold truncate" style={{ color: "var(--text)" }}>
                  {user.name}
                </h2>
                <p className="text-[13px] truncate" style={{ color: "var(--muted-2)" }}>
                  {profile?.primaryRole ?? "Developer"}
                </p>
                {profile?.experienceLevel && (
                  <span
                    className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md"
                    style={{
                      background: "var(--blue-dim)",
                      color: "var(--blue)",
                      border: "1px solid var(--blue-glow)",
                    }}
                  >
                    {experienceLevelLabel(profile.experienceLevel)}
                  </span>
                )}
              </div>
            </div>

            {/* Bio */}
            {profile?.bio && (
              <p className="text-[13px] mb-4 leading-relaxed" style={{ color: "var(--text-2)" }}>
                {profile.bio}
              </p>
            )}

            {/* Meta links */}
            <div className="space-y-1.5 mb-4">
              {profile?.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "var(--muted-2)" }} />
                  <span className="text-[13px]" style={{ color: "var(--muted-2)" }}>
                    {profile.location}
                  </span>
                </div>
              )}
              {profile?.githubUsername && (
                <a
                  href={`https://github.com/${profile.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-colors"
                  style={{ color: "var(--muted-2)" }}
                >
                  <Code2 className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="text-[13px] hover:underline">@{profile.githubUsername}</span>
                </a>
              )}
              {(profile?.websiteUrl || profile?.githubBlog) && (
                <a
                  href={profile.websiteUrl ?? profile.githubBlog ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-colors"
                  style={{ color: "var(--muted-2)" }}
                >
                  <Globe className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="text-[13px] truncate hover:underline">
                    {(profile.websiteUrl ?? profile.githubBlog ?? "").replace(/^https?:\/\//, "")}
                  </span>
                </a>
              )}
              {profile?.twitterUrl && (
                <a
                  href={profile.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-colors"
                  style={{ color: "var(--muted-2)" }}
                >
                  <Twitter className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="text-[13px] hover:underline">
                    {profile.twitterUrl.split("/").pop()}
                  </span>
                </a>
              )}
            </div>

            {/* Divider */}
            <hr className="divider mb-4" />

            {/* Language breakdown */}
            {topLangs.length > 0 && (
              <div className="mb-4">
                <p className="section-title">Languages</p>
                <div className="space-y-2">
                  {topLangs.map(([lang, bytes]) => {
                    const pct = totalLangBytes > 0 ? Math.round((bytes / totalLangBytes) * 100) : 0;
                    return (
                      <div key={lang}>
                        <div className="flex justify-between mb-1">
                          <span className="text-[12px]" style={{ color: "var(--text-2)" }}>{lang}</span>
                          <span className="text-[11px]" style={{ color: "var(--muted-2)" }}>{pct}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Skills */}
            {skills.length > 0 && (
              <div className="mb-4">
                <p className="section-title">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.slice(0, 10).map((s) => (
                    <span key={s} className="stat-chip">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Top repo */}
            {profile?.topRepo && (
              <a
                href={profile.topRepoUrl ?? `https://github.com/${profile.githubUsername}/${profile.topRepo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 mt-1 transition-colors"
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                }}
              >
                <GitBranch className="h-4 w-4 flex-shrink-0" style={{ color: "var(--blue-light)" }} />
                <span className="font-mono text-[13px] flex-1 truncate" style={{ color: "var(--text)" }}>
                  {profile.topRepo}
                </span>
                {profile.topRepoStars != null && (
                  <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--muted-2)" }}>
                    <Star className="h-3 w-3" />
                    {formatNumber(profile.topRepoStars)}
                  </span>
                )}
              </a>
            )}

            {/* Edit profile link */}
            <Link href="/profile" className="block w-full mt-6">
              <MagneticButton className="w-full btn-sm">
                Edit Profile
              </MagneticButton>
            </Link>
          </AnimatedPanel>

          {/* Contribution graph */}
          {profile?.githubUsername && (
            <AnimatedPanel delay={0.4} variant="premium-card" className="p-5">
              <p className="section-title">Contribution Activity</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://ghchart.rshah.org/2563EB/${profile.githubUsername}`}
                alt={`${profile.githubUsername}'s contributions`}
                className="w-full rounded"
                style={{ opacity: 0.85 }}
              />
            </AnimatedPanel>
          )}
        </div>

        {/* Right: Applications + Pinned repos + Jobs */}
        <div className="lg:col-span-2 space-y-6">
          {/* Applications */}
          <AnimatedPanel delay={0.45} variant="premium-card" className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-bold" style={{ color: "var(--text)" }}>
                Recent Applications
              </h2>
              <Link
                href="/applications"
                className="text-[12px] transition-colors"
                style={{ color: "var(--blue-light)" }}
              >
                View all →
              </Link>
            </div>

            {user.applications.length === 0 ? (
              <div className="text-center py-8">
                <Briefcase className="h-10 w-10 mx-auto mb-3" style={{ color: "var(--border-2)" }} />
                <p className="text-[13px]" style={{ color: "var(--muted-2)" }}>
                  No applications yet.
                </p>
                <Link
                  href="/jobs"
                  className="mt-2 inline-block text-[13px]"
                  style={{ color: "var(--blue-light)" }}
                >
                  Browse open jobs →
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {user.applications.map((app) => {
                  const Icon = statusIcon[app.status] ?? Clock;
                  return (
                    <div
                      key={app.id}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                      style={{
                        background: "var(--surface-2)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-[13px] font-medium truncate"
                          style={{ color: "var(--text)" }}
                        >
                          {app.job.title}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--muted-2)" }}>
                          {app.job.company}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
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
          </AnimatedPanel>

          {/* Pinned repos */}
          {pinnedRepos.length > 0 && (
            <AnimatedPanel delay={0.5} variant="premium-card" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-bold" style={{ color: "var(--text)" }}>
                  Pinned Repositories
                </h2>
                {profile?.githubUsername && (
                  <a
                    href={`https://github.com/${profile.githubUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12px] flex items-center gap-1 transition-colors"
                    style={{ color: "var(--muted-2)" }}
                  >
                    <ExternalLink className="h-3 w-3" />
                    GitHub
                  </a>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {pinnedRepos.slice(0, 6).map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg p-3 card-hover"
                    style={{
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-[13px] font-semibold truncate" style={{ color: "var(--text)" }}>
                        {repo.name}
                      </span>
                      {repo.primaryLanguage && (
                        <span
                          className="h-2.5 w-2.5 rounded-full flex-shrink-0 mt-0.5"
                          style={{ background: repo.primaryLanguage.color ?? "var(--muted)" }}
                          title={repo.primaryLanguage.name}
                        />
                      )}
                    </div>
                    {repo.description && (
                      <p
                        className="text-[11px] mb-2 line-clamp-2"
                        style={{ color: "var(--muted-2)" }}
                      >
                        {repo.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3">
                      {repo.primaryLanguage && (
                        <span className="text-[11px]" style={{ color: "var(--muted-2)" }}>
                          {repo.primaryLanguage.name}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--muted-2)" }}>
                        <Star className="h-3 w-3" />
                        {formatNumber(repo.stargazerCount)}
                      </span>
                      <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--muted-2)" }}>
                        <GitFork className="h-3 w-3" />
                        {formatNumber(repo.forkCount)}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </AnimatedPanel>
          )}

          {/* Recommended jobs */}
          <AnimatedPanel delay={0.55} variant="none">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-bold" style={{ color: "var(--text)" }}>
                Recommended Jobs
              </h2>
              <Link
                href="/jobs"
                className="text-[12px] transition-colors"
                style={{ color: "var(--blue-light)" }}
              >
                Browse all →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {recentJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  applied={appliedJobIds.has(job.id)}
                />
              ))}
            </div>
          </AnimatedPanel>
        </div>
      </div>
    </div>
  );
}
