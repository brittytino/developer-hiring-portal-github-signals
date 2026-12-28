import { alertMatchesJob } from "@/lib/alert-match";
import { prisma } from "@/lib/db";

export { alertMatchesJob };

/** Call when a role goes live for the first time. One notification per person, however many of their alerts match. */
export async function notifyJobAlerts(jobId: string) {
  try {
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.status !== "live") return;
    const alerts = await prisma.jobAlert.findMany({ where: { isActive: true, user: { role: "candidate", applications: { none: { jobId } } } }, orderBy: { createdAt: "asc" } });
    const byUser = new Map<string, string>();
    for (const a of alerts) if (!byUser.has(a.userId) && alertMatchesJob(a, job)) byUser.set(a.userId, a.name);
    if (!byUser.size) return;
    await prisma.notification.createMany({
      data: [...byUser].map(([userId, name]) => ({
        userId, type: "job_alert", title: `New role: ${job.title}`, message: `${job.company} is hiring. It matches your alert "${name}".`,
        jobId: job.id, jobTitle: job.title, company: job.company,
      })),
    });
  } catch (error) {
    console.error("[job-alerts] failed:", error);
  }
}
