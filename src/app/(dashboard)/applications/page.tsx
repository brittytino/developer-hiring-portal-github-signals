import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { cn, formatDate } from "@/lib/utils";
import {
  Briefcase,
  Clock,
  CheckCircle,
  Activity,
  Users,
  XCircle,
  MapPin,
  Building,
  Search,
  Filter,
  ClipboardList,
} from "lucide-react";
import type { Metadata } from "next";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { HelpTip } from "@/components/ui/help-tip";
import { CandidateTaskCard } from "@/components/profile/candidate-task-card";
import { isPastDue } from "@/lib/pipeline";
import { toAssessmentView } from "@/lib/assessments";

export const metadata: Metadata = { title: "Applications | Crew" };

const statusIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  applied: Clock,
  reviewing: Activity,
  assessment: ClipboardList,
  interview: Users,
  offer: CheckCircle,
  rejected: XCircle,
};

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; task?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const resolvedParams = await searchParams;
  const q = resolvedParams.q?.toLowerCase() || "";
  const filterStatus = resolvedParams.status || "all";
  const focusTaskId = resolvedParams.task || null;

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    include: {
      job: {
        include: { _count: { select: { applications: true } } },
      },
      task: {
        select: {
          title: true, instructions: true, resourceUrl: true, dueAt: true, submissionUrl: true,
          submissionNote: true, submittedAt: true, reviewStatus: true, demoUrl: true, timeSpentMinutes: true,
          // Candidate view: never select the hiring-team-only "insight" field.
          assessment: {
            select: {
              id: true, title: true, role: true, experience: true, timeEstimate: true, compensation: true,
              problem: true, sections: true, rubric: true, passThreshold: true, submissionWindowDays: true,
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const grouped = {
    applied: applications.filter((a) => a.status === "applied"),
    reviewing: applications.filter((a) => a.status === "reviewing"),
    assessment: applications.filter((a) => a.status === "assessment"),
    interview: applications.filter((a) => a.status === "interview"),
    offer: applications.filter((a) => a.status === "offer"),
    rejected: applications.filter((a) => a.status === "rejected"),
  };

  const statusColorMap: Record<string, string> = {
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    yellow: "text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
    sky: "text-sky-500 bg-sky-500/10 border-sky-500/20",
    purple: "text-purple-500 bg-purple-500/10 border-purple-500/20",
    green: "text-green-500 bg-green-500/10 border-green-500/20",
    red: "text-red-500 bg-red-500/10 border-red-500/20",
  };

  const stageColor: Record<string, string> = {
    applied: statusColorMap.blue,
    reviewing: statusColorMap.yellow,
    assessment: statusColorMap.sky,
    interview: statusColorMap.purple,
    offer: statusColorMap.green,
    rejected: statusColorMap.red,
  };

  const filteredApps = applications.filter(app => {
    const matchesQ = app.job.title.toLowerCase().includes(q) || app.job.company.toLowerCase().includes(q);
    const matchesStatus = filterStatus === "all" || app.status === filterStatus;
    return matchesQ && matchesStatus;
  });

  return (
    <div className="w-full font-sans space-y-8 pb-12">
      {/* Header */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] mb-2 flex items-center gap-2">
            Applications
            <HelpTip title="Application stages" size={16}>
              <ul className="space-y-1">
                <li><b>Applied</b> — the hiring team has your profile and GitHub work.</li>
                <li><b>Reviewing</b> — they&apos;re actively looking at your application.</li>
                <li><b>Assessment</b> — complete the assigned task before the deadline; passing it moves you to the interview.</li>
                <li><b>Interview</b> — you passed the assessment; expect scheduling details.</li>
                <li><b>Offer</b> — congratulations, an offer is coming your way.</li>
                <li><b>Rejected</b> — not moving forward this time.</li>
              </ul>
              <p className="text-[var(--muted)]">You get an email and an in-app notification at every change.</p>
            </HelpTip>
          </h1>
          <p className="text-[15px] text-[var(--muted-2)] font-medium">
            Track and manage your job applications across all stages.
          </p>
        </div>
        <Link href="/jobs" className="btn btn-primary rounded-xl px-5 h-11 text-[13px] font-bold shadow-lg shadow-blue-500/20">
          Find More Jobs
        </Link>
      </MotionDiv>

      {focusTaskId && !applications.some((a) => a.id === focusTaskId) && (
        <WrongAccountTaskNotice applicationId={focusTaskId} />
      )}

      {/* Analytics Cards */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {(
          [
            { key: "applied", label: "Applied", color: "blue", icon: Clock },
            { key: "reviewing", label: "Reviewing", color: "yellow", icon: Activity },
            { key: "assessment", label: "Assessment", color: "sky", icon: ClipboardList },
            { key: "interview", label: "Interview", color: "purple", icon: Users },
            { key: "offer", label: "Offer", color: "green", icon: CheckCircle },
            { key: "rejected", label: "Rejected", color: "red", icon: XCircle },
          ] as const
        ).map(({ key, label, color, icon: Icon }) => {
          const count = grouped[key].length;
          return (
            <div key={key} className="panel p-5 flex flex-col items-center justify-center text-center">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", statusColorMap[color])}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-black text-[var(--text)] mb-1">
                {count}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">{label}</p>
            </div>
          );
        })}
      </MotionDiv>
      
      {/* Main List Area */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="panel p-0 overflow-hidden">
        
        {/* Toolbar */}
        <div className="p-4 border-b border-[var(--border)] bg-[var(--surface-2)] flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Static search UI for visual match. For fully dynamic, we'd wrap this in a Client Component */}
          <form method="get" className="relative w-full sm:w-80" role="search">
            {filterStatus !== "all" && <input type="hidden" name="status" value={filterStatus} />}
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
            <input 
              type="search"
              name="q"
              defaultValue={resolvedParams.q ?? ""}
              aria-label="Search applications" 
              placeholder="Search by role or company..." 
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[13px] text-[var(--text)] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </form>
          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <Link href="?status=all" className={cn("px-4 py-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors", filterStatus === "all" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)]")}>All</Link>
            <Link href="?status=reviewing" className={cn("px-4 py-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors", filterStatus === "reviewing" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)]")}>Reviewing</Link>
            <Link href="?status=assessment" className={cn("px-4 py-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors", filterStatus === "assessment" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)]")}>Assessment</Link>
            <Link href="?status=interview" className={cn("px-4 py-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors", filterStatus === "interview" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)]")}>Interview</Link>
            <Link href="?status=offer" className={cn("px-4 py-2 rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors", filterStatus === "offer" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)]")}>Offers</Link>
          </div>
        </div>

        {/* List */}
        {filteredApps.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center mx-auto mb-4">
              <Briefcase className="h-8 w-8 text-[var(--muted)]" />
            </div>
            <h3 className="text-lg font-bold text-[var(--text)]">No applications found</h3>
            <p className="mt-2 text-[13px] text-[var(--muted-2)] font-medium">You haven't applied to any roles matching this criteria.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {filteredApps.map((app) => {
              const Icon = statusIcon[app.status] ?? Clock;
              return (
                <div key={app.id} className={cn("p-5 flex flex-col lg:flex-row justify-between gap-5 hover:bg-[var(--surface-2)] transition-colors", app.task ? "lg:items-start" : "lg:items-center")}>
                  
                  {/* Job Details */}
                  <div className="flex gap-4 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--surface-2)] to-[var(--surface-3)] border border-[var(--border)] flex items-center justify-center flex-shrink-0">
                      <Building className="w-5 h-5 text-[var(--muted)]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/jobs/${app.job.slug}`} className="text-[16px] font-bold text-[var(--text)] hover:text-blue-500 transition-colors truncate block">
                        {app.job.title}
                      </Link>
                      <div className="text-[13px] font-semibold text-[var(--muted-2)] mt-0.5 truncate block">
                        {app.job.company}
                      </div>
                      
                      {/* Timeline Metadata */}
                      <div className="flex flex-wrap items-center gap-4 mt-3 text-[12px] font-medium text-[var(--muted)]">
                        {app.job.location && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" /> {app.job.location}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" /> Applied {formatDate(app.createdAt)}
                        </span>
                        <span className="flex items-center gap-1.5 hidden sm:flex">
                          <Activity className="h-3.5 w-3.5" /> Last updated {formatDate(app.updatedAt)}
                        </span>
                      </div>
                      {app.task && (
                        <CandidateTaskCard
                          applicationId={app.id}
                          focus={app.id === focusTaskId}
                          overdue={isPastDue(app.task.dueAt)}
                          task={{
                            ...app.task,
                            dueAt: app.task.dueAt.toISOString(),
                            submittedAt: app.task.submittedAt?.toISOString() ?? null,
                            assessment: app.task.assessment ? toAssessmentView(app.task.assessment) : null,
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Right Actions & Status */}
                  <div className="flex items-center justify-between lg:justify-end gap-6 pl-16 lg:pl-0">
                    <div className={cn("inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border", stageColor[app.status] ?? "bg-[var(--surface-2)] text-[var(--text-2)] border-[var(--border)]")}>
                      <Icon className="h-3.5 w-3.5" />
                      {app.status}
                    </div>
                    
                    <Link href={`/jobs/${app.job.slug}`} className="btn btn-ghost h-9 px-4 text-[12px] font-bold rounded-lg border border-[var(--border)] hover:border-[var(--text-2)]">
                      View Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </MotionDiv>
    </div>
  );
}

/**
 * Shown when a task link (from email) belongs to another Crew account — typically because the
 * candidate signed in with a different GitHub account than the one they applied with.
 */
async function WrongAccountTaskNotice({ applicationId }: { applicationId: string }) {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      job: { select: { title: true, company: true } },
      user: { select: { profile: { select: { githubUsername: true } } } },
      task: { select: { id: true } },
    },
  });
  if (!app?.task) return null;
  const login = app.user.profile?.githubUsername;
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
      <p className="text-[15px] font-semibold text-[var(--text)]">This task belongs to a different Crew account</p>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-2)]">
        The <b>{app.job.title}</b> assessment from {app.job.company} was sent to the account you applied with
        {login ? <> — GitHub <b>@{login}</b></> : null}. You&apos;re signed in with a different GitHub account, so it
        doesn&apos;t appear here. Sign out, then sign in with {login ? <>GitHub <b>@{login}</b></> : "that GitHub account"} to view and submit it.
      </p>
      <form
        className="mt-3"
        action={async () => {
          "use server";
          await signOut({ redirectTo: `/login?next=${encodeURIComponent(`/applications?task=${applicationId}`)}` });
        }}
      >
        <button type="submit" className="btn btn-primary btn-sm">Sign out and switch account</button>
      </form>
    </div>
  );
}
