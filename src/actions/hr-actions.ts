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
import { notifyApplicationStatusChange } from "@/lib/application-updates";
import { after } from "next/server";

const APPLICATION_STATUSES: ApplicationStatus[] = ["applied", "reviewing", "interview", "offer", "rejected"];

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
      ? `₹${salaryMin.toLocaleString()} - ₹${salaryMax.toLocaleString()}`
      : salaryMin
      ? `From ₹${salaryMin.toLocaleString()}`
      : salaryMax
      ? `Up to ₹${salaryMax.toLocaleString()}`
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
      ? `₹${salaryMin.toLocaleString()} - ₹${salaryMax.toLocaleString()}`
      : salaryMin
      ? `From ₹${salaryMin.toLocaleString()}`
      : salaryMax
      ? `Up to ₹${salaryMax.toLocaleString()}`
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
    select: { id: true, postedById: true, slug: true, status: true, publishedAt: true },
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

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath("/hr/dashboard");
  revalidatePath(`/jobs/${job.slug}`);
  return { success: true };
}

export async function updateApplicationStatus(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const applicationId = formData.get("applicationId") as string;
  const status = formData.get("status") as ApplicationStatus;
  const jobId = formData.get("jobId") as string;

  if (!applicationId || !status) throw new Error("Missing fields");

  // Verify the application belongs to a job this HR owns or manages (admins can update all)
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { jobId: true, status: true },
  });

  if (!app) {
    throw new Error("Application not found.");
  }

  const access = await getJobAccess(app.jobId, session.user);
  if (!access.canManageApplicants) {
    throw new Error("Not authorized to update this application.");
  }

  if (!APPLICATION_STATUSES.includes(status)) throw new Error("Invalid status.");
  // No-op if nothing changed, so the candidate never gets a duplicate email.
  if (app.status === status) return;

  await prisma.application.update({
    where: { id: applicationId },
    data: { status },
  });

  // Notify the candidate (in-app + email) after the response is sent.
  after(() => notifyApplicationStatusChange(applicationId, status));

  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  if (jobId) revalidatePath(`/hr/candidates`);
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


export async function syncAllCandidatesWithGithub() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return { success: false, error: "Unauthorized. Only admins can trigger a global sync." };
  }

  try {
    const users = await prisma.user.findMany({
      where: { role: "candidate" },
      include: {
        profile: true,
        accounts: {
          where: { provider: "github" }
        }
      }
    });

    const { getGitHubStats, calcReputationScore } = await import("@/lib/github");

    let successCount = 0;
    let failedCount = 0;
    for (const u of users) {
      let githubUsername = u.profile?.githubUsername;

      // Self-heal: Backfill githubUsername if it is missing but we have a linked GitHub account
      if (!githubUsername && u.accounts.length > 0) {
        const accountId = u.accounts[0].providerAccountId;
        try {
          const res = await fetch(`https://api.github.com/user/${accountId}`);
          if (res.ok) {
            const data = await res.json();
            if (data.login) {
              githubUsername = data.login;
            }
          }
        } catch (err) {
          console.error(`Failed to backfill github username for user ${u.id}`, err);
        }
      }

      if (!githubUsername) continue;

      try {
        const ghStats = await getGitHubStats(githubUsername, true);
        const reputationScore = calcReputationScore({
          stars: ghStats.stars,
          repoCount: ghStats.repoCount,
          followers: ghStats.followers,
          mergedPRs: u.profile?.mergedPRs ?? 0,
        });

        await prisma.candidateProfile.upsert({
          where: { userId: u.id },
          create: {
            userId: u.id,
            githubUsername,
            repoCount: ghStats.repoCount,
            stars: ghStats.stars,
            followers: ghStats.followers,
            following: ghStats.following,
            topLanguages: ghStats.topLanguages,
            languageBreakdown: ghStats.languageBreakdown as object,
            topRepo: ghStats.topRepo,
            topRepoUrl: ghStats.topRepoUrl,
            topRepoStars: ghStats.topRepoStars,
            pinnedRepos: ghStats.pinnedRepos as object[],
            reputationScore,
            bio: ghStats.bio ?? undefined,
            company: ghStats.company ?? undefined,
            githubBlog: ghStats.blog ?? undefined,
            twitterUrl: ghStats.twitterUsername ? `https://twitter.com/${ghStats.twitterUsername}` : undefined,
            githubCreatedAt: ghStats.createdAt ?? undefined,
          },
          update: {
            githubUsername,
            repoCount: ghStats.repoCount,
            stars: ghStats.stars,
            followers: ghStats.followers,
            following: ghStats.following,
            topLanguages: ghStats.topLanguages,
            languageBreakdown: ghStats.languageBreakdown as object,
            topRepo: ghStats.topRepo,
            topRepoUrl: ghStats.topRepoUrl,
            topRepoStars: ghStats.topRepoStars,
            pinnedRepos: ghStats.pinnedRepos as object[],
            reputationScore,
            bio: ghStats.bio ?? undefined,
            company: ghStats.company ?? undefined,
            githubBlog: ghStats.blog ?? undefined,
            twitterUrl: ghStats.twitterUsername ? `https://twitter.com/${ghStats.twitterUsername}` : undefined,
            githubCreatedAt: ghStats.createdAt ?? undefined,
          }
        });
        successCount++;
      } catch (err) {
        console.error(`Failed to sync github for user ${u.id}`, err);
        failedCount++;
      }
    }

    revalidatePath("/hr/candidates");
    return { success: true, count: successCount, failed: failedCount };
  } catch (err) {
    console.error("[syncAllCandidatesWithGithub] failed:", err);
    return { success: false, error: "Failed to sync candidates." };
  }
}
