"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { apiRatelimit } from "@/lib/rate-limit";
import { notifyTaskSubmitted } from "@/lib/application-updates";

const submitSchema = z.object({
  applicationId: z.string().min(1),
  submissionUrl: z.string().trim().url("Enter a valid link to your work (https://…)").max(500),
  submissionNote: z.string().trim().max(2000).optional(),
});

/** Candidate submits their assessment task. Can be resubmitted until it's reviewed or due. */
export async function submitTask(input: z.input<typeof submitSchema>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) return { error: "Too many requests. Please try again in a minute." };

  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  const { applicationId, submissionUrl, submissionNote } = parsed.data;

  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { userId: true, status: true, task: { select: { dueAt: true, reviewStatus: true, submittedAt: true } } },
  });
  if (!app || app.userId !== session.user.id) return { error: "Application not found." };
  if (!app.task) return { error: "No task has been assigned for this application." };
  if (app.status !== "assessment" || app.task.reviewStatus !== "pending") {
    return { error: "This task has already been reviewed." };
  }
  if (app.task.dueAt.getTime() < Date.now()) {
    return { error: "The deadline for this task has passed. Contact the hiring team if you need more time." };
  }

  const isFirstSubmission = !app.task.submittedAt;
  await prisma.applicationTask.update({
    where: { applicationId },
    data: { submissionUrl, submissionNote: submissionNote || null, submittedAt: new Date() },
  });

  if (isFirstSubmission) after(() => notifyTaskSubmitted(applicationId));

  revalidatePath("/applications");
  return { success: true };
}
