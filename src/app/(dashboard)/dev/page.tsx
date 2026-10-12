import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fetchGitHubActivity } from "@/lib/github";
import { redirect } from "next/navigation";
import { MotionDiv, MotionCard } from "@/components/dashboard/motion-wrapper";
import Link from "next/link";
import { Greeting } from "@/components/dashboard/Greeting";
import {
  Star,
  GitBranch,
  Users,
  Briefcase,
  MapPin,
  ExternalLink,
  Code2,
  GitFork,
  ArrowRight,
  Info,
  Edit2,
  Zap,
  GitPullRequest,
  CheckCircle2,
  ChevronRight,
  ChevronDown
} from "lucide-react";
import { formatNumber, experienceLevelLabel, statusColor, formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { formatDistanceToNow } from "date-fns";
import { HelpTip } from "@/components/ui/help-tip";
import { signalLabel } from "@/lib/scoring";
import { BookmarkButton } from "@/components/job/bookmark-button";

export const metadata: Metadata = { title: "Developer Dashboard | Crew" };

interface PinnedRepo {
  name: string;
  url: string;
  description?: string;
  stargazerCount: number;
  forkCount: number;
  primaryLanguage?: { name: string; color: string } | null;
}


// Activity Chart Area matching the premium UI
function ActivityChart({ data = [] }: { data?: { date: string, count: number }[] }) {
  if (!data || data.length === 0 || data.every((d) => !d.count)) {
    return (
      <div className="relative w-full h-[180px] mt-4 flex flex-col items-center justify-center gap-1 text-center px-6 border border-dashed border-[var(--border-2)] rounded-xl">
        <p className="text-[13px] font-semibold text-[var(--text-2)]">No public contributions this month</p>
        <p className="text-[12px] text-[var(--muted)]">Commits, PRs and issues on GitHub show up here after your next sync.</p>
      </div>
    );
  }

  const counts = data.map(d => d.count);
  const max = Math.max(...counts, 4); // minimum ceiling of 4 for better visual scale

  // Y-axis labels based on max
  const yLabels = [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0];

  const points = counts.map((d, i) => `${(i / Math.max(counts.length - 1, 1)) * 100},${100 - (d / max) * 100}`).join(" ");
  
  // Pick a few equidistant dates for X-axis
  const xLabels = [];
  const numLabels = 6;
  for (let i = 0; i < numLabels; i++) {
    const idx = Math.floor(i * (data.length - 1) / (numLabels - 1));
    const d = new Date(data[idx]?.date || "");
    xLabels.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
  }

  return (
    <div className="relative w-full h-[180px] mt-4">
      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-6">
        {yLabels.map((v, idx) => (
          <div key={idx} className="flex items-center gap-4 w-full">
            <span className="text-[11px] text-[var(--muted)] w-4 text-right font-medium">{v}</span>
            <div className="h-px bg-[var(--border)] w-full" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 pl-10 pb-6">
        <svg viewBox="0 -10 100 120" className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,100 ${points} 100,100`} fill="url(#chartGradient)" />
          <polyline points={points} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {counts.map((d, i) => (
             <circle key={i} cx={(i / Math.max(counts.length - 1, 1)) * 100} cy={100 - (d / max) * 100} r="2.5" fill="white" stroke="#3b82f6" strokeWidth="2" />
          ))}
        </svg>
      </div>
      <div className="absolute bottom-0 left-10 right-0 flex justify-between text-[11px] font-medium text-[var(--muted)]">
        {xLabels.map((label, idx) => (
          <span key={idx}>{label}</span>
        ))}
      </div>
    </div>
  )
}

function CircularProgress({ score, percentage }: { score: number, percentage: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = Math.max(0, circumference - (percentage / 100) * circumference);
  
  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
        <circle cx="56" cy="56" r={radius} fill="none" stroke="#2a3045" strokeWidth="6" />
        <circle 
          cx="56" 
          cy="56" 
          r={radius} 
          fill="none" 
          stroke="#4f46e5" 
          strokeWidth="6" 
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      {/* Decorative inner chart line */}
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
           <polyline points="0,70 30,30 60,60 100,20" fill="none" stroke="#e0e7ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
           <circle cx="100" cy="20" r="8" fill="white" stroke="#4f46e5" strokeWidth="4" />
        </svg>
      </div>
    </div>
  );
}

function DashboardJobCard({ job, saved }: { job: any; applied: boolean; saved: boolean }) {
  // Custom tag styling logic for exact match
  let badgeText = "";
  let badgeClass = "";
  
  if (job.isHot || job.title?.includes("TypeScript")) {
    badgeText = "Hot";
    badgeClass = "bg-orange-50 text-orange-600 border-orange-100";
  } else if (job.isNew || job.title?.includes("Backend")) {
    badgeText = "New";
    badgeClass = "bg-green-50 text-green-600 border-green-100";
  } else if (job.difficulty === "mid" || job.difficulty === "intermediate" || job.title?.includes("React")) {
    badgeText = "Mid Level";
    badgeClass = "bg-blue-50 text-blue-600 border-blue-100";
  } else {
    badgeText = "FEATURED";
    badgeClass = "bg-indigo-50 text-indigo-600 border-indigo-100 uppercase tracking-wider text-[10px]";
  }

  return (
    <div className="bg-[var(--surface)] rounded-2xl p-5 flex flex-col justify-between min-h-[160px] border border-[var(--border)] shadow-sm hover:shadow-md hover:border-blue-200 transition-all group relative">
      <Link href={`/jobs/${job.slug}`} className="absolute inset-0 z-0" aria-label={`View ${job.title}`} />
      
      <div className="flex justify-between items-start mb-3 relative z-10">
        <div className="flex items-center gap-3">
           <div className="w-12 h-12 rounded-xl bg-[var(--text)] text-[var(--bg)] flex items-center justify-center text-white font-bold text-lg overflow-hidden flex-shrink-0 shadow-sm">
             {job.logo ? (
               <img src={job.logo} alt={job.company} className="w-full h-full object-cover" />
             ) : (
               <span>{job.company?.[0]?.toUpperCase()}</span>
             )}
           </div>
           <div>
             {badgeText && (
               <span className={cn("px-2 py-0.5 rounded text-[11px] font-bold border", badgeClass)}>
                 {badgeText}
               </span>
             )}
             <div className="text-[13px] font-bold text-[var(--text)] mt-1">{job.company}</div>
           </div>
        </div>
        <div className="relative z-20">
          <BookmarkButton jobId={job.id} initialSaved={saved} />
        </div>
      </div>

      <div className="space-y-1 mb-3 relative z-10">
        <h3 className="text-[15px] font-bold text-[var(--text)] group-hover:text-blue-600 transition-colors leading-snug line-clamp-2">
          {job.title}
        </h3>
      </div>

      <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--muted-2)] relative z-10">
        <span>{job.isRemote ? "Remote" : job.location || "Remote"}</span>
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
  if (!profile) redirect("/profile");

  // Calculate Streak dynamically from GitHub SVG
  let currentStreak = 0;
  if (profile.githubUsername) {
    try {
      const res = await fetch(`https://ghchart.rshah.org/22c55e/${profile.githubUsername}`, { next: { revalidate: 3600 } });
      if (res.ok) {
        const svg = await res.text();
        const regex = /data-score="(\d+)"\s+data-date="(\d{4}-\d{2}-\d{2})"/g;
        let match;
        const days = [];
        while ((match = regex.exec(svg)) !== null) {
          days.push({ score: parseInt(match[1], 10), date: match[2] });
        }
        days.reverse();
        for (let i = 0; i < days.length; i++) {
          if (days[i].score > 0) {
            currentStreak++;
          } else if (i !== 0) {
            break;
          }
        }
      }
    } catch (e) {
      console.error("Failed to fetch streak", e);
    }
  }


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
  // Which of these jobs the candidate already bookmarked.
  // Assessment tasks waiting on this candidate (shown as a banner so they are never missed).
  const pendingTasks = await prisma.applicationTask.findMany({
    where: { reviewStatus: "pending", submittedAt: null, application: { userId: session.user.id, status: "assessment" } },
    select: { applicationId: true, title: true, dueAt: true, application: { select: { job: { select: { title: true, company: true } } } } },
    orderBy: { dueAt: "asc" },
  });
  const savedJobIds = new Set(
    (await prisma.savedJob.findMany({ where: { userId: session.user.id }, select: { jobId: true } })).map((s) => s.jobId)
  );

  const appliedJobIds = new Set(user.applications.map((a) => a.jobId));

  const statCards = [
    { label: "Stars Earned", sub: "Keep contributing!", value: profile?.stars ?? 0, icon: Star, color: "#3b82f6", bg: "bg-blue-50", text: "text-blue-600" },
    { label: "Repositories", sub: "Active this month", value: profile?.repoCount ?? 0, icon: GitBranch, color: "#22c55e", bg: "bg-green-50", text: "text-green-600" },
    { label: "Followers", sub: "Grow your network", value: profile?.followers ?? 0, icon: Users, color: "#a855f7", bg: "bg-purple-50", text: "text-purple-600" },
    { label: "Applications", sub: "Applied so far", value: user.applications.length, icon: Briefcase, color: "#f97316", bg: "bg-orange-50", text: "text-orange-600" },
  ];

  const jobsToRender = recentJobs.length > 0 ? recentJobs.map(j => ({
    id: j.id, slug: j.slug, title: j.title, company: j.company, logo: j.logoUrl, location: j.location, isRemote: j.isRemote, workType: j.workType, isFeatured: j.difficulty === "staff" || j.difficulty === "senior", difficulty: j.difficulty, skills: j.skills
  })) : [];

  let contributionData: number[] = [];
  try {
    if (profile?.contributionData) {
      contributionData = Array.isArray(profile.contributionData) 
        ? profile.contributionData as number[]
        : typeof profile.contributionData === 'string' 
          ? JSON.parse(profile.contributionData) 
          : [];
    }
  } catch (e) {
    console.error("Failed to parse contributionData", e);
  }

  let activityChartData: { date: string, count: number }[] = [];
  try {
    if (profile?.githubUsername) {
      activityChartData = await fetchGitHubActivity(profile.githubUsername);
    }
  } catch (e) {
    console.error("Failed to fetch github activity data", e);
  }

  // Generate reputation percentage roughly between 40-100
  const signalScore = Math.min(100, Math.max(0, Math.round(profile?.reputationScore ?? 0)));
  const reputationPercentage = signalScore;

  return (
    <div className="w-full font-sans space-y-6 pb-12">
      <div className="w-full mx-auto space-y-6">
        {pendingTasks.map((t) => (
          <div key={t.applicationId} className="flex flex-col gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[var(--text)]">
                Assessment waiting: {t.title}
              </p>
              <p className="text-[13px] text-[var(--text-2)]">
                {t.application.job.title} at {t.application.job.company} · due {formatDateTime(t.dueAt)} IST
              </p>
            </div>
            <Link href={`/applications?task=${t.applicationId}#task-${t.applicationId}`} className="btn btn-primary btn-sm shrink-0">
              View &amp; submit
            </Link>
          </div>
        ))}

        {/* ROW 1: Banner & Reputation */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Welcome Banner */}
          <div className="lg:col-span-2 bg-gradient-to-r from-[#eef2ff] via-[#f5f3ff] to-[#fce7f3] dark:from-indigo-500/10 dark:via-purple-500/5 dark:to-pink-500/10 rounded-2xl p-8 flex flex-col justify-center min-h-[200px] relative overflow-hidden border border-indigo-50 dark:border-[var(--border)] shadow-sm">
            <img 
              src="/HeroCharacter.png" 
              alt="Developer Illustration" 
              className="absolute right-0 bottom-0 h-[110%] object-contain pointer-events-none z-0 hidden md:block" 
            />
            <div className="relative z-10 max-w-md">
              <h1 className="text-3xl font-extrabold text-[var(--text)] tracking-tight mb-2">
                <Greeting name={user.name?.split(" ")[0] ?? "Developer"} />
              </h1>
              <p className="text-[15px] text-[var(--text-2)] font-medium mb-6">
                Keep building, keep growing. You're doing great.
              </p>
              <div className="flex items-center gap-3">
                <Link href="/jobs" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
                  Browse Jobs <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/applications" className="bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text-2)] border border-[var(--border)] px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors">
                  View Applications
                </Link>
              </div>
            </div>
          </div>

          {/* Reputation Score Card */}
          <div className="bg-[#111827] rounded-2xl p-6 flex flex-col justify-between min-h-[200px] shadow-sm relative overflow-hidden">
            {/* Subtle background glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl" />
            
            <div className="flex justify-between items-start h-full w-full relative z-10">
              <div className="flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-1.5 text-[var(--muted)] font-medium text-sm mb-2">
                    GitHub Signal
                    <HelpTip title="GitHub Signal" className="text-[var(--muted)] hover:text-white">
                      <p>Your 0–100 score from real GitHub work, refreshed every 6 hours. Hiring teams use it to rank candidates.</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        <li><b>Impact 30</b> — stars earned on your repos</li>
                        <li><b>Contributions 25</b> — merged pull requests</li>
                        <li><b>Activity 20</b> — commits and repos pushed in the last 90 days</li>
                        <li><b>Craft 15</b> — original repos and languages</li>
                        <li><b>Community 10</b> — followers</li>
                      </ul>
                      <p className="text-[var(--muted)]">Raise it by shipping regularly, contributing PRs to open source, and building projects people star. Add a token on GitHub Sync to count private repos.</p>
                    </HelpTip>
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-5xl font-black text-white tabular-nums">{signalScore}</span>
                    <span className="text-[13px] font-semibold text-[var(--muted)]">/ 100</span>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-[13px] font-medium text-[var(--muted)]">{signalLabel(signalScore)}</p>
                </div>
              </div>
              
              <div className="h-full flex items-center justify-center">
                <CircularProgress score={profile?.reputationScore ?? 0} percentage={reputationPercentage} />
              </div>
            </div>
          </div>
        </MotionDiv>

        {/* ROW 2: Stat Cards */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat) => (
            <MotionCard key={stat.label} className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 flex items-center justify-between shadow-sm">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.text} flex items-center justify-center`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-black text-[var(--text)] leading-none">{formatNumber(stat.value)}</div>
                    <span className="text-xs font-bold text-[var(--muted-2)]">{stat.label}</span>
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-[var(--muted)] mt-1">{stat.sub}</p>
              </div>

            </MotionCard>
          ))}
        </MotionDiv>

        {/* ROW 3: Main 3 Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN: Profile & Streak */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-4 space-y-6">
            
            {/* Profile Card */}
            <MotionCard className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <div className="flex items-start gap-4 mb-5">
                <div className="relative flex-shrink-0">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center text-white font-black text-3xl shadow-sm overflow-hidden bg-[#ff8a00]">
                    {user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.image} alt={user.name ?? ""} className="w-full h-full object-cover" />
                    ) : (
                      user.name?.[0]?.toUpperCase() ?? "U"
                    )}
                  </div>
                  <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-green-500 border-2 border-white" />
                </div>
                <div className="flex-1 min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[var(--text)] truncate">{user.name || "Developer"}</h2>
                  <p className="text-[13px] font-semibold text-[var(--muted-2)] truncate mt-0.5">{profile?.primaryRole ?? "Software Engineer"}</p>
                  <div className="inline-flex mt-1.5 px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[10px] font-bold border border-blue-100 uppercase tracking-wide">
                    {experienceLevelLabel(profile?.experienceLevel ?? "junior")}
                  </div>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted-2)]">
                  <MapPin className="w-4 h-4" />
                  {profile?.location ?? "Remote"}
                </div>
                {profile?.githubUsername && (
                  <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted-2)] hover:text-[var(--text)] transition-colors">
                    <Code2 className="w-4 h-4" />
                    @{profile.githubUsername}
                  </a>
                )}
                {profile?.githubUsername ? (
                  <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)]">
                    <ExternalLink className="w-4 h-4" /> View GitHub Profile
                  </a>
                ) : (
                  <Link href="/profile" className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)]">
                    <ExternalLink className="w-4 h-4" /> View Full Profile
                  </Link>
                )}
              </div>

              <div className="pt-5 border-t border-[var(--border)]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold text-[var(--text)]">Top Skills</h3>
                  <Link href="/profile" className="flex items-center gap-1 text-[12px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)]">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.length > 0 ? skills.slice(0, 5).map(skill => (
                    <span key={skill} className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-[12px] font-bold border border-indigo-100">
                      {skill}
                    </span>
                  )) : (
                    <span className="text-[12px] text-[var(--muted-2)]">No skills added.</span>
                  )}
                </div>
              </div>
            </MotionCard>

            {/* Streak Card */}
            <MotionCard className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-full bg-green-50 border border-green-100 flex items-center justify-center shrink-0">
                  <span className="text-green-500 text-lg">🔥</span>
                </div>
                <div>
                  <div className="text-xl font-black text-[var(--text)] leading-none">{currentStreak}</div>
                  <div className="text-[11px] font-bold text-[var(--muted-2)] mt-1 uppercase tracking-wide">Day Streak</div>
                </div>
                <div className="ml-auto text-[11px] font-bold text-[var(--muted-2)]">
                  {currentStreak > 0 ? "Keep it up! 🔥" : "Start your streak today!"}
                </div>
              </div>

              {/* GitHub Heatmap */}
              <div className="flex flex-col gap-1.5 w-full overflow-hidden mt-2">
                {profile?.githubUsername ? (
                  <div className="w-full bg-[var(--surface-2)] rounded-xl p-3 border border-[var(--border)] overflow-x-auto no-scrollbar">
                     <img 
                       src={`https://ghchart.rshah.org/22c55e/${profile.githubUsername}`} 
                       alt="GitHub Heatmap" 
                       className="min-w-[400px] h-24 object-cover dark:opacity-80" 
                     />
                  </div>
                ) : (
                  <div className="p-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-center text-[12px] font-bold text-[var(--muted-2)]">
                    Connect GitHub to see your contribution heatmap!
                  </div>
                )}
              </div>
            </MotionCard>
          </MotionDiv>

          {/* MIDDLE COLUMN: Recent Applications & Pinned Repos */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="lg:col-span-4 space-y-6">
            
            {/* Recent Applications */}
            <MotionCard className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[15px] font-bold text-[var(--text)]">Recent Applications</h2>
                <Link href="/applications" className="text-[13px] font-semibold text-blue-600 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              
              <div className="space-y-3">
                {user.applications.length > 0 ? user.applications.slice(0, 3).map(app => (
                  <div key={app.id} className="flex items-center gap-4 p-4 rounded-xl border border-[var(--border)] hover:border-[var(--border)] hover:bg-[var(--surface-2)]/50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-[#111827] flex items-center justify-center flex-shrink-0 text-white font-black text-sm">
                      {app.job.company?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[13px] font-bold text-[var(--text)] truncate">
                        {app.job.title} <br/><span className="font-semibold text-[var(--muted-2)]">({app.job.company})</span>
                      </h3>
                      <p className="text-[11px] font-medium text-[var(--muted-2)] truncate mt-1">{formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={cn("px-2.5 py-1 rounded-md text-[10px] font-bold uppercase border flex items-center gap-1", statusColor(app.status))}>
                        {app.status === "interview" && <Users className="w-3 h-3" />}
                        {app.status}
                      </span>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-6 border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]/50">
                    <p className="text-[13px] font-medium text-[var(--muted-2)]">No recent applications</p>
                  </div>
                )}
              </div>
            </MotionCard>

            {/* Pinned Repositories */}
            <MotionCard className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[15px] font-bold text-[var(--text)]">Pinned Repositories</h2>
                <a href={`https://github.com/${profile?.githubUsername || ""}`} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-blue-600 hover:underline flex items-center gap-1">
                  View on GitHub <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              
              <div className="space-y-4">
                {pinnedRepos.length > 0 ? pinnedRepos.slice(0, 2).map(repo => (
                  <div key={repo.name} className="p-4 rounded-xl border border-[var(--border)] hover:border-[var(--border)] transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-[var(--muted)]" />
                        <span className="text-[14px] font-bold text-[var(--text)]">{repo.name}</span>
                        <span className="px-2 py-0.5 rounded-md bg-green-50 text-green-600 text-[10px] font-bold border border-green-100">Public</span>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[var(--muted)]" />
                    </div>
                    <p className="text-[12px] font-medium text-[var(--muted-2)] mb-4 line-clamp-2">
                      {repo.description || "No description provided."}
                    </p>
                    <div className="flex items-center gap-4 text-[12px] font-semibold text-[var(--muted-2)]">
                      {repo.primaryLanguage && (
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: repo.primaryLanguage.color }} />
                          {repo.primaryLanguage.name}
                        </span>
                      )}
                      <span className="flex items-center gap-1"><Star className="w-4 h-4" /> {repo.stargazerCount || 0}</span>
                      <span className="flex items-center gap-1"><GitFork className="w-4 h-4" /> {repo.forkCount || 0}</span>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-6 border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]/50">
                    <p className="text-[13px] font-medium text-[var(--muted-2)]">No pinned repositories</p>
                  </div>
                )}
              </div>
            </MotionCard>
          </MotionDiv>

          {/* RIGHT COLUMN: Activity Overview */}
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-4">
            <MotionCard className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 h-full flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[15px] font-bold text-[var(--text)]">Activity Overview</h2>
                  <button className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-2)] px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-2)] transition-colors">
                    This Month <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                <ActivityChart data={activityChartData} />
              </div>

              <div className="grid grid-cols-3 gap-3 mt-8">
                <div className="p-3 rounded-xl border border-[var(--border)] flex flex-col justify-center items-center text-center shadow-sm">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 mb-2 shrink-0">
                    <Zap className="w-4 h-4 fill-current" />
                  </div>
                  <div className="text-lg font-black text-[var(--text)]">{profile?.repoCount ? profile.repoCount * 3 : 0}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)] mt-1 uppercase tracking-wide">Contributions</div>
                </div>
                <div className="p-3 rounded-xl border border-[var(--border)] flex flex-col justify-center items-center text-center shadow-sm">
                  <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center text-green-600 mb-2 shrink-0">
                    <GitBranch className="w-4 h-4" />
                  </div>
                  <div className="text-lg font-black text-[var(--text)]">{profile?.repoCount ?? 0}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)] mt-1 uppercase tracking-wide">Commits</div>
                </div>
                <div className="p-3 rounded-xl border border-[var(--border)] flex flex-col justify-center items-center text-center shadow-sm">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 mb-2 shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="text-lg font-black text-[var(--text)]">{profile?.mergedPRs ?? 0}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)] mt-1 uppercase tracking-wide">PRs Merged</div>
                </div>
              </div>
            </MotionCard>
          </MotionDiv>

        </div>

        {/* ROW 4: Recommended Jobs */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <div className="flex items-end justify-between mb-6 mt-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Star className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text)]">Recommended for you</h2>
                <p className="text-[13px] font-medium text-[var(--muted-2)] mt-0.5">Jobs that match your skills and profile</p>
              </div>
            </div>
            <Link href="/jobs" className="text-[13px] font-bold text-blue-600 hover:underline flex items-center gap-1.5">
              Browse all jobs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {jobsToRender.length > 0 ? jobsToRender.map((job) => (
               <DashboardJobCard key={job.id} job={job} applied={appliedJobIds.has(job.id)} saved={savedJobIds.has(job.id)} />
            )) : (
               <div className="col-span-full text-center py-10 bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm">
                  <p className="text-[var(--muted-2)] font-medium">No recommended jobs found. Check back later!</p>
               </div>
            )}
            
            {/* Scroll right button indicator */}
            {jobsToRender.length >= 4 && (
              <button className="absolute -right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[var(--surface)] border border-[var(--border)] rounded-full shadow-md flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:border-[var(--border)] hidden xl:flex z-20">
                 <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </MotionDiv>
        
      </div>
    </div>
  );
}
