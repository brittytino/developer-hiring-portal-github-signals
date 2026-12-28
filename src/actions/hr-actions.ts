"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateJobSlug } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { JobDifficulty, WorkType, ApplicationStatus, JobStatus } from "@prisma/client";
import { apiRatelimit } from "@/lib/rate-limit";
import { getJobAccess } from "@/lib/job-access";
import { notifyJobAlerts } from "@/lib/job-alerts";
import { notifyApplicationStatusChange, notifyTaskAssigned } from "@/lib/application-updates";
import { canTransition } from "@/lib/pipeline";
import { parseRubric, rubricTotal, type RubricScore } from "@/lib/assessments";
import { Prisma } from "@prisma/client";
import { after } from "next/server";

const APPLICATION_STATUSES: ApplicationStatus[] = ["applied", "reviewing", "assessment", "interview", "offer", "rejected"];

const jobSchema = z.object({
  title: z.string().min(3).max(120),
  company: z.string().min(1).max(100),
  description: z.string().min(20).max(10000),
  location: z.string().max(100).optional(),
  logoUrl: z.string().url().optional(),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  difficulty: z.enum(["entry", "mid", "senior", "staff"]),
  workType: z.enum(["full_time", "contract", "freelance", "open_source"]),
  remotePreference: z.enum(["remote", "hybrid", "onsite"]).optional().or(z.literal("").transform(() => undefined)),
  experienceLevel: z.enum(["junior", "mid", "senior", "staff", "principal"]).optional().or(z.literal("").transform(() => undefined)),
  expiresAt: z.string().optional().or(z.literal("").transform(() => undefined)),
  skills: z.string().transform((v) => {
    try { return JSON.parse(v) as string[]; } catch { return v.split(",").map((s) => s.trim()).filter(Boolean); }
  }),
  requirements: z.string().transform((v) => {
    try { return JSON.parse(v) as string[]; } catch { return v.split("\n").map((s) => s.trim()).filter(Boolean); }
  }),
});

function resolveExpiresAt(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getTime() <= Date.now()) return "past";
  return date;
}

function validateCompensation(workType: WorkType, salaryMin?: number, salaryMax?: number) {
  if (salaryMin && salaryMax && salaryMin > salaryMax) return "The lowest pay is above the highest. Swap them.";
  if (workType === "open_source") return null;
  if (salaryMin || salaryMax) return null;
  return "Salary or rate range is required for paid roles.";
}

async function logJobAction({
  jobId,
  actorId,
  action,
  fromStatus,
  toStatus,
  note,
}: {
  jobId: string;
  actorId: string;
  action: string;
  fromStatus?: JobStatus | null;
  toStatus?: JobStatus | null;
  note?: string | null;
}) {
  await prisma.jobAuditLog.create({
    data: {
      jobId,
      actorId,
      action,
      fromStatus: fromStatus ?? undefined,
      toStatus: toStatus ?? undefined,
      note: note ?? undefined,
    },
  });
}

export async function createJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    return { error: "Too many requests. Please try again later." };
  }

  try {
    const raw = Object.fromEntries(formData.entries());
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation failed" };
  }

  const { skills, requirements, difficulty, workType, salaryMin, salaryMax, remotePreference, experienceLevel, expiresAt, ...rest } = parsed.data;
  void experienceLevel;
  const workTypeValue = workType as WorkType;
  const compensationError = validateCompensation(workTypeValue, salaryMin, salaryMax);
  if (compensationError) return { error: compensationError };

  const expiration = resolveExpiresAt(expiresAt);
  if (expiration === null) return { error: "Invalid expiration date." };
  if (expiration === "past") return { error: "Expiration date must be in the future." };

  const slug = generateJobSlug(parsed.data.title);

  // Build salary string from min/max if provided
  const salary =
    salaryMin && salaryMax
      ? `₹${salaryMin.toLocaleString("en-IN")} - ₹${salaryMax.toLocaleString("en-IN")}`
      : salaryMin
      ? `From ₹${salaryMin.toLocaleString("en-IN")}`
      : salaryMax
      ? `Up to ₹${salaryMax.toLocaleString("en-IN")}`
      : undefined;

  const isRemote = remotePreference === "remote" || remotePreference === "hybrid";

  const readyToPublish = formData.get("readyToPublish") === "true";
  let status: JobStatus = "draft";

  if (session.user.role === "admin") {
    status = readyToPublish ? "live" : "draft";
  } else {
    status = readyToPublish ? "review" : "draft";
  }

  const now = new Date();
  const publishedAt = status === "live" ? now : undefined;

  const createdJob = await prisma.job.create({
    data: {
      ...rest,
      slug,
      skills,
      requirements,
      salary,
      isRemote,
      difficulty: difficulty as JobDifficulty,
      workType: workTypeValue,
      postedById: session.user.id,
      status,
      isActive: status === "live",
      publishedAt,
      expiresAt: expiration instanceof Date ? expiration : undefined,
    },
  });

  await logJobAction({
    jobId: createdJob.id,
    actorId: session.user.id,
    action: "job.created",
    toStatus: status,
    note: status === "review" ? "Submitted for review" : status === "draft" ? "Saved as draft" : "Published",
  });
  if (status === "live") after(() => notifyJobAlerts(createdJob.id));

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  
  } catch (error: any) {
    console.error("CREATE JOB ERROR:", error);
    return { error: error.message || "An unexpected error occurred" };
  }
  
  redirect("/hr/jobs");
}

export async function updateJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    return { error: "Too many requests. Please try again later." };
  }

  const jobId = formData.get("jobId") as string;
  if (!jobId) return { error: "Missing job ID" };

  try {
    const raw = Object.fromEntries(formData.entries());
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation failed" };
  }

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, slug: true, status: true, expiresAt: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  const { skills, requirements, difficulty, workType, salaryMin, salaryMax, remotePreference, experienceLevel, expiresAt, ...rest } = parsed.data;
  void experienceLevel;

  const workTypeValue = workType as WorkType;
  const compensationError = validateCompensation(workTypeValue, salaryMin, salaryMax);
  if (compensationError) return { error: compensationError };

  const expiration = resolveExpiresAt(expiresAt);
  if (expiration === null) return { error: "Invalid expiration date." };
  if (expiration === "past") return { error: "Expiration date must be in the future." };

  const salary =
    salaryMin && salaryMax
      ? `₹${salaryMin.toLocaleString("en-IN")} - ₹${salaryMax.toLocaleString("en-IN")}`
      : salaryMin
      ? `From ₹${salaryMin.toLocaleString("en-IN")}`
      : salaryMax
      ? `Up to ₹${salaryMax.toLocaleString("en-IN")}`
      : undefined;

  const isRemote = remotePreference === "remote" || remotePreference === "hybrid";

  await prisma.job.update({
    where: { id: jobId },
    data: {
      ...rest,
      skills,
      requirements,
      salary,
      isRemote,
      difficulty: difficulty as JobDifficulty,
      workType: workTypeValue,
      expiresAt: expiration instanceof Date ? expiration : null,
    },
  });

  await logJobAction({
    jobId,
    actorId: session.user.id,
    action: "job.updated",
    fromStatus: job.status,
    toStatus: job.status,
    note: job.expiresAt?.toISOString() !== (expiration instanceof Date ? expiration.toISOString() : undefined)
      ? "Updated expiration"
      : null,
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  revalidatePath(`/jobs/${job.slug}`);
  
  } catch (error: any) {
    console.error("UPDATE JOB ERROR:", error);
    return { error: error.message || "An unexpected error occurred" };
  }
  
  return { success: true };
}

export async function deleteJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const jobId = formData.get("jobId") as string;
  if (!jobId) return { error: "Missing job ID" };

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, slug: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  await logJobAction({
    jobId,
    actorId: session.user.id,
    action: "job.deleted",
    fromStatus: null,
    toStatus: null,
  });

  await prisma.job.delete({
    where: { id: jobId },
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  revalidatePath(`/jobs/${job.slug}`);
  return { success: true };
}

export async function updateJobStatus(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const jobId = formData.get("jobId") as string;
  const isActive = formData.get("isActive") as string;
  if (!jobId || (isActive !== "true" && isActive !== "false")) {
    return { error: "Invalid request" };
  }

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, slug: true, status: true, publishedAt: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  const targetActive = isActive === "true";
  let nextStatus: JobStatus = "closed";

  if (targetActive) {
    nextStatus = session.user.role === "admin" ? "live" : "review";
  }

  const now = new Date();
  const publishedAt = nextStatus === "live" ? (job.publishedAt ?? now) : job.publishedAt;
  const closedAt = nextStatus === "closed" ? now : null;

  await prisma.job.update({
    where: { id: jobId },
    data: {
      isActive: nextStatus === "live",
      status: nextStatus,
      publishedAt,
      closedAt,
    },
  });

  await logJobAction({
    jobId,
    actorId: session.user.id,
    action: "job.status_changed",
    fromStatus: job.status,
    toStatus: nextStatus,
  });
  // Only the first time a role goes live, so reopening it never notifies people twice.
  if (nextStatus === "live" && !job.publishedAt) after(() => notifyJobAlerts(jobId));

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  revalidatePath(`/jobs/${job.slug}`);
  return { success: true };
}

export async function updateJobWorkflow(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const jobId = formData.get("jobId") as string;
  const status = formData.get("status") as JobStatus;
  if (!jobId || !status) return { error: "Invalid request" };

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, title: true, company: true, postedById: true, slug: true, status: true, publishedAt: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  if (session.user.role === "hr" && status === "live") {
    return { error: "Only admins can publish jobs." };
  }

  const now = new Date();
  const nextStatus = status;
  const isActive = nextStatus === "live";
  const publishedAt = nextStatus === "live" ? (job.publishedAt ?? now) : job.publishedAt;
  const closedAt = nextStatus === "closed" ? now : null;

  await prisma.job.update({
    where: { id: jobId },
    data: {
      status: nextStatus,
      isActive,
      publishedAt,
      closedAt,
    },
  });

  await logJobAction({
    jobId,
    actorId: session.user.id,
    action: "job.workflow_updated",
    fromStatus: job.status,
    toStatus: nextStatus,
  });
  // Only the first time a role goes live, so reopening it never notifies people twice.
  if (nextStatus === "live" && !job.publishedAt) after(() => notifyJobAlerts(jobId));
  // An admin decided on someone else's role: tell the owner.
  if (job.postedById !== session.user.id && job.status === "review" && (nextStatus === "live" || nextStatus === "draft")) {
    await prisma.notification.create({
      data: {
        userId: job.postedById, type: "hiring_update", jobId, jobTitle: job.title, company: job.company,
        title: nextStatus === "live" ? `${job.title} is live` : `${job.title} was returned to you`,
        message: nextStatus === "live" ? "Developers can see it and apply." : "It's back in your drafts. Check the details, then send it for review again.",
      },
    });
  }

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  revalidatePath(`/jobs/${job.slug}`);
  return { success: true };
}

export async function updateApplicationStatus(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const applicationId = formData.get("applicationId") as string;
  const status = formData.get("status") as ApplicationStatus;
  const jobId = formData.get("jobId") as string;

  if (!applicationId || !status) return { error: "Missing fields" };

  // Verify the application belongs to a job this HR owns or manages (admins can update all)
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { jobId: true, status: true, task: { select: { reviewStatus: true, submittedAt: true, dueAt: true } } },
  });

  if (!app) {
    return { error: "Application not found." };
  }

  const access = await getJobAccess(app.jobId, session.user);
  if (!access.canManageApplicants) {
    return { error: "Not authorized to update this application." };
  }

  if (!APPLICATION_STATUSES.includes(status)) return { error: "Invalid status." };
  // No-op if nothing changed, so the candidate never gets a duplicate email.
  if (app.status === status) return { ok: true };

  // Enforce the hiring pipeline (e.g. interview requires a passed assessment task).
  const check = canTransition(app.status, status, app.task);
  if (!check.allowed) return { error: check.reason };

  await prisma.application.update({
    where: { id: applicationId },
    data: { status, events: { create: { type: "status", toStatus: status, actorId: session.user.id } } },
  });

  // Notify the candidate (in-app + email) after the response is sent.
  after(() => notifyApplicationStatusChange(applicationId, status));

  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  if (jobId) revalidatePath(`/hr/jobs/${jobId}`);
  revalidatePath("/hr/candidates");
  return { ok: true };
}


// ── Assessment tasks ────────────────────────────────────────────────────────
// Pre-interview round: assigning a task moves the application to "assessment";
// reviewing the submission moves it to "interview" (passed) or "rejected" (not passed).

const taskFieldsSchema = z.object({
  title: z.string().trim().min(3, "Give the task a short title.").max(120),
  instructions: z.string().trim().min(20, "Describe the task in at least 20 characters.").max(8000),
  resourceUrl: z
    .string()
    .trim()
    .url("Enter a valid link (https://…)")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  dueAt: z.string().min(1, "Choose a due date."),
  assessmentId: z.string().min(1).optional().or(z.literal("").transform(() => undefined)),
});

const assignTaskSchema = taskFieldsSchema.extend({ applicationId: z.string().min(1) });

type TaskFields = { title: string; instructions: string; resourceUrl?: string; dueAt: Date; assessmentId?: string };
type Viewer = { id: string; role?: string | null };

function parseDue(value: string): { dueAt: Date } | { error: string } {
  const dueAt = new Date(value);
  if (Number.isNaN(dueAt.getTime())) return { error: "Invalid due date." };
  if (dueAt.getTime() < Date.now() + 60 * 60 * 1000) return { error: "The due date must be at least an hour from now." };
  if (dueAt.getTime() > Date.now() + 60 * 86_400_000) return { error: "The due date can be at most 60 days away." };
  return { dueAt };
}

/**
 * Assigns (or edits / replaces) the task for ONE application after checking access and
 * stage. Shared by single and bulk assignment so both follow identical rules. Does not send
 * notifications — callers do that after the response.
 */
async function assignTaskToApplication(
  viewer: Viewer,
  applicationId: string,
  fields: TaskFields
): Promise<{ ok: true; jobId: string } | { ok: false; reason: string }> {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { jobId: true, status: true, task: { select: { submittedAt: true, reviewStatus: true } } },
  });
  if (!app) return { ok: false, reason: "Application not found." };

  const access = await getJobAccess(app.jobId, viewer);
  if (!access.canManageApplicants) return { ok: false, reason: "Not authorized for this application." };

  if (!["applied", "reviewing", "assessment"].includes(app.status)) {
    return { ok: false, reason: `Already at ${app.status}. Tasks are only assigned before the interview.` };
  }
  // While in assessment, a task can be edited until the candidate submits. If the applicant
  // was moved back to applied/reviewing (e.g. given another chance), a new task replaces the old one.
  const replacing = app.status !== "assessment" && !!app.task;
  if (!replacing && app.task?.submittedAt) {
    return { ok: false, reason: "Already submitted their task. Review it instead." };
  }

  const { title, instructions, resourceUrl, dueAt, assessmentId } = fields;
  if (assessmentId) {
    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: { isActive: true, jobId: true },
    });
    if (!assessment || !assessment.isActive) return { ok: false, reason: "That assessment is no longer available." };
    if (assessment.jobId && assessment.jobId !== app.jobId) {
      return { ok: false, reason: "That assessment belongs to a different job." };
    }
  }

  await prisma.$transaction([
    prisma.applicationTask.upsert({
      where: { applicationId },
      create: { applicationId, title, instructions, resourceUrl, dueAt, assessmentId: assessmentId ?? null, assignedById: viewer.id },
      update: {
        title, instructions, resourceUrl: resourceUrl ?? null, dueAt, assessmentId: assessmentId ?? null, assignedById: viewer.id,
        ...(replacing
          ? {
              submissionUrl: null, submissionNote: null, demoUrl: null, timeSpentMinutes: null, submittedAt: null,
              reviewStatus: "pending" as const, reviewNote: null, scores: Prisma.DbNull, totalScore: null, reviewedAt: null, reviewedById: null,
            }
          : {}),
      },
    }),
    prisma.application.update({ where: { id: applicationId }, data: { status: "assessment", events: { create: { type: "task_assigned", toStatus: "assessment", actorId: viewer.id } } } }),
  ]);
  return { ok: true, jobId: app.jobId };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sends per-candidate notifications one by one (Resend allows ~2 emails/second). */
async function notifyEach(ids: string[], notify: (id: string) => Promise<void>) {
  for (const [i, id] of ids.entries()) {
    if (i > 0) await sleep(600);
    await notify(id);
  }
}

export async function assignTask(input: z.input<typeof assignTaskSchema>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };
  if (session.user.role !== "hr" && session.user.role !== "admin") return { error: "Unauthorized" };

  const parsed = assignTaskSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid task" };
  const due = parseDue(parsed.data.dueAt);
  if ("error" in due) return { error: due.error };

  const { applicationId, title, instructions, resourceUrl, assessmentId } = parsed.data;
  const result = await assignTaskToApplication(session.user, applicationId, {
    title, instructions, resourceUrl, assessmentId, dueAt: due.dueAt,
  });
  if (!result.ok) return { error: result.reason };

  after(() => notifyTaskAssigned(applicationId));

  revalidatePath(`/hr/jobs/${result.jobId}`);
  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  return { success: true };
}

// ── Bulk actions ────────────────────────────────────────────────────────────
// Each selected application is processed individually with the same rules as the single
// actions: ineligible ones are skipped (with a reason) instead of failing the whole batch,
// and every candidate gets their own task, deadline, submission and review.

const MAX_BULK = 200;
type BulkResult = { updated: number; skipped: { applicationId: string; name: string; reason: string }[] };

const bulkIdsSchema = z.array(z.string().min(1)).min(1, "Select at least one applicant.").max(MAX_BULK, `Select at most ${MAX_BULK} applicants at a time.`);

async function applicantNames(ids: string[]) {
  const rows = await prisma.application.findMany({
    where: { id: { in: ids } },
    select: { id: true, user: { select: { name: true } } },
  });
  return new Map(rows.map((r) => [r.id, r.user.name ?? "Applicant"]));
}

export async function bulkStartReview(input: { applicationIds: string[] }): Promise<BulkResult | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };
  if (session.user.role !== "hr" && session.user.role !== "admin") return { error: "Unauthorized" };

  const ids = bulkIdsSchema.safeParse([...new Set(input.applicationIds)]);
  if (!ids.success) return { error: ids.error.issues[0]?.message ?? "Invalid selection" };

  const names = await applicantNames(ids.data);
  const result: BulkResult = { updated: 0, skipped: [] };
  const moved: string[] = [];
  const jobIds = new Set<string>();

  for (const applicationId of ids.data) {
    const name = names.get(applicationId) ?? "Applicant";
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { jobId: true, status: true, task: { select: { reviewStatus: true, submittedAt: true, dueAt: true } } },
    });
    if (!app) { result.skipped.push({ applicationId, name, reason: "Application not found." }); continue; }
    const access = await getJobAccess(app.jobId, session.user);
    if (!access.canManageApplicants) { result.skipped.push({ applicationId, name, reason: "Not authorized." }); continue; }
    if (app.status !== "applied") {
      result.skipped.push({ applicationId, name, reason: `Already at ${app.status}.` });
      continue;
    }
    const check = canTransition(app.status, "reviewing", app.task);
    if (!check.allowed) { result.skipped.push({ applicationId, name, reason: check.reason }); continue; }

    await prisma.application.update({ where: { id: applicationId }, data: { status: "reviewing", events: { create: { type: "status", toStatus: "reviewing", actorId: session.user.id } } } });
    moved.push(applicationId);
    jobIds.add(app.jobId);
    result.updated++;
  }

  if (moved.length) after(() => notifyEach(moved, (id) => notifyApplicationStatusChange(id, "reviewing")));

  for (const jobId of jobIds) revalidatePath(`/hr/jobs/${jobId}`);
  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  return result;
}

const bulkAssignSchema = taskFieldsSchema.extend({ applicationIds: bulkIdsSchema });

export async function bulkAssignTask(input: z.input<typeof bulkAssignSchema>): Promise<BulkResult | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };
  if (session.user.role !== "hr" && session.user.role !== "admin") return { error: "Unauthorized" };

  const parsed = bulkAssignSchema.safeParse({ ...input, applicationIds: [...new Set(input.applicationIds ?? [])] });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid task" };
  const due = parseDue(parsed.data.dueAt);
  if ("error" in due) return { error: due.error };

  const { applicationIds, title, instructions, resourceUrl, assessmentId } = parsed.data;
  const names = await applicantNames(applicationIds);
  const result: BulkResult = { updated: 0, skipped: [] };
  const assigned: string[] = [];
  const jobIds = new Set<string>();

  for (const applicationId of applicationIds) {
    const r = await assignTaskToApplication(session.user, applicationId, { title, instructions, resourceUrl, assessmentId, dueAt: due.dueAt });
    if (r.ok) {
      assigned.push(applicationId);
      jobIds.add(r.jobId);
      result.updated++;
    } else {
      result.skipped.push({ applicationId, name: names.get(applicationId) ?? "Applicant", reason: r.reason });
    }
  }

  if (assigned.length) after(() => notifyEach(assigned, notifyTaskAssigned));

  for (const jobId of jobIds) revalidatePath(`/hr/jobs/${jobId}`);
  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  return result;
}

const reviewTaskSchema = z.object({
  applicationId: z.string().min(1),
  result: z.enum(["passed", "failed"]),
  note: z.string().trim().max(2000).optional(),
  /** Required when the task uses an assessment with a rubric. */
  scores: z.array(z.object({ criterion: z.string(), score: z.coerce.number().min(0) })).max(30).optional(),
});

export async function reviewTask(input: z.input<typeof reviewTaskSchema>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };
  if (session.user.role !== "hr" && session.user.role !== "admin") return { error: "Unauthorized" };

  const parsed = reviewTaskSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid review" };
  const { applicationId, result, note } = parsed.data;

  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      jobId: true,
      status: true,
      task: {
        select: {
          submittedAt: true,
          reviewStatus: true,
          dueAt: true,
          assessment: { select: { rubric: true, passThreshold: true } },
        },
      },
    },
  });
  if (!app?.task) return { error: "No task has been assigned to this applicant." };

  const access = await getJobAccess(app.jobId, session.user);
  if (!access.canManageApplicants) return { error: "Not authorized for this application." };

  if (app.task.reviewStatus !== "pending") return { error: "This task has already been reviewed." };
  if (result === "passed" && !app.task.submittedAt) return { error: "The candidate hasn't submitted the task yet." };
  if (result === "failed" && !app.task.submittedAt && app.task.dueAt.getTime() > Date.now()) {
    return { error: "Wait for the submission or the deadline before marking it as not passed." };
  }

  // Rubric scoring (assessment-based tasks). A submitted task must be scored on every
  // criterion; the total is out of 100. Deciding against the pass threshold needs a reason.
  const rubric = parseRubric(app.task.assessment?.rubric);
  let scored: RubricScore[] | null = null;
  let totalScore: number | null = null;
  if (rubric.length > 0 && app.task.submittedAt) {
    const given = new Map((parsed.data.scores ?? []).map((s) => [s.criterion, s.score]));
    scored = [];
    for (const item of rubric) {
      const score = given.get(item.criterion);
      if (score === undefined) return { error: `Score every criterion. "${item.criterion}" is missing.` };
      if (score < 0 || score > item.weight) return { error: `"${item.criterion}" must be between 0 and ${item.weight}.` };
      scored.push({ ...item, score: Math.round(score * 10) / 10 });
    }
    totalScore = Math.round((scored.reduce((sum, s) => sum + s.score, 0) / rubricTotal(rubric)) * 100);
    const threshold = app.task.assessment?.passThreshold ?? 70;
    const againstThreshold = (result === "passed" && totalScore < threshold) || (result === "failed" && totalScore >= threshold);
    if (againstThreshold && (!note || note.length < 10)) {
      return {
        error: `The score is ${totalScore}/100 against a threshold of ${threshold}. Add a short reason (10+ characters) for this decision.`,
      };
    }
  }

  const nextStatus: ApplicationStatus = result === "passed" ? "interview" : "rejected";
  await prisma.$transaction([
    prisma.applicationTask.update({
      where: { applicationId },
      data: {
        reviewStatus: result,
        reviewNote: note || null,
        scores: scored ?? Prisma.DbNull,
        totalScore,
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    }),
    prisma.application.update({ where: { id: applicationId }, data: { status: nextStatus, events: { create: { type: "status", toStatus: nextStatus, actorId: session.user.id } } } }),
  ]);

  // Interview / rejection email + in-app notification.
  after(() => notifyApplicationStatusChange(applicationId, nextStatus));

  revalidatePath(`/hr/jobs/${app.jobId}`);
  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  return { success: true, status: nextStatus };
}

// ── Job managers ────────────────────────────────────────────────────────────
// The job owner (or an admin) can let other HR accounts manage a job's applicants.
// Managers cannot edit, change the status of, or delete the job.

export async function addJobManager(jobId: string, userId: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  const access = await getJobAccess(jobId, session.user);
  if (!access.canEditJob) return { error: "Only the job owner or an admin can add managers." };

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target || target.role !== "hr") return { error: "Managers must be approved HR accounts." };

  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { postedById: true } });
  if (job?.postedById === userId) return { error: "This account already owns the job." };

  await prisma.jobManager.upsert({
    where: { jobId_userId: { jobId, userId } },
    create: { jobId, userId, addedById: session.user.id },
    update: {},
  });
  await logJobAction({ jobId, actorId: session.user.id, action: "job.manager_added", note: userId });

  revalidatePath(`/hr/jobs/${jobId}`);
  revalidatePath("/hr/jobs");
  return { success: true };
}

export async function removeJobManager(jobId: string, userId: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized" };

  const access = await getJobAccess(jobId, session.user);
  if (!access.canEditJob) return { error: "Only the job owner or an admin can remove managers." };

  await prisma.jobManager.deleteMany({ where: { jobId, userId } });
  await logJobAction({ jobId, actorId: session.user.id, action: "job.manager_removed", note: userId });

  revalidatePath(`/hr/jobs/${jobId}`);
  revalidatePath("/hr/jobs");
  return { success: true };
}

