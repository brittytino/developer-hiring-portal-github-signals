import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Plus, Users } from "lucide-react";
import { cn, jobStatusColor, jobStatusLabel } from "@/lib/utils";
import type { Metadata } from "next";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { accessibleJobsWhere } from "@/lib/job-access";

export const metadata: Metadata = {
  title: "Manage Jobs",
  description: "View and manage all your posted job listings.",
  robots: { index: false, follow: false },
};

export default async function HRJobsPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  await expireJobsIfNeeded();

  const jobs = await prisma.job.findMany({
    // Jobs this user posted plus jobs shared with them as a manager (admins: all jobs)
    where: accessibleJobsWhere(session.user),
    include: {
      _count: { select: { applications: true } },
      postedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const sharedCount =
    session.user.role === "admin" ? 0 : jobs.filter((j) => j.postedById !== session.user.id).length;
  const ownCount = jobs.length - sharedCount;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">My Jobs</h1>
          <p className="page-sub">
            {ownCount} job{ownCount !== 1 ? "s" : ""} posted
            {sharedCount > 0 ? ` · ${sharedCount} shared with you` : ""}
          </p>
        </div>
        <Link
          href="/hr/jobs/new"
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Post Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-24 panel">
          <Briefcase className="h-14 w-14 mx-auto mb-4" style={{ color: 'var(--muted)' }} />
          <h3 className="text-xl font-bold" style={{ color: 'var(--muted-2)' }}>No jobs posted yet</h3>
          <p className="mt-1" style={{ color: 'var(--muted)' }}>Post your first job to start receiving applications.</p>
          <Link
            href="/hr/jobs/new"
            className="mt-4 btn btn-primary"
          >
            <Plus className="h-4 w-4" />
            Post a Job
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            (() => {
              const status = job.status as string;
              const isShared = session.user.role !== "admin" && job.postedById !== session.user.id;
              return (
            <div
              key={job.id}
              className="panel px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#2563EB]/30 transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="font-bold transition-colors text-base hover:text-[#2563eb]" style={{ color: 'var(--text)' }}
                  >
                    {job.title}
                  </Link>
                  <div
                    className={cn(
                      "h-2 w-2 rounded-full",
                      status === "live"
                        ? "bg-green-400"
                        : status === "review"
                        ? "bg-amber-400"
                        : status === "draft"
                        ? "bg-[var(--muted-2)]"
                        : status === "expired"
                        ? "bg-[var(--muted)]"
                        : "bg-red-500"
                    )}
                  />
                  {isShared && (
                    <Badge variant="default" className="text-[10px]">Shared with you</Badge>
                  )}
                </div>
                <p className="text-sm" style={{ color: 'var(--muted-2)' }}>
                  {job.company} · {job.difficulty} · {new Date(job.createdAt).toLocaleDateString()}
                  {job.expiresAt ? ` · expires ${new Date(job.expiresAt).toLocaleDateString()}` : ""}
                  {(session.user.role === "admin" || isShared) && job.postedBy?.name ? ` · posted by ${job.postedBy.name}` : ""}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {job.skills.slice(0, 4).map((s) => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--muted)' }}>
                  <Users className="h-4 w-4" />
                  <span className="font-semibold" style={{ color: 'var(--text)' }}>{job._count.applications}</span>
                  <span>applicants</span>
                </div>

                <div className="flex items-center gap-2">
                  <Badge className={cn("text-[10px] border", jobStatusColor(status))}>
                    {jobStatusLabel(status)}
                  </Badge>
                  {!isShared && (
                    <>
                      <Link
                        href={`/hr/jobs/${job.id}/edit`}
                        className="text-xs transition-colors hover:text-[#2563eb]"
                        style={{ color: 'var(--muted)' }}
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/hr/jobs/${job.id}#managers`}
                        className="text-xs transition-colors hover:text-[#2563eb]"
                        style={{ color: 'var(--muted)' }}
                        title="Let other HR accounts view this job's applicants"
                      >
                        Managers
                      </Link>
                    </>
                  )}
                  <Link
                    href={`/hr/jobs/${job.id}`}
                    className="text-xs font-bold transition-colors text-blue-600 hover:text-blue-700"
                  >
                    Applicants →
                  </Link>
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="text-xs transition-colors hover:text-[#2563eb]" style={{ color: 'var(--muted)' }}
                  >
                    View Job
                  </Link>
                </div>
              </div>
            </div>
              );
            })()
          ))}
        </div>
      )}
    </div>
  );
}
