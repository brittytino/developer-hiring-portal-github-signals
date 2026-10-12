import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { JobApplicationsClient } from "@/components/profile/job-applications-client";
import type { Metadata } from "next";
import { Users } from "lucide-react";
import { getJobAccess } from "@/lib/job-access";
import { JobManagersPanel } from "@/components/hr/job-managers-panel";
import { computeJobMatch } from "@/lib/scoring";
import { assessmentSelect, toAssessmentView, type RubricScore } from "@/lib/assessments";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const job = await prisma.job.findUnique({
    where: { id },
  });
  return { title: job ? `Applications: ${job.title}` : "Applications" };
}

export default async function JobApplicationsPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const access = await getJobAccess(id, session.user);
  if (!access.canManageApplicants) notFound();

  const job = await prisma.job.findUnique({
    where: { id },
    include: { postedBy: { select: { name: true } } },
  });

  if (!job) notFound();

  // Owners and admins can assign other HR accounts as managers of this job.
  const personSelect = { id: true, name: true, email: true, image: true } as const;
  const [managers, hrAccounts] = access.canEditJob
    ? await Promise.all([
        prisma.jobManager.findMany({
          where: { jobId: job.id },
          select: { user: { select: personSelect } },
          orderBy: { createdAt: "asc" },
        }),
        prisma.user.findMany({
          where: { role: "hr", id: { not: job.postedById } },
          select: personSelect,
          orderBy: { name: "asc" },
        }),
      ])
    : [[], []];
  const managerList = managers.map((m) => m.user);
  const managerIds = new Set(managerList.map((m) => m.id));

  // Fetch applications for this job
  const applications = await prisma.application.findMany({
    where: { jobId: job.id },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          image: true,
          slug: true,
          profile: {
            select: {
              location: true,
              yearsExperience: true,
              reputationScore: true,
              skills: true,
              experienceLevel: true,
              topLanguages: true,
            }
          }
        },
      },
      job: { select: { id: true, title: true, slug: true } },
      task: {
        select: {
          title: true, instructions: true, resourceUrl: true, dueAt: true, submissionUrl: true,
          submissionNote: true, submittedAt: true, reviewStatus: true, reviewNote: true,
          demoUrl: true, timeSpentMinutes: true, scores: true, totalScore: true,
          assessment: { select: assessmentSelect },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Most recent task assigned on this job — prefills "Assign task" for late applicants.
  const taskTemplate = await prisma.applicationTask.findFirst({
    where: { application: { jobId: job.id } },
    orderBy: { createdAt: "desc" },
    select: { title: true, instructions: true, resourceUrl: true, assessmentId: true },
  });

  // Match score per applicant: skill fit with this job + their GitHub Signal.
  // Saved assessments for the Assign dialog: global ones plus any scoped to this job.
  const assessments = (
    await prisma.assessment.findMany({
      where: { isActive: true, OR: [{ jobId: null }, { jobId: job.id }] },
      select: assessmentSelect,
      orderBy: [{ jobId: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    })
  ).map((a) => toAssessmentView(a, { includeInsight: true }));

  const applicationsWithMatch = applications.map((app) => ({
    ...app,
    task: app.task ? { ...app.task, scores: (app.task.scores as RubricScore[] | null) ?? null, assessment: app.task.assessment ? toAssessmentView(app.task.assessment, { includeInsight: true }) : null } : null,
    match: computeJobMatch({
      jobSkills: job.skills,
      candidateSkills: app.user.profile?.skills,
      candidateLanguages: app.user.profile?.topLanguages,
      signalScore: app.user.profile?.reputationScore ?? 0,
    }),
  }));

  return (
    <div className="w-full max-w-full pb-12">
      {access.isManager && !access.isOwner && !access.isAdmin && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--blue-glow)] bg-[var(--blue-dim)] px-4 py-2.5 text-[13px] text-[var(--text-2)]">
          <Users className="h-4 w-4 text-[var(--blue)] shrink-0" />
          <span>
            Shared with you{job.postedBy?.name ? ` by ${job.postedBy.name}` : ""} — you can review
            applicants and update their status.
          </span>
        </div>
      )}
      <JobApplicationsClient job={job} applications={applicationsWithMatch} taskTemplate={taskTemplate} assessments={assessments} />
      {access.canEditJob && (
        <JobManagersPanel
          jobId={job.id}
          managers={managerList}
          candidates={hrAccounts.filter((u) => !managerIds.has(u.id))}
        />
      )}
    </div>
  );
}
