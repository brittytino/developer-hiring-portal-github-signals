import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Briefcase,
  TrendingUp,
  CheckCircle,
} from "lucide-react";
import { cn, statusColor } from "@/lib/utils";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { ownedOrManagedJobsWhere } from "@/lib/job-access";
import { HelpTip } from "@/components/ui/help-tip";

export const metadata: Metadata = {
  title: "HR Dashboard",
  description: "Manage your hiring pipeline and track candidates.",
  robots: { index: false, follow: false },
};

export default async function HRDashboardPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const now = new Date();
  // Jobs this user posted or was added to as a manager
  const myJobs = ownedOrManagedJobsWhere(session.user.id);

  await expireJobsIfNeeded();

  const [stats, recentApplications] = await Promise.all([
    prisma.$transaction([
      // Distinct candidates who applied to this recruiter's postings (admins: all candidates)
      prisma.user.count({
        where:
          session.user.role === "admin"
            ? { role: "candidate" }
            : { role: "candidate", applications: { some: { job: myJobs } } },
      }),
      prisma.job.count({
        where: {
          AND: [myJobs],
          isActive: true,
          status: "live",
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      }),
      prisma.application.count({ where: { job: myJobs } }),
      prisma.application.count({ where: { status: "offer", job: myJobs } }),
    ]),
    prisma.application.findMany({
      where: { job: myJobs },
      include: {
        user: { select: { name: true, image: true, slug: true } },
        job: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const [totalCandidates, activeJobs, totalApps, offers] = stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-sub">Your hiring pipeline at a glance.</p>
        </div>
        <a href="/hr/jobs/new" className="btn btn-primary">
          Post a Job
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={session.user.role === "admin" ? "Total Candidates" : "Your Applicants"}
          value={totalCandidates}
          icon={Users}
          color="blue"
        />
        <StatCard label="Active Jobs" value={activeJobs} icon={Briefcase} color="purple" />
        <StatCard label="Applications" value={totalApps} icon={TrendingUp} color="orange" />
        <StatCard label="Offers Made" value={offers} icon={CheckCircle} color="green" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pipeline + quick links */}
        <div className="lg:col-span-2 space-y-4">
          {/* Pipeline */}
          <div className="panel p-5">
            <h3 className="section-title mb-4 flex items-center gap-1.5">
              Application Pipeline
              <HelpTip title="Application pipeline" size={13}>
                <p>Applicants across the jobs you posted and jobs shared with you, by stage.</p>
                <p>Flow: Applied → Reviewing → <b>Assessment</b> (task) → Interview → Offer. Only candidates who pass the task reach the interview.</p>
                <p>Manage stages from a job&apos;s <b>Applicants</b> page. Each change emails the candidate automatically.</p>
              </HelpTip>
            </h3>
            {[
              { label: "Applied", status: "applied", dot: "#3b82f6" },
              { label: "Reviewing", status: "reviewing", dot: "#eab308" },
              { label: "Assessment", status: "assessment", dot: "#0ea5e9" },
              { label: "Interview", status: "interview", dot: "#a855f7" },
              { label: "Offer", status: "offer", dot: "#22c55e" },
              { label: "Rejected", status: "rejected", dot: "#ef4444" },
            ].map(({ label, status, dot }) => (
              <PipelineRow
                key={status}
                label={label}
                status={status}
                dot={dot}
                hrId={session.user.id}
              />
            ))}
          </div>

          {/* Quick actions */}
          <div className="panel p-5">
            <h3 className="section-title mb-3">Quick Actions</h3>
            <div className="flex flex-wrap gap-2">
              <Link href="/hr/candidates" className="btn btn-ghost">
                <Users className="h-3.5 w-3.5" />
                Browse Candidates
              </Link>
              <Link href="/hr/jobs/new" className="btn btn-ghost">
                <Briefcase className="h-3.5 w-3.5" />
                Post a Job
              </Link>
              <Link href="/hr/jobs" className="btn btn-ghost">
                <TrendingUp className="h-3.5 w-3.5" />
                My Postings
              </Link>
            </div>
          </div>
        </div>

        {/* Recent activity */}
        <div className="panel p-5">
          <h3 className="section-title mb-4">Recent Activity</h3>
          <div className="space-y-3">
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
                  <div
                    className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0"
                    style={{ background: "var(--blue)" }}
                  >
                    {app.user.name?.[0]}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p
                    className="text-xs font-medium truncate"
                    style={{ color: "var(--text)" }}
                  >
                    {app.user.name}
                  </p>
                  <p className="text-xs truncate" style={{ color: "var(--muted)" }}>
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
            {recentApplications.length === 0 && (
              <p className="text-sm" style={{ color: "var(--muted)" }}>No applications yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
async function PipelineRow({
  label,
  status,
  dot,
  hrId,
}: {
  label: string;
  status: string;
  dot: string;
  hrId: string;
}) {
  const count = await prisma.application.count({
    where: {
      status: status as never,
      job: ownedOrManagedJobsWhere(hrId),
    },
  });

  return (
    <div className="flex items-center gap-3 mb-3 last:mb-0">
      <div
        className="h-2 w-2 rounded-full flex-shrink-0"
        style={{ background: dot }}
      />
      <span className="flex-1 text-[13px]" style={{ color: "var(--text-2)" }}>
        {label}
      </span>
      <Badge variant="secondary">{count}</Badge>
    </div>
  );
}
