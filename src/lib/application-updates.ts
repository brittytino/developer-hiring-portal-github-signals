// Server-only: candidate-facing side effects of application changes (in-app notification +
// email). Deliberately NOT a "use server" module, so it can't be invoked from the browser —
// callers must do their own authorization first (see updateApplicationStatus / applyToJob).
import type { ApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { applicationStatusEmail, sendEmail } from "@/lib/email";

const IN_APP: Partial<Record<ApplicationStatus, { type: string; title: string; message: (job: string, company: string) => string }>> = {
  reviewing: {
    type: "hiring_update",
    title: "Application Under Review",
    message: (job) => `Your application for ${job} is now under review by the hiring team.`,
  },
  interview: {
    type: "interview",
    title: "Interview Scheduled",
    message: (_job, company) =>
      `You have been shortlisted for an interview at ${company}. Check your email for more details.`,
  },
  offer: {
    type: "selected",
    title: "Congratulations! Offer Received",
    message: (_job, company) =>
      `You have received an offer from ${company}! Review the details in your applications.`,
  },
  rejected: {
    type: "rejected",
    title: "Application Status Updated",
    message: (job, company) => `Your application for ${job} at ${company} has been reviewed.`,
  },
};

async function loadApplication(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      userId: true,
      jobId: true,
      user: { select: { name: true, email: true } },
      job: { select: { title: true, company: true, slug: true } },
    },
  });
}

async function emailCandidate(
  app: NonNullable<Awaited<ReturnType<typeof loadApplication>>>,
  status: ApplicationStatus
) {
  if (!app.user.email) return;
  const { subject, html, text } = applicationStatusEmail({
    candidateName: app.user.name,
    jobTitle: app.job.title,
    company: app.job.company,
    jobSlug: app.job.slug,
    status,
  });
  await sendEmail({ to: app.user.email, subject, html, text });
}

/** Call after an application's status changed: notifies the candidate in-app and by email. */
export async function notifyApplicationStatusChange(
  applicationId: string,
  status: ApplicationStatus
) {
  try {
    const app = await loadApplication(applicationId);
    if (!app) return;

    const inApp = IN_APP[status];
    if (inApp) {
      await prisma.notification.create({
        data: {
          userId: app.userId,
          type: inApp.type,
          title: inApp.title,
          message: inApp.message(app.job.title, app.job.company),
          jobId: app.jobId,
          jobTitle: app.job.title,
          company: app.job.company,
          isRead: false,
        },
      });
    }

    await emailCandidate(app, status);
  } catch (error) {
    console.error("[application-updates] status notification failed:", error);
  }
}

/** Call after a candidate applies: sends the "application received" email. */
export async function notifyApplicationReceived(applicationId: string) {
  try {
    const app = await loadApplication(applicationId);
    if (app) await emailCandidate(app, "applied");
  } catch (error) {
    console.error("[application-updates] application-received email failed:", error);
  }
}
