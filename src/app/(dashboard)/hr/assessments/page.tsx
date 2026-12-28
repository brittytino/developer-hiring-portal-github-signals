import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { accessibleJobsWhere } from "@/lib/job-access";
import { assessmentSelect, toAssessmentView } from "@/lib/assessments";
import { jobStatusLabel } from "@/lib/utils";
import { AssessmentsManager, type ManagedAssessment } from "@/components/hr/assessments-manager";

export const metadata: Metadata = {
  title: "Assessments",
  robots: { index: false, follow: false },
};

export default async function AssessmentsPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const isAdmin = session.user.role === "admin";

  // Jobs this user can attach assessments to (recruiters: jobs they own; admins: all).
  const jobs = await prisma.job.findMany({
    where: isAdmin ? {} : { postedById: session.user.id },
    select: { id: true, title: true, company: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  // Visible assessments: admins see all; recruiters see global ones (read-only) and those for
  // jobs they own or manage.
  const rows = await prisma.assessment.findMany({
    where: isAdmin ? {} : { OR: [{ jobId: null }, { job: accessibleJobsWhere(session.user) }] },
    select: {
      ...assessmentSelect,
      isActive: true,
      jobId: true,
      job: { select: { title: true, company: true, postedById: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  // Results on the roles this person works on (admins: every role).
  const results = await prisma.applicationTask.findMany({
    where: { assessmentId: { in: rows.map((r) => r.id) }, application: { job: accessibleJobsWhere(session.user) } },
    select: { assessmentId: true, reviewStatus: true, submittedAt: true },
  });
  const tally = (id: string) => {
    const mine = results.filter((t) => t.assessmentId === id);
    const passed = mine.filter((t) => t.reviewStatus === "passed").length;
    const failed = mine.filter((t) => t.reviewStatus === "failed").length;
    return { set: mine.length, submitted: mine.filter((t) => t.submittedAt).length, toScore: mine.filter((t) => t.submittedAt && t.reviewStatus === "pending").length, passed, scored: passed + failed };
  };

  const assessments: ManagedAssessment[] = rows.map((r) => ({
    ...toAssessmentView(r, { includeInsight: true }),
    isActive: r.isActive,
    jobId: r.jobId,
    jobLabel: r.job ? `${r.job.title} at ${r.job.company}` : null,
    usedCount: r._count.tasks,
    results: tally(r.id),
    canEdit: isAdmin || (!!r.jobId && r.job?.postedById === session.user.id),
  }));

  return (
    <div className="page">
      <AssessmentsManager
        assessments={assessments}
        jobs={jobs.map((j) => ({ id: j.id, label: `${j.title}, ${j.company}${j.status !== "live" ? ` (${jobStatusLabel(j.status).toLowerCase()})` : ""}` }))}
        isAdmin={isAdmin}
      />
    </div>
  );
}
