"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { apiRatelimit } from "@/lib/rate-limit";
import { notifyTaskSubmitted } from "@/lib/application-updates";

const optionalUrl = z
  .string()
  .trim()
  .url("Enter a valid demo link (https://…)")
  .max(500)
  .optional()
  .or(z.literal("").transform(() => undefined));

const submitSchema = z.object({
  applicationId: z.string().min(1),
  submissionUrl: z.string().trim().url("Enter a valid link to your repository or source archive (https://…)").max(500),
  demoUrl: optionalUrl,
  /** Hours spent, e.g. 4.5. Optional. */
  timeSpentHours: z
    .union([z.coerce.number().min(0.25, "Time spent must be at least 15 minutes.").max(200, "Time spent looks too high."), z.literal("").transform(() => undefined)])
    .optional(),
  submissionNote: z.string().trim().max(4000, "Keep notes under 4000 characters.").optional(),
  confirmOwnWork: z.literal(true, { message: "Confirm that this is your own work." }),
});

/** Candidate submits their assessment task. Can be resubmitted until it's reviewed or due. */
export async function submitTask(input: z.input<typeof submitSchema>) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) return { error: "Too many requests. Please try again in a minute." };

  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  const { applicationId, submissionUrl, demoUrl, timeSpentHours, submissionNote } = parsed.data;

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
    data: {
      submissionUrl,
      demoUrl: demoUrl ?? null,
      timeSpentMinutes: typeof timeSpentHours === "number" ? Math.round(timeSpentHours * 60) : null,
      submissionNote: submissionNote || null,
      submittedAt: new Date(),
    },
  });

  if (isFirstSubmission) await prisma.applicationEvent.create({ data: { applicationId, actorId: session.user.id, type: "task_submitted" } });
  if (isFirstSubmission) after(() => notifyTaskSubmitted(applicationId));

  revalidatePath("/applications");
  return { success: true };
}
