"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getJobAccess } from "@/lib/job-access";
import { apiRatelimit } from "@/lib/rate-limit";
import { generateJobSlug } from "@/lib/utils";

/**
 * Copies a role into a new draft that belongs to whoever copied it. Applicants, managers,
 * views and the end date stay with the original.
 */
export async function duplicateJob(jobId: string): Promise<{ id: string } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (typeof jobId !== "string" || !(await getJobAccess(jobId, session.user)).canManageApplicants) return { error: "You can only copy roles you work on." };
  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) return { error: "Too many requests. Wait a minute and try again." };

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      title: true, company: true, logoUrl: true, description: true, requirements: true, skills: true,
      location: true, salary: true, difficulty: true, workType: true, isRemote: true,
    },
  });
  if (!job) return { error: "That role no longer exists." };

  try {
    const copy = await prisma.job.create({
      data: {
        ...job, slug: generateJobSlug(job.title), postedById: session.user.id, status: "draft", isActive: false,
        auditLogs: { create: { actorId: session.user.id, action: "job.created", toStatus: "draft", note: "Copied from another role" } },
      },
      select: { id: true },
    });
    revalidatePath("/hr/jobs");
    revalidatePath("/hr/dashboard");
    return { id: copy.id };
  } catch (error) {
    console.error("[jobs] duplicate failed", error);
    return { error: "The role wasn't copied. Try again." };
  }
}
