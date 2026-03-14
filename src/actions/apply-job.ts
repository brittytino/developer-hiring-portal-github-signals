"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const applySchema = z.object({
  jobId: z.string().cuid("Invalid job ID"),
});

export async function applyToJob(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "hr" || session.user.role === "admin") {
    throw new Error("Hiring team accounts cannot apply to jobs.");
  }

  // Rate limit by user
  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    throw new Error("Too many requests. Please slow down.");
  }

  const parsed = applySchema.safeParse({ jobId: formData.get("jobId") });
  if (!parsed.success) throw new Error("Invalid input");

  const { jobId } = parsed.data;

  const job = await prisma.job.findUnique({
    where: { id: jobId, isActive: true },
    select: { id: true, postedById: true },
  });
  if (!job) throw new Error("Job not found or no longer active.");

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

  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/applications");
  revalidatePath("/dev");
}
