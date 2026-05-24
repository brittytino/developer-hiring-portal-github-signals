import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { JobCard } from "@/components/job/job-card";
import { MotionDiv, MotionCard } from "@/components/dashboard/motion-wrapper";
import Link from "next/link";
import {
  Star,
  GitBranch,
  Users,
  Briefcase,
  Activity,
  MapPin,
  Globe,
  Twitter,
  ExternalLink,
  Code2,
  GitFork,
  ArrowRight,
  Info,
  Edit2,
  TrendingUp,
  Bookmark,
  Clock,
  CheckCircle,
  XCircle,
  Zap,
  GitPullRequest
} from "lucide-react";
import { formatNumber, experienceLevelLabel, statusColor } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";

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

// Reusable SVG Sparkline
function Sparkline({ data, color }: { data: number[], color: string }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data.map((d, i) => `${(i / (data.length - 1)) * 100},${100 - ((d - min) / range) * 100}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" className="w-16 h-8 preserve-3d overflow-visible" preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ActivityChart() {
  const data = [5, 12, 8, 15, 10, 18, 12, 25, 18, 22, 10, 14];
  const max = Math.max(...data);
  const points = data.map((d, i) => `${(i / (data.length - 1)) * 100},${100 - (d / max) * 100}`).join(" ");
  return (
    <div className="relative w-full h-[180px] mt-4">
      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-6">
        {[20, 15, 10, 5, 0].map(v => (
          <div key={v} className="flex items-center gap-3 w-full">
            <span className="text-[10px] text-[var(--muted-2)] w-4 text-right font-medium">{v}</span>
            <div className="h-px bg-[var(--border)] w-full opacity-60" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 pl-8 pb-6">
        <svg viewBox="0 0 100 100" className="w-full h-full preserve-3d overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,100 ${points} 100,100`} fill="url(#chartGradient)" />
          <polyline points={points} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((d, i) => (
             <circle key={i} cx={(i / (data.length - 1)) * 100} cy={100 - (d / max) * 100} r="2.5" fill="#fff" stroke="#3b82f6" strokeWidth="1.5" />
          ))}
        </svg>
      </div>
      <div className="absolute bottom-0 left-8 right-0 flex justify-between text-[9px] font-semibold text-[var(--muted-2)]">
        <span>May 18</span><span>May 23</span><span>May 28</span><span>Jun 02</span><span>Jun 07</span><span>Jun 12</span><span>Jun 17</span><span>Jun 22</span>
      </div>
    </div>
  )
}

function CircularProgress({ score, percentage }: { score: number, percentage: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      {/* Background track */}
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
        <circle cx="56" cy="56" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-white/10" />
        <circle 
          cx="56" 
          cy="56" 
          r={radius} 
          fill="none" 
          stroke="url(#gradient)" 
          strokeWidth="8" 
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
      </svg>
      {/* Sparkline in the middle */}
      <div className="absolute inset-0 flex items-center justify-center">
         <Sparkline data={[2, 4, 3, 6, 8, 7, 9]} color="#fff" />
      </div>
    </div>
  );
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
  
  await expireJobsIfNeeded();
  const now = new Date();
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
  
  // Fake graph data for sparklines to match design
  const statsData = {
    stars: [2, 4, 3, 7, 5, 8],
    repos: [1, 2, 3, 4, 5, 6],
    followers: [1, 1, 2, 4, 7, 9],
    apps: [3, 2, 4, 3, 5, 4]
  };

  const statCards = [
    { label: "Stars Earned", sub: "Keep contributing!", value: profile?.stars ?? 0, icon: Star, color: "#3b82f6", bg: "bg-blue-500/10", data: statsData.stars },
    { label: "Repositories", sub: "Active this month", value: profile?.repoCount ?? 0, icon: GitBranch, color: "#22c55e", bg: "bg-green-500/10", data: statsData.repos },
    { label: "Followers", sub: "Grow your network", value: profile?.followers ?? 0, icon: Users, color: "#a855f7", bg: "bg-purple-500/10", data: statsData.followers },
    { label: "Applications", sub: "Applied so far", value: user.applications.length, icon: Briefcase, color: "#f97316", bg: "bg-orange-500/10", data: statsData.apps },
  ];

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner Row */}
      <MotionDiv 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6"
      >
        {/* Welcome Banner */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-blue-50 via-indigo-50/50 to-purple-50 dark:from-blue-900/20 dark:via-indigo-900/20 dark:to-purple-900/20 border border-[var(--border)] shadow-sm flex flex-col justify-center p-8 min-h-[220px]">
          <div className="relative z-10 max-w-xl">
            <h1 className="text-3xl font-extrabold text-[var(--text)] tracking-tight mb-2">
              Good evening, {user.name?.split(" ")[0] ?? "Developer"}! 👋
            </h1>
            <p className="text-[var(--text-2)] font-medium mb-6">
              Keep building, keep growing. You're doing great.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/jobs" className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all active:scale-95">
                Browse Jobs <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
              <Link href="/applications" className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-95 shadow-sm">
                View Applications
              </Link>
            </div>
          </div>
          
          {/* Decorative Elements */}
          <div className="absolute right-12 bottom-0 w-64 h-56 pointer-events-none hidden md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/HeroCharacter.png" alt="Developer" className="w-full h-full object-contain object-bottom" />
          </div>
          <div className="absolute top-8 right-[30%] bg-blue-600 text-white p-2 rounded-lg text-xs font-black transform -rotate-12 shadow-xl shadow-blue-500/20 hidden lg:block">
            &lt;/&gt;
          </div>
          <div className="absolute bottom-10 right-8 bg-white dark:bg-slate-800 p-2 rounded-lg text-xs shadow-xl hidden md:block">
            {/* A small leaf or plant icon substitute */}
            🪴
          </div>
        </div>

        {/* Reputation Score Card */}
        <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-6 flex flex-col justify-between text-white shadow-xl min-h-[220px]">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-1.5 text-slate-400 font-medium text-xs mb-2">
                Reputation Score <Info className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-black">{Math.round(profile?.reputationScore ?? 0).toFixed(1)}</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-500/20 text-green-400">
                  ↑ 12%
                </span>
              </div>
              <p className="text-slate-300 text-xs font-medium mt-3">Great progress!</p>
            </div>
            <CircularProgress score={profile?.reputationScore ?? 0} percentage={75} />
          </div>
        </div>
      </MotionDiv>

      {/* Stat Cards */}
      <MotionDiv 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {statCards.map((stat, idx) => (
          <MotionCard key={stat.label} className="p-5 flex items-center justify-between">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stat.bg}`}>
              <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
            </div>
            <div className="flex-1 px-4 text-center">
              <div className="text-2xl font-extrabold text-[var(--text)]">{formatNumber(stat.value)}</div>
              <div className="text-[11px] font-bold text-[var(--text)] mt-1">{stat.label}</div>
              <div className="text-[10px] font-semibold text-[var(--muted-2)]">{stat.sub}</div>
            </div>
            <div className="w-16">
              <Sparkline data={stat.data} color={stat.color} />
            </div>
          </MotionCard>
        ))}
      </MotionDiv>

      {/* Main 3 Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Profile & Streak */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-3 space-y-6">
          <MotionCard className="p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl flex-shrink-0 shadow-lg shadow-orange-500/20" style={{ background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)' }}>
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt={user.name ?? ""} className="w-full h-full rounded-2xl object-cover" />
                ) : (
                  user.name?.[0]?.toUpperCase() ?? "H"
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base font-bold text-[var(--text)] truncate">{user.name}</h2>
                <p className="text-[13px] font-medium text-[var(--text-2)] truncate">{profile?.primaryRole ?? "Developer"}</p>
                <div className="inline-flex mt-1.5 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold border border-blue-500/20">
                  {experienceLevelLabel(profile?.experienceLevel ?? "junior")}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 mb-6">
              <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--muted-2)]">
                <MapPin className="w-3.5 h-3.5" />
                {profile?.location ?? "Remote"}
              </div>
              <a href={`https://github.com/${profile?.githubUsername ?? ""}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[12px] font-medium text-[var(--muted-2)] hover:text-[var(--text)] transition-colors">
                <Code2 className="w-3.5 h-3.5" />
                @{profile?.githubUsername ?? "github"}
              </a>
              <Link href="/profile" className="flex items-center gap-2 text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline">
                View GitHub Profile <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            <div className="pt-5 border-t border-[var(--border)]">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-[13px] font-bold text-[var(--text)]">Top Skills</h3>
                <Link href="/profile" className="flex items-center gap-1 text-[10px] font-bold text-[var(--muted-2)] hover:text-[var(--text)]">
                  <Edit2 className="w-3 h-3" /> Edit
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.length > 0 ? skills.slice(0, 4).map(skill => (
                  <span key={skill} className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold border border-blue-100 dark:border-blue-500/20">
                    {skill}
                  </span>
                )) : (
                  <span className="text-xs text-[var(--muted)]">No skills added</span>
                )}
              </div>
            </div>
          </MotionCard>

          <MotionCard className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
                <span className="text-green-500 text-sm">🔥</span>
              </div>
              <div>
                <div className="text-lg font-black text-[var(--text)] leading-none">7</div>
                <div className="text-[10px] font-bold text-[var(--muted-2)] mt-0.5">Day Streak</div>
              </div>
              <div className="ml-auto text-[10px] font-bold text-[var(--muted-2)]">Keep it up! 🔥</div>
            </div>
            {/* Fake Contribution Grid */}
            <div className="flex flex-col gap-1 mt-2">
              <div className="flex justify-end gap-3 text-[8px] font-bold text-[var(--muted)] mb-1">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
              </div>
              {[1,2,3].map(row => (
                <div key={row} className="flex justify-end gap-1">
                  {[1,2,3,4,5,6,7].map(col => {
                    const active = Math.random() > 0.4;
                    return (
                      <div key={col} className={`w-4 h-4 rounded-[3px] ${active ? 'bg-green-500' : 'bg-[var(--surface-3)]'} opacity-${active ? (Math.floor(Math.random() * 3)+2)*20 : 100}`} />
                    )
                  })}
                </div>
              ))}
            </div>
          </MotionCard>
        </MotionDiv>

        {/* MIDDLE COLUMN: Recent Applications & Pinned Repos */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="lg:col-span-5 space-y-6">
          
          <MotionCard className="p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-bold text-[var(--text)]">Recent Applications</h2>
              <Link href="/applications" className="text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="space-y-3">
              {user.applications.length > 0 ? user.applications.slice(0, 3).map(app => (
                <div key={app.id} className="flex items-start gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--blue-glow)] transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-[#0f172a] flex items-center justify-center flex-shrink-0 text-white shadow-md">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[13px] font-bold text-[var(--text)] truncate">{app.job.title}</h3>
                    <p className="text-[11px] font-semibold text-[var(--muted-2)] truncate">{app.job.company}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider", statusColor(app.status))}>
                      {app.status}
                    </span>
                    <span className="text-[9px] font-bold text-[var(--muted)]">Applied 2 days ago</span>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[var(--muted)] py-4 text-center">No applications yet.</p>
              )}
            </div>
          </MotionCard>

          <MotionCard className="p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-bold text-[var(--text)]">Pinned Repositories</h2>
              <Link href="/profile" className="text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                View on GitHub <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="space-y-3">
              {pinnedRepos.length > 0 ? pinnedRepos.slice(0, 2).map(repo => (
                <div key={repo.name} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-[var(--muted-2)]" />
                      <span className="text-[13px] font-bold text-[var(--text)]">{repo.name}</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-green-500/10 text-green-500 text-[9px] font-bold border border-green-500/20">Public</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)]" />
                  </div>
                  <p className="text-[11px] font-medium text-[var(--muted-2)] mb-3 line-clamp-2">
                    {repo.description || "No description provided."}
                  </p>
                  <div className="flex items-center gap-4 text-[11px] font-bold text-[var(--muted)]">
                    {repo.primaryLanguage && (
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ background: repo.primaryLanguage.color }} />
                        {repo.primaryLanguage.name}
                      </span>
                    )}
                    <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" /> {formatNumber(repo.stargazerCount)}</span>
                    <span className="flex items-center gap-1"><GitFork className="w-3.5 h-3.5" /> {formatNumber(repo.forkCount)}</span>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[var(--muted)] py-4 text-center">No pinned repositories.</p>
              )}
            </div>
          </MotionCard>
        </MotionDiv>

        {/* RIGHT COLUMN: Activity Overview */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-4">
          <MotionCard className="p-6 h-full flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[15px] font-bold text-[var(--text)]">Activity Overview</h2>
              <button className="flex items-center gap-1 text-[11px] font-bold text-[var(--muted-2)] px-2 py-1 rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]">
                This Month <span className="text-[8px]">▼</span>
              </button>
            </div>
            
            <ActivityChart />

            <div className="grid grid-cols-2 gap-3 mt-auto pt-6">
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500"><Code2 className="w-4 h-4" /></div>
                <div>
                  <div className="text-sm font-black text-[var(--text)]">23</div>
                  <div className="text-[9px] font-bold text-[var(--muted-2)]">Contributions</div>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-500"><GitBranch className="w-4 h-4" /></div>
                <div>
                  <div className="text-sm font-black text-[var(--text)]">14</div>
                  <div className="text-[9px] font-bold text-[var(--muted-2)]">Commits</div>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center gap-3 col-span-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500"><GitPullRequest className="w-4 h-4" /></div>
                <div>
                  <div className="text-sm font-black text-[var(--text)]">6</div>
                  <div className="text-[9px] font-bold text-[var(--muted-2)]">PRs Merged</div>
                </div>
              </div>
            </div>
          </MotionCard>
        </MotionDiv>

      </div>

      {/* Bottom Row: Recommended Jobs */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <div className="flex items-end justify-between mb-5 mt-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[var(--text)]">Recommended for you</h2>
              <p className="text-xs font-semibold text-[var(--muted-2)] mt-0.5">Jobs that match your skills and profile</p>
            </div>
          </div>
          <Link href="/jobs" className="text-[13px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
            Browse all jobs <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        
        <div className="flex overflow-x-auto gap-4 pb-4 snap-x">
          {recentJobs.map((job) => (
            <div key={job.id} className="min-w-[280px] sm:min-w-[320px] max-w-[320px] snap-start flex-shrink-0">
               <JobCard job={job} applied={appliedJobIds.has(job.id)} />
            </div>
          ))}
        </div>
      </MotionDiv>
      
    </div>
  );
}
