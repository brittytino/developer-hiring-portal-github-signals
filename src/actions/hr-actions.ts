"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateJobSlug } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { JobDifficulty, WorkType, ApplicationStatus } from "@prisma/client";

const jobSchema = z.object({
  title: z.string().min(3).max(120),
  company: z.string().min(1).max(100),
  description: z.string().min(20).max(10000),
  location: z.string().max(100).optional(),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  difficulty: z.enum(["entry", "mid", "senior", "staff"]),
  workType: z.enum(["full_time", "contract", "freelance", "open_source"]),
  remotePreference: z.enum(["remote", "hybrid", "onsite"]).optional().or(z.literal("").transform(() => undefined)),
  experienceLevel: z.enum(["junior", "mid", "senior", "staff", "principal"]).optional().or(z.literal("").transform(() => undefined)),
  skills: z.string().transform((v) => {
    try { return JSON.parse(v) as string[]; } catch { return v.split(",").map((s) => s.trim()).filter(Boolean); }
  }),
  requirements: z.string().transform((v) => {
    try { return JSON.parse(v) as string[]; } catch { return v.split("\n").map((s) => s.trim()).filter(Boolean); }
  }),
});

export async function createJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation failed" };
  }

  const { skills, requirements, difficulty, workType, salaryMin, salaryMax, remotePreference, experienceLevel, ...rest } = parsed.data;
  const slug = generateJobSlug(parsed.data.title);

  // Build salary string from min/max if provided
  const salary =
    salaryMin && salaryMax
      ? `$${salaryMin.toLocaleString()} - $${salaryMax.toLocaleString()}`
      : salaryMin
      ? `From $${salaryMin.toLocaleString()}`
      : salaryMax
      ? `Up to $${salaryMax.toLocaleString()}`
      : undefined;

  const isRemote = remotePreference === "remote" || remotePreference === "hybrid";

  await prisma.job.create({
    data: {
      ...rest,
      slug,
      skills,
      requirements,
      salary,
      isRemote,
      difficulty: difficulty as JobDifficulty,
      workType: workType as WorkType,
      postedById: session.user.id,
    },
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  redirect("/hr/jobs");
}

export async function updateJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }

  const jobId = formData.get("jobId") as string;
  if (!jobId) return { error: "Missing job ID" };

  const raw = Object.fromEntries(formData.entries());
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation failed" };
  }

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, postedById: true, slug: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  const { skills, requirements, difficulty, workType, salaryMin, salaryMax, remotePreference, experienceLevel, ...rest } = parsed.data;

  const salary =
    salaryMin && salaryMax
      ? `$${salaryMin.toLocaleString()} - $${salaryMax.toLocaleString()}`
      : salaryMin
      ? `From $${salaryMin.toLocaleString()}`
      : salaryMax
      ? `Up to $${salaryMax.toLocaleString()}`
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
      workType: workType as WorkType,
    },
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
  revalidatePath(`/jobs/${job.slug}`);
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

  await prisma.job.delete({
    where: { id: jobId },
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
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
    select: { id: true, postedById: true, slug: true },
  });

  if (!job) return { error: "Job not found" };
  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    return { error: "Not authorized" };
  }

  await prisma.job.update({
    where: { id: jobId },
    data: { isActive: isActive === "true" },
  });

  revalidatePath("/jobs");
  revalidatePath("/hr/jobs");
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

  // Verify the application belongs to a job posted by this HR
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: { select: { postedById: true } } },
  });

  if (!app || app.job.postedById !== session.user.id) {
    throw new Error("Not authorized to update this application.");
  }

  await prisma.application.update({
    where: { id: applicationId },
    data: { status },
  });

  revalidatePath("/hr/dashboard");
  revalidatePath("/applications");
  if (jobId) revalidatePath(`/hr/candidates`);
}

