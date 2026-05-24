import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { MotionDiv, MotionCard } from "@/components/dashboard/motion-wrapper";
import Link from "next/link";
import {
  Star,
  GitBranch,
  Users,
  Briefcase,
  Activity,
  MapPin,
  ExternalLink,
  Code2,
  GitFork,
  ArrowRight,
  Info,
  Edit2,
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
    <svg viewBox="0 0 100 100" className="w-16 h-8 overflow-visible" preserveAspectRatio="none">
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
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,100 ${points} 100,100`} fill="url(#chartGradient)" />
          <polyline points={points} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((d, i) => (
             <circle key={i} cx={(i / (data.length - 1)) * 100} cy={100 - (d / max) * 100} r="2.5" fill="var(--surface)" stroke="#3b82f6" strokeWidth="2" />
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
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="var(--border)" strokeWidth="6" className="text-slate-100 dark:text-slate-800" />
        <circle 
          cx="48" 
          cy="48" 
          r={radius} 
          fill="none" 
          stroke="#3b82f6" 
          strokeWidth="6" 
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      {/* Sparkline in the middle */}
      <div className="absolute inset-0 flex items-center justify-center p-5">
         <Sparkline data={[2, 4, 3, 5, 8, 6, 9]} color="#3b82f6" />
      </div>
    </div>
  );
}

function DashboardJobCard({ job, applied }: { job: any; applied: boolean }) {
  const isFeatured = job.isFeatured || job.difficulty === "staff" || job.difficulty === "senior";
  const badgeText = job.isHot ? "Hot" : job.isNew ? "New" : job.difficulty === "mid" || job.difficulty === "intermediate" ? "Mid Level" : isFeatured ? "Featured" : "";
  const badgeClass = job.isHot 
    ? "bg-orange-500/10 text-orange-500 border-orange-500/20" 
    : job.isNew 
    ? "bg-green-500/10 text-green-500 border-green-500/20" 
    : job.difficulty === "mid" || job.difficulty === "intermediate" 
    ? "bg-purple-500/10 text-purple-500 border-purple-500/20" 
    : "bg-blue-500/10 text-blue-500 border-blue-500/20";

  return (
    <div className="panel p-5 flex flex-col justify-between min-h-[170px] relative hover:border-blue-500/50 transition-all group">
      <Link href={`/jobs/${job.slug}`} className="absolute inset-0 z-0" aria-label={`View ${job.title}`} />
      
      <div className="flex justify-between items-start mb-3 relative z-10">
        {/* Company Logo */}
        <div className="w-10 h-10 rounded-lg bg-[#111827] flex items-center justify-center text-white font-bold text-sm overflow-hidden flex-shrink-0">
          {job.logo ? (
            <img src={job.logo} alt={job.company} className="w-full h-full object-cover" />
          ) : (
            <span>{job.company?.[0]?.toUpperCase()}</span>
          )}
        </div>

        {/* Badges / Bookmark */}
        <div className="flex items-center gap-2">
          {badgeText && (
            <span className={cn("px-2 py-0.5 rounded text-[9px] font-bold uppercase border", badgeClass)}>
              {badgeText}
            </span>
          )}
          <button className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted-2)] hover:text-[var(--text)] transition-colors relative z-20">
            <Bookmark className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-1 mb-3 relative z-10">
        <div className="text-[11px] font-bold text-[var(--muted-2)] truncate">{job.company}</div>
        <h3 className="text-[13px] font-extrabold text-[var(--text)] group-hover:text-blue-500 transition-colors leading-snug line-clamp-2">{job.title}</h3>
      </div>

      <div className="flex items-center gap-2 text-[11px] font-bold text-[var(--muted)] relative z-10 pt-2 border-t border-[var(--border)]">
        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {job.isRemote ? "Remote" : job.location || "Remote"}</span>
        <span>•</span>
        <span>{job.workType || "Full-time"}</span>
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
    { label: "Stars Earned", sub: "Keep contributing!", value: profile?.stars ?? 0, icon: Star, color: "#3b82f6", data: statsData.stars },
    { label: "Repositories", sub: "Active this month", value: profile?.repoCount ?? 0, icon: GitBranch, color: "#22c55e", data: statsData.repos },
    { label: "Followers", sub: "Grow your network", value: profile?.followers ?? 0, icon: Users, color: "#a855f7", data: statsData.followers },
    { label: "Applications", sub: "Applied so far", value: user.applications.length, icon: Briefcase, color: "#f97316", data: statsData.apps },
  ];

  const mockRecommendedJobs = [
    {
      id: "mock-1",
      slug: "full-stack-developer-devdock",
      title: "Full Stack Developer",
      company: "DevDock",
      logo: "https://logo.clearbit.com/github.com",
      location: "San Francisco, CA",
      isRemote: true,
      workType: "Full-time",
      isFeatured: true,
      difficulty: "intermediate",
      skills: ["React", "TypeScript", "Node.js"]
    },
    {
      id: "mock-2",
      slug: "frontend-developer-react-kovai-labs",
      title: "Frontend Developer (React)",
      company: "Kovai Labs",
      logo: "https://logo.clearbit.com/reactjs.org",
      location: "Coimbatore, India",
      isRemote: true,
      workType: "Full-time",
      difficulty: "intermediate",
      skills: ["React", "JavaScript", "CSS"]
    },
    {
      id: "mock-3",
      slug: "backend-engineer-node-buildcraft",
      title: "Backend Engineer (Node.js)",
      company: "Buildcraft",
      logo: "https://logo.clearbit.com/nodejs.org",
      location: "Remote",
      isRemote: true,
      workType: "Full-time",
      isNew: true,
      difficulty: "senior",
      skills: ["Node.js", "Express", "PostgreSQL"]
    },
    {
      id: "mock-4",
      slug: "typescript-developer-codewave",
      title: "TypeScript Developer",
      company: "CodeWave",
      logo: "https://logo.clearbit.com/typescriptlang.org",
      location: "London, UK",
      isRemote: true,
      workType: "Full-time",
      isHot: true,
      difficulty: "junior",
      skills: ["TypeScript", "Next.js", "React"]
    }
  ];

  const jobsToRender = recentJobs.length > 0 
    ? recentJobs.map(j => ({
        id: j.id,
        slug: j.slug,
        title: j.title,
        company: j.company,
        logo: undefined,
        location: j.location,
        isRemote: j.isRemote,
        workType: j.workType,
        isFeatured: j.difficulty === "staff" || j.difficulty === "senior",
        difficulty: j.difficulty,
        skills: j.skills
      }))
    : mockRecommendedJobs;

  return (
    <div className="space-y-6 pb-12 w-full max-w-7xl mx-auto">
      
      {/* Top Banner Row */}
      <MotionDiv 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Welcome Banner */}
        <div className="panel lg:col-span-2 p-8 flex flex-col justify-center min-h-[220px] relative overflow-hidden bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border border-blue-500/20">
          {/* 3D Character Illustration */}
          <img 
            src="/HeroCharacter.png" 
            alt="Developer Character" 
            className="absolute right-6 bottom-0 h-48 object-contain pointer-events-none z-0 select-none hidden md:block" 
          />
          <div className="relative z-10 max-w-md">
            <h1 className="text-2xl font-extrabold text-[var(--text)] tracking-tight mb-2">
              Good evening, {user.name?.split(" ")[0] ?? "Developer"}! 👋
            </h1>
            <p className="text-[14px] text-[var(--muted-2)] font-semibold mb-6">
              Keep building, keep growing. You're doing great.
            </p>
            <div className="flex items-center gap-3">
              <Link href="/jobs" className="btn btn-primary h-10 px-5 text-sm font-bold shadow-md shadow-blue-500/15">
                Browse Jobs &rarr;
              </Link>
              <Link href="/applications" className="btn btn-ghost h-10 px-5 text-sm font-bold border border-[var(--border)] hover:bg-[var(--surface-2)]">
                View Applications
              </Link>
            </div>
          </div>
        </div>

        {/* Reputation Score Card */}
        <div className="panel p-6 flex flex-col justify-between min-h-[220px]">
          <div className="flex justify-between items-start h-full w-full">
            <div className="flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center gap-1.5 text-[var(--muted-2)] font-bold text-xs mb-2">
                  Reputation Score <Info className="w-3.5 h-3.5" />
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-black text-[var(--text)]">{Math.round(profile?.reputationScore ?? 0).toFixed(1)}</span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-500 border border-green-500/20">
                    ↑ 12%
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-[13px] font-bold text-[var(--text)]">Great progress!</p>
              </div>
            </div>
            
            <div className="h-full flex items-center justify-center">
              <CircularProgress score={profile?.reputationScore ?? 0} percentage={75} />
            </div>
          </div>
        </div>
      </MotionDiv>

      {/* Stat Cards */}
      <MotionDiv 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {statCards.map((stat) => (
          <MotionCard key={stat.label} className="panel p-5 flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 text-[var(--muted-2)]">
                <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                <span className="text-xs font-bold">{stat.label}</span>
              </div>
              <div className="text-2xl font-black text-[var(--text)]">{formatNumber(stat.value)}</div>
              <p className="text-[11px] font-medium text-[var(--muted)] mt-1">{stat.sub}</p>
            </div>
            <div className="w-16 h-8 opacity-75">
              <Sparkline data={stat.data} color={stat.color} />
            </div>
          </MotionCard>
        ))}
      </MotionDiv>

      {/* Main 3 Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Profile & Streak */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-4 space-y-6">
          <MotionCard className="panel p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="relative flex-shrink-0">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-md overflow-hidden bg-gradient-to-tr from-orange-500 to-amber-500">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt={user.name ?? ""} className="w-full h-full object-cover" />
                  ) : (
                    user.name?.[0]?.toUpperCase() ?? "H"
                  )}
                </div>
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-[var(--surface)]" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base font-extrabold text-[var(--text)] truncate">{user.name}</h2>
                <p className="text-[13px] font-semibold text-[var(--muted-2)] truncate mt-0.5">{profile?.primaryRole ?? "Developer"}</p>
                <div className="inline-flex mt-2 px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold border border-blue-500/20">
                  {experienceLevelLabel(profile?.experienceLevel ?? "junior")}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 mb-6">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--muted-2)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                {profile?.location ?? "Remote"}
              </div>
              {profile?.githubUsername && (
                <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[12px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)] transition-colors">
                  <Code2 className="w-3.5 h-3.5 text-[var(--muted)]" />
                  @{profile.githubUsername}
                </a>
              )}
              <Link href="/profile" className="flex items-center gap-1.5 text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline pt-1">
                View GitHub Profile <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            <div className="pt-5 border-t border-[var(--border)]">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-[13px] font-bold text-[var(--text)]">Top Skills</h3>
                <Link href="/profile" className="flex items-center gap-1 text-[11px] font-bold text-[var(--muted-2)] hover:text-[var(--text)]">
                  <Edit2 className="w-3 h-3" /> Edit
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skills.length > 0 ? skills.slice(0, 5).map(skill => (
                  <span key={skill} className="px-2.5 py-1 rounded-md bg-[var(--surface-2)] text-[var(--text)] text-[11px] font-bold border border-[var(--border)]">
                    {skill}
                  </span>
                )) : (
                  <span className="text-xs text-[var(--muted)]">No skills added</span>
                )}
              </div>
            </div>
          </MotionCard>

          <MotionCard className="panel p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                <span className="text-green-500 text-sm">🔥</span>
              </div>
              <div>
                <div className="text-lg font-black text-[var(--text)] leading-none">7</div>
                <div className="text-[10px] font-bold text-[var(--muted-2)] mt-0.5">Day Streak</div>
              </div>
              <div className="ml-auto text-[10px] font-bold text-[var(--muted-2)]">Keep it up! 🔥</div>
            </div>

            {/* Fake Contribution Grid matching weekly labels */}
            <div className="flex flex-col gap-1.5 mt-4">
              <div className="flex justify-between text-[9px] font-bold text-[var(--muted-2)] px-1">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 28 }).map((_, idx) => {
                  const level = [0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1, 1, 2, 0, 1, 3, 2, 0, 1, 2, 3, 1, 0, 2, 3][idx];
                  const bgClass = 
                    level === 0 ? "bg-[var(--surface-3)]" :
                    level === 1 ? "bg-emerald-500/20" :
                    level === 2 ? "bg-emerald-500/50" :
                    "bg-emerald-500";
                  return (
                    <div key={idx} className={cn("aspect-square rounded-[3px] transition-colors", bgClass)} />
                  );
                })}
              </div>
            </div>
          </MotionCard>
        </MotionDiv>

        {/* MIDDLE COLUMN: Recent Applications & Pinned Repos */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="lg:col-span-4 space-y-6">
          
          <MotionCard className="panel p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-bold text-[var(--text)]">Recent Applications</h2>
              <Link href="/applications" className="text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="space-y-3">
              {user.applications.length > 0 ? user.applications.slice(0, 2).map(app => (
                <div key={app.id} className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-blue-500/30 transition-colors">
                  <div className="w-9 h-9 rounded-lg bg-[#111827] flex items-center justify-center flex-shrink-0 text-white font-black text-sm">
                    {app.job.company?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[13px] font-extrabold text-[var(--text)] truncate">{app.job.title}</h3>
                    <p className="text-[11px] font-bold text-[var(--muted-2)] truncate mt-0.5">{app.job.company}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider", statusColor(app.status))}>
                      {app.status}
                    </span>
                    <span className="text-[9px] font-bold text-[var(--muted)]">Applied 2d ago</span>
                  </div>
                </div>
              )) : (
                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="w-9 h-9 rounded-lg bg-[#111827] flex items-center justify-center flex-shrink-0 text-white font-black text-sm">
                    O
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[13px] font-extrabold text-[var(--text)] truncate">Open Source Core Contributor (Frontend / Backend / Systems)</h3>
                    <p className="text-[11px] font-bold text-[var(--muted-2)] truncate mt-0.5">Competitive Discipline Platform</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-500 border border-purple-500/20">
                      Interview
                    </span>
                    <span className="text-[9px] font-bold text-[var(--muted)]">Applied 2d ago</span>
                  </div>
                </div>
              )}
            </div>
          </MotionCard>

          <MotionCard className="panel p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-bold text-[var(--text)]">Pinned Repositories</h2>
              <a href={`https://github.com/${profile?.githubUsername || ""}`} target="_blank" rel="noopener noreferrer" className="text-[12px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">
                View on GitHub <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            
            <div className="space-y-3">
              {pinnedRepos.length > 0 ? pinnedRepos.slice(0, 1).map(repo => (
                <div key={repo.name} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-[var(--muted)]" />
                      <span className="text-[13px] font-bold text-[var(--text)]">{repo.name}</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-green-500/10 text-green-500 text-[9px] font-bold border border-green-500/20">Public</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                  </div>
                  <p className="text-[11px] font-medium text-[var(--muted-2)] mb-3 line-clamp-2">
                    {repo.description || "No description provided."}
                  </p>
                  <div className="flex items-center gap-4 text-[11px] font-bold text-[var(--muted-2)]">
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
                <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-[var(--muted)]" />
                      <span className="text-[13px] font-bold text-[var(--text)]">psgmxforks</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-green-500/10 text-green-500 text-[9px] font-bold border border-green-500/20">Public</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                  </div>
                  <p className="text-[11px] font-medium text-[var(--muted-2)] mb-3 line-clamp-2">
                    Forks collection and experiments
                  </p>
                  <div className="flex items-center gap-4 text-[11px] font-bold text-[var(--muted-2)]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      TypeScript
                    </span>
                    <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" /> 0</span>
                    <span className="flex items-center gap-1"><GitFork className="w-3.5 h-3.5" /> 0</span>
                  </div>
                </div>
              )}
            </div>
          </MotionCard>
        </MotionDiv>

        {/* RIGHT COLUMN: Activity Overview */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-4">
          <MotionCard className="panel p-6 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[15px] font-bold text-[var(--text)]">Activity Overview</h2>
                <button className="flex items-center gap-1 text-[11px] font-bold text-[var(--muted-2)] px-2 py-1 rounded-md border border-[var(--border)] hover:bg-[var(--surface-2)]">
                  This Month <span className="text-[8px]">▼</span>
                </button>
              </div>
              
              <ActivityChart />
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-[var(--border)]">
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col justify-center items-center text-center">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 mb-2 shrink-0"><Code2 className="w-4 h-4" /></div>
                <div className="text-sm font-black text-[var(--text)]">23</div>
                <div className="text-[9px] font-bold text-[var(--muted-2)] mt-0.5">Contributions</div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col justify-center items-center text-center">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-500 mb-2 shrink-0"><GitBranch className="w-4 h-4" /></div>
                <div className="text-sm font-black text-[var(--text)]">14</div>
                <div className="text-[9px] font-bold text-[var(--muted-2)] mt-0.5">Commits</div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex flex-col justify-center items-center text-center">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 mb-2 shrink-0"><GitPullRequest className="w-4 h-4" /></div>
                <div className="text-sm font-black text-[var(--text)]">6</div>
                <div className="text-[9px] font-bold text-[var(--muted-2)] mt-0.5">PRs Merged</div>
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
              <p className="text-xs font-bold text-[var(--muted-2)] mt-0.5">Jobs that match your skills and profile</p>
            </div>
          </div>
          <Link href="/jobs" className="text-[13px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
            Browse all jobs <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {jobsToRender.map((job) => (
             <DashboardJobCard key={job.id} job={job} applied={appliedJobIds.has(job.id)} />
          ))}
        </div>
      </MotionDiv>
      
    </div>
  );
}
