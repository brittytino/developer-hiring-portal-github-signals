"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function toggleSavedJob(jobId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Must be logged in to save a job.");
  }

  const userId = session.user.id;

  // Delete first; if nothing was there, create. Safe when two taps arrive together.
  const removed = await prisma.savedJob.deleteMany({ where: { userId, jobId } });
  const isSaved = removed.count === 0;
  if (isSaved) {
    await prisma.savedJob.upsert({
      where: { userId_jobId: { userId, jobId } },
      create: { userId, jobId },
      update: {},
    });
  }

  revalidatePath("/jobs");
  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { slug: true } });
  if (job) revalidatePath(`/jobs/${job.slug}`);
  revalidatePath("/saved-jobs");

  return isSaved;
}
