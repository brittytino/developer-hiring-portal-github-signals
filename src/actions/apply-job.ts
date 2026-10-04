"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { calculateProfileCompletion } from "@/lib/profile";

const applySchema = z.object({
  jobId: z.string().cuid("Invalid job ID"),
});

export async function applyToJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "hr" || session.user.role === "admin") {
    throw new Error("Hiring team accounts cannot apply to jobs.");
  }

  if (!session.user.email) {
    throw new Error("EMAIL_MISSING");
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
  if (score < 80) {
    throw new Error("PROFILE_SCORE_LOW");
  }

  // Rate limit by user
  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    throw new Error("Too many requests. Please slow down.");
  }

  const { checkApplicationLimit } = await import("@/lib/subscription");
  const canApply = await checkApplicationLimit(session.user.id);
  if (!canApply) {
    throw new Error("You have reached your monthly application limit (5). Upgrade to Pro for unlimited applications.");
  }

  const parsed = applySchema.safeParse({ jobId: formData.get("jobId") });
  if (!parsed.success) throw new Error("Invalid input");

  const { jobId } = parsed.data;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, status: true, isActive: true, expiresAt: true, slug: true },
  });
  if (!job || !job.isActive || job.status !== "live") {
    throw new Error("Job not found or no longer active.");
  }

  if (job.expiresAt && job.expiresAt.getTime() <= Date.now()) {
    throw new Error("Job posting has expired.");
  }

  if (job.postedById === session.user.id) {
    throw new Error("You cannot apply to a job you posted.");
  }

  const existing = await prisma.application.findUnique({
    where: { userId_jobId: { userId: session.user.id, jobId } },
  });
  if (existing) throw new Error("Already applied to this job.");

  await prisma.application.create({
    data: { userId: session.user.id, jobId },
  });

  revalidatePath(`/jobs/${job.slug}`);
  revalidatePath("/applications");
  revalidatePath("/dev");
}
