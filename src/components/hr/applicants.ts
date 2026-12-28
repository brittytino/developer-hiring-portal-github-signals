import type { ApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assessmentSelect, toAssessmentView, type RubricScore } from "@/lib/assessments";
import { PIPELINE } from "@/lib/pipeline";
import { matchProfileToJob, matchSelect, normalizeSkill, skillNames } from "@/lib/scoring";

export type ApplicantFilters = { status?: string; q?: string; sort?: string };

/** The team's average rating to one decimal, or null when no one has rated. */
export function averageRating(notes: { rating: number | null }[]) {
  const given = notes.map((n) => n.rating).filter((r): r is number => r !== null);
  return given.length ? Math.round((given.reduce((a, b) => a + b, 0) / given.length) * 10) / 10 : null;
}

/** Everything about a task the hiring side can see. */
export const taskSelect = {
  title: true, instructions: true, resourceUrl: true, dueAt: true, submissionUrl: true,
  submissionNote: true, submittedAt: true, reviewStatus: true, reviewNote: true,
  demoUrl: true, timeSpentMinutes: true, scores: true, totalScore: true,
  assessment: { select: assessmentSelect },
} as const;

type TaskRow = { scores: unknown; assessment: Parameters<typeof toAssessmentView>[0] | null };
export function toTaskView<T extends TaskRow>(task: T) {
  return {
    ...task,
    scores: (task.scores as RubricScore[] | null) ?? null,
    assessment: task.assessment ? toAssessmentView(task.assessment, { includeInsight: true }) : null,
  };
}

/** Saved assessments that can be set on these jobs: the shared ones and any written for the job. */
export async function loadAssessments(jobIds: string[]) {
  const rows = await prisma.assessment.findMany({
    where: { isActive: true, OR: [{ jobId: null }, { jobId: { in: jobIds } }] },
    select: { ...assessmentSelect, jobId: true },
    orderBy: [{ jobId: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
  });
  return rows.map((a) => ({ jobId: a.jobId, view: toAssessmentView(a, { includeInsight: true }) }));
}

/**
 * Everyone who applied to a job, matched against it, filtered and in order. The match is
 * worked out in code, so ranking needs every applicant; callers page the result. The caller
 * must check access first.
 */
export async function loadApplicants(job: { id: string; skills: string[]; difficulty: string }, { status, q, sort }: ApplicantFilters) {
  const rows = await prisma.application.findMany({
    where: { jobId: job.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, status: true, createdAt: true, offerResponse: true,
      user: { select: { name: true, email: true, image: true, slug: true, profile: { select: { ...matchSelect, location: true, primaryRole: true, githubUsername: true } } } },
      task: { select: { submittedAt: true, totalScore: true } },
      teamNotes: { where: { rating: { not: null } }, select: { rating: true } },
      // The latest change of stage: how long they've been where they are.
      events: { where: { toStatus: { not: null } }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
    },
  });
  const all = rows.map(({ teamNotes, events, ...row }) => ({
    ...row,
    match: matchProfileToJob(row.user.profile, job),
    rating: averageRating(teamNotes),
    inStageSince: events[0]?.createdAt ?? row.createdAt,
  }));

  const counts = Object.fromEntries(PIPELINE.map((s) => [s, all.filter((a) => a.status === s).length])) as Record<ApplicationStatus, number>;
  const stage = PIPELINE.find((s) => s === status);
  const text = q?.trim().toLowerCase();
  const skill = q ? normalizeSkill(q) : "";
  const list = all.filter(({ status: s, user }) => {
    if (stage && s !== stage) return false;
    if (!text) return true;
    const p = user.profile;
    if ([user.name, user.email, p?.location, p?.primaryRole, p?.githubUsername].some((v) => v?.toLowerCase().includes(text))) return true;
    return [...skillNames(p?.skills), ...(p?.topLanguages ?? [])].some((k) => k.toLowerCase().includes(text) || (!!skill && normalizeSkill(k) === skill));
  });
  if (sort !== "newest") list.sort((a, b) => (sort === "lowest" ? a.match.score - b.match.score : b.match.score - a.match.score));
  return { total: all.length, counts, stage, list };
}
