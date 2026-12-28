"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion } from "@/lib/profile";
import { notifyApplicationReceived, notifyNewApplicant } from "@/lib/application-updates";
import { after } from "next/server";

const applySchema = z.object({
  jobId: z.string().cuid("Invalid job ID"),
});

export type ApplyResult = { ok: true } | { error: string; code?: "EMAIL_MISSING" | "PROFILE_INCOMPLETE" };

// Failures are returned, not thrown: Next.js replaces thrown messages with a generic one in
// production, so the candidate would never learn what to fix.
export async function applyToJob(formData: FormData): Promise<ApplyResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "hr" || session.user.role === "admin") {
    return { error: "Hiring team accounts cannot apply to jobs." };
  }

  if (!session.user.email) {
    return { error: "Add a contact email to apply.", code: "EMAIL_MISSING" };
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      githubUsername: true,
      primaryRole: true,
      experienceLevel: true,
      location: true,
      bio: true,
      skills: true,
      resumeUrl: true,
      portfolioUrl: true,
      websiteUrl: true,
      linkedinUrl: true,
      availability: true,
      yearsExperience: true,
      repoCount: true,
      stars: true,
    },
  });

  const { score } = calculateProfileCompletion({
    ...profile,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  });
  if (score < APPLY_MIN_COMPLETION) {
    return { error: "Your profile must be at least 80% complete to apply.", code: "PROFILE_INCOMPLETE" };
  }

  // Rate limit by user
  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    return { error: "Too many requests. Please slow down." };
  }

  const parsed = applySchema.safeParse({ jobId: formData.get("jobId") });
  if (!parsed.success) return { error: "Invalid input" };

  const { jobId } = parsed.data;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, status: true, isActive: true, expiresAt: true, slug: true },
  });
  if (!job || !job.isActive || job.status !== "live") {
    return { error: "Job not found or no longer active." };
  }

  if (job.expiresAt && job.expiresAt.getTime() <= Date.now()) {
    return { error: "Job posting has expired." };
  }

  if (job.postedById === session.user.id) {
    return { error: "You cannot apply to a job you posted." };
  }

  const existing = await prisma.application.findUnique({
    where: { userId_jobId: { userId: session.user.id, jobId } },
  });
  if (existing) return { error: "Already applied to this job." };

  let application: { id: string };
  try {
    application = await prisma.application.create({
      data: { userId: session.user.id, jobId, events: { create: { type: "applied", toStatus: "applied", actorId: session.user.id } } },
      select: { id: true },
    });
  } catch (error) {
    // Two taps at once: the unique (user, job) index rejects the second one.
    if ((error as { code?: string }).code === "P2002") return { error: "Already applied to this job." };
    console.error("[apply] failed to create application", error);
    return { error: "Could not send your application. Please try again." };
  }

  // Email to the candidate and a notification to the team, after the response.
  after(() => Promise.all([notifyApplicationReceived(application.id), notifyNewApplicant(application.id)]));

  revalidatePath(`/jobs/${job.slug}`);
  revalidatePath("/applications");
  revalidatePath("/dev");
  return { ok: true };
}
