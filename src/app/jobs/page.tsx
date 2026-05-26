import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { JobCard } from "@/components/job/job-card";
import { Filter, Zap, Briefcase, Sparkles, Search, ShieldCheck, Globe2, CheckCircle2, Github } from "lucide-react";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";

export const metadata: Metadata = {
  title: "Browse Developer Jobs",
  description:
    "Explore developer jobs filtered by skill, seniority, and remote preference. Code-first hiring — GitHub signals visible upfront.",
  openGraph: {
    title: "Browse Developer Jobs | Crew",
    description: "Explore developer jobs filtered by skill, seniority, and remote preference.",
    url: "https://crew.tinobritty.me/jobs",
  },
  twitter: {
    title: "Browse Developer Jobs | Crew",
    description: "Explore developer jobs filtered by skill, seniority, and remote preference.",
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

  let jobs: any[] = [];
  let appliedIds = new Map<string, string>();
  let savedJobIds = new Set<string>();

  try {
    [jobs, appliedIds, savedJobIds] = await Promise.all([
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
      session?.user
        ? prisma.savedJob
            .findMany({
              where: { userId: session.user.id },
              select: { jobId: true },
            })
            .then((saves) => new Set(saves.map((s) => s.jobId)))
        : Promise.resolve(new Set<string>()),
    ]);
  } catch (error) {
    console.error("Failed to fetch jobs data:", error);
  }

  const allSkills = [
    "Typescript", "Dart", "Flutter", "Rust", "Kotlin", "Go", "Python", "React", "Node.js", "PostgreSQL"
  ];

  return (
    <div className="flex flex-col lg:flex-row h-full w-full">
      {/* Left Static Pane */}
      <div className="hidden lg:flex flex-col w-[45%] p-10 xl:p-16 border-r border-[var(--border)] relative bg-[var(--bg)] overflow-hidden shrink-0">
        
        {/* Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-[var(--blue-glow)] rounded-full blur-[120px] opacity-40 pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-[var(--accent)] rounded-full blur-[140px] opacity-20 pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-600 text-[10px] font-bold tracking-[0.1em] uppercase mb-6 dark:bg-blue-500/10 dark:border-blue-500/30 dark:text-blue-400">
            <Sparkles className="h-3.5 w-3.5" />
            Code-first roles
          </div>
          <h1 className="text-[48px] xl:text-[64px] font-bold tracking-tight leading-[1.05] text-[var(--text)] mb-6">
            Find work that<br/>values <span className="text-blue-600">real signal.</span>
          </h1>
          <p className="text-lg text-[var(--muted-2)] leading-relaxed max-w-md mb-8">
            Discover open roles from verified hiring teams.<br/>
            Built for developers. Powered by trust.
          </p>

          {!session?.user && (
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-3 px-6 py-3 text-[15px] font-bold text-white rounded-full bg-blue-600 hover:bg-blue-700 transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)] w-auto"
            >
              <Github className="h-5 w-5" />
              Sign in with GitHub
              <span className="ml-2">→</span>
            </Link>
          )}
        </div>

        {/* Abstract Floating Illustration (mimicking left side of Image 1) */}
        <div className="relative flex-1 mt-12 w-full flex items-center justify-center">
          <div className="relative w-full max-w-[400px] h-[350px]">
            {/* Fake Laptop */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-40 bg-[var(--surface-2)] rounded-lg shadow-2xl transform rotate-[-8deg] border border-[var(--border)] overflow-hidden flex flex-col">
               <div className="flex-1 bg-[#0d1117] flex items-center justify-center font-mono text-4xl text-white font-bold tracking-widest">
                 &lt;/&gt;
               </div>
               <div className="h-4 bg-[var(--surface-3)] border-t border-[var(--border)]" />
            </div>
            
            {/* Floating Top Languages */}
            <div className="absolute top-10 left-0 glass p-4 rounded-xl shadow-lg border border-[var(--border)] transform rotate-[4deg]">
              <p className="text-[10px] font-medium text-[var(--text-2)] mb-3">Top Languages</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-[#3178C6] flex items-center justify-center text-[10px] font-bold text-white">TS</span>
                  <span className="text-[11px] font-medium">TypeScript</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-[#E34F26] flex items-center justify-center text-[10px] font-bold text-white">R</span>
                  <span className="text-[11px] font-medium">Rust</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-[#00ADD8] flex items-center justify-center text-[10px] font-bold text-white">Go</span>
                  <span className="text-[11px] font-medium">Go</span>
                </div>
              </div>
            </div>

            {/* Floating Active Devs */}
            <div className="absolute top-20 right-0 glass px-5 py-3 rounded-xl shadow-lg border border-[var(--border)] transform rotate-[-3deg]">
              <p className="text-[9px] text-[var(--muted)] mb-1 uppercase tracking-wider">Active Developers</p>
              <p className="text-xl font-bold text-[var(--text)]">12.5K+</p>
              <p className="text-[9px] text-[var(--muted-2)] mt-1">Building Open Source</p>
            </div>

            {/* Top Repository */}
            <div className="absolute bottom-10 right-4 glass p-4 rounded-xl shadow-lg border border-[var(--border)] transform rotate-[2deg] w-48">
              <p className="text-[9px] text-[var(--muted)] mb-2 uppercase tracking-wider">Top Repository</p>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-[var(--text)]">awesome-project</p>
                <div className="flex items-center gap-1 text-[10px] text-[#EAB308]">
                  <Sparkles className="w-3 h-3" /> 2.8k
                </div>
              </div>
              {/* Fake Graph */}
              <div className="mt-3 flex items-end h-4 gap-0.5">
                {[1,2,1.5,3,2.5,4,3.5,5].map((h,i) => (
                  <div key={i} className="flex-1 bg-[var(--blue)] opacity-50 rounded-t-sm" style={{ height: `${h * 20}%` }} />
                ))}
              </div>
            </div>

            {/* Decorative icons */}
            <div className="absolute bottom-20 left-10 w-10 h-10 bg-[var(--surface-3)] rounded-lg shadow-lg border border-[var(--border)] flex items-center justify-center transform rotate-[-15deg]">
              <span className="font-mono font-bold text-[var(--text)]">_&gt;</span>
            </div>
            
            <div className="absolute top-5 left-1/2 w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center shadow-lg transform -translate-x-1/2">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>

          </div>
        </div>
      </div>

      {/* Right Scrollable Pane */}
      <div className="flex-1 w-full h-full overflow-y-auto bg-[var(--surface)] p-4 md:p-8 xl:p-12 relative">
        <div className="max-w-3xl mx-auto space-y-8">
          
          <form method="GET" className="space-y-6 relative z-20">
            {/* Search & Actions Row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
                <input
                  name="q"
                  defaultValue={params.q}
                  type="text"
                  placeholder="Search jobs, companies, technologies..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[14px] focus:outline-none focus:ring-2 focus:ring-[var(--blue-glow)] shadow-sm"
                />
              </div>
              <button type="button" className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-2)] transition-colors shrink-0">
                <Filter className="w-4 h-4 text-[var(--text-2)]" />
              </button>
              {!session?.user && (
                <Link href="/login" className="hidden sm:flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-[13px] transition-colors shrink-0 shadow-sm">
                  <Github className="w-4 h-4" />
                  Sign in with GitHub
                </Link>
              )}
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-3">
              <select name="diff" defaultValue={params.diff ?? "all"} className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer">
                <option value="all">All Levels</option>
                {difficulties.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
              </select>
              <select name="type" defaultValue={params.type ?? "all"} className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer">
                <option value="all">All Types</option>
                {workTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <select className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer opacity-70">
                <option>All Categories</option>
              </select>
              <label className="flex items-center gap-2 text-[13px] cursor-pointer ml-auto text-[var(--text-2)] font-medium">
                <input type="checkbox" name="remote" value="true" defaultChecked={params.remote === "true"} className="w-4 h-4 rounded border-[var(--border)] bg-[var(--bg)] text-[var(--blue)] focus:ring-0 cursor-pointer" />
                Remote only
              </label>
            </div>

            {/* Tags Row */}
            <div className="flex flex-wrap items-center gap-2">
              {allSkills.slice(0, 7).map(skill => (
                <a key={skill} href={`/jobs?skill=${encodeURIComponent(skill)}`} className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] text-[12px] font-medium text-[var(--text-2)] hover:border-[var(--blue)] hover:text-[var(--text)] transition-colors">
                  {skill}
                </a>
              ))}
              <button type="button" className="w-7 h-7 flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-2)] transition-colors text-[var(--muted)]">
                <span className="text-xs">&gt;</span>
              </button>
            </div>
          </form>

          {/* Jobs List */}
          <div className="space-y-4">
            {jobs.length === 0 ? (
              <div className="text-center py-20 border border-[var(--border)] rounded-2xl bg-[var(--bg)]">
                <Briefcase className="h-10 w-10 mx-auto mb-3 text-[var(--muted)]" />
                <h3 className="text-lg font-bold text-[var(--text)]">No jobs found</h3>
                <p className="mt-1 text-[13px] text-[var(--muted)]">Try adjusting your filters to see more results.</p>
              </div>
            ) : (
              jobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  applied={appliedIds.has(job.id)}
                  applicationStatus={appliedIds.get(job.id)}
                  isSaved={savedJobIds.has(job.id)}
                />
              ))
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

// Ensure Users icon is defined for the avatar float
function Users(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}
