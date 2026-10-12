import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { HRCandidateClient } from "@/components/profile/hr-candidate-client";
import { fetchGitHubActivity } from "@/lib/github";
import { accessibleJobsWhere } from "@/lib/job-access";
import { calculateProfileCompletion } from "@/lib/profile";
import { isRecentlyActive } from "@/lib/scoring";
import { assessmentSelect, toAssessmentView, type RubricScore } from "@/lib/assessments";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };

// Generic title: metadata runs before the access check below, so it must not reveal
// details of candidates the viewer isn't allowed to see.
export const metadata: Metadata = {
  title: "Candidate",
  robots: { index: false, follow: false },
};

export default async function HRCandidatePage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const profile = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (!profile) notFound();

  const isAdmin = session.user.role === "admin";

  // Fetch applications for this candidate (on HR's jobs)
  const applications = await prisma.application.findMany({
    where: {
      userId: profile.user.id,
      job: accessibleJobsWhere(session.user),
    },
    include: {
      job: { select: { id: true, title: true, slug: true, difficulty: true } },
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

  const applicationsView = applications.map((app) => ({ ...app, task: app.task ? { ...app.task, scores: (app.task.scores as RubricScore[] | null) ?? null, assessment: app.task.assessment ? toAssessmentView(app.task.assessment, { includeInsight: true }) : null } : null }));

  // Recruiters may only view candidates who applied to a job they own or manage.
  if (!isAdmin && applications.length === 0) notFound();

  // Real profile completeness (not the GitHub score) for the "Profile Strength" ring.
  const { score: completion } = calculateProfileCompletion({
    ...profile,
    name: profile.user.name ?? null,
    email: profile.user.email ?? null,
  });

  const recentlyActive = isRecentlyActive(profile.contributionData);

  let githubActivity: any[] = [];
  if (profile.githubUsername) {
    try {
      githubActivity = await fetchGitHubActivity(profile.githubUsername);
    } catch (error) {
      console.error("Failed to fetch GitHub activity for candidate", error);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto w-full pb-12">
      <HRCandidateClient
        profile={profile}
        applications={applicationsView}
        githubActivity={githubActivity}
        completion={completion}
        recentlyActive={recentlyActive}
      />
    </div>
  );
}

