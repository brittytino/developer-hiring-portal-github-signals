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

  const assessments: ManagedAssessment[] = rows.map((r) => ({
    ...toAssessmentView(r, { includeInsight: true }),
    isActive: r.isActive,
    jobId: r.jobId,
    jobLabel: r.job ? `${r.job.title} at ${r.job.company}` : null,
    usedCount: r._count.tasks,
    canEdit: isAdmin || (!!r.jobId && r.job?.postedById === session.user.id),
  }));

  return (
    <div className="page max-w-[52rem]">
      <AssessmentsManager
        assessments={assessments}
        jobs={jobs.map((j) => ({ id: j.id, label: `${j.title}, ${j.company}${j.status !== "live" ? ` (${jobStatusLabel(j.status).toLowerCase()})` : ""}` }))}
        isAdmin={isAdmin}
      />
    </div>
  );
}
