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

  const existing = await prisma.savedJob.findUnique({
    where: {
      userId_jobId: {
        userId,
        jobId,
      },
    },
  });

  let isSaved = false;

  if (existing) {
    // Unsave
    await prisma.savedJob.delete({
      where: {
        id: existing.id,
      },
    });
    isSaved = false;
  } else {
    // Save
    await prisma.savedJob.create({
      data: {
        userId,
        jobId,
      },
    });
    isSaved = true;
  }

  revalidatePath("/jobs");
  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { slug: true } });
  if (job) revalidatePath(`/jobs/${job.slug}`);
  revalidatePath("/saved-jobs");

  return isSaved;
}
