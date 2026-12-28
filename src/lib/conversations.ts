import { prisma } from "@/lib/db";
import { accessibleJobsWhere, getJobAccess, ownedOrManagedJobsWhere } from "@/lib/job-access";
import type { Prisma } from "@prisma/client";

export type Viewer = { id: string; role?: string | null };
export type Side = "candidate" | "team";

/** Which side of an application the viewer is on, or null when they have no part in it. */
export async function applicationSide(applicationId: string, viewer: Viewer) {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true, userId: true, jobId: true, status: true, offerResponse: true,
      user: { select: { id: true, name: true, image: true, slug: true } },
      job: { select: { title: true, company: true, slug: true, logoUrl: true, postedById: true, managers: { select: { userId: true } } } },
    },
  });
  if (!app) return null;
  if (app.userId === viewer.id) return { app, side: "candidate" as Side };
  const access = await getJobAccess(app.jobId, viewer);
  return access.canManageApplicants ? { app, side: "team" as Side } : null;
}

/** Applications whose messages and interviews belong in the viewer's own inbox. Admins see their own roles here, not everyone's. */
export function myApplicationsWhere(viewer: Viewer): Prisma.ApplicationWhereInput {
  return viewer.role === "hr" || viewer.role === "admin" ? { job: ownedOrManagedJobsWhere(viewer.id) } : { userId: viewer.id };
}

/** All applicants the viewer may manage (admins: everyone). */
export const manageableApplicationsWhere = (viewer: Viewer): Prisma.ApplicationWhereInput => ({ job: accessibleJobsWhere(viewer) });

/** Messages from the other side that this viewer hasn't opened. */
export function unreadWhere(viewer: Viewer): Prisma.MessageWhereInput {
  const team = viewer.role === "hr" || viewer.role === "admin";
  return team
    ? { readAt: null, application: myApplicationsWhere(viewer), sender: { role: "candidate" } }
    : { readAt: null, application: { userId: viewer.id }, senderId: { not: viewer.id } };
}

/** In-app notification for everyone on the other side. */
export async function notifySide(
  found: NonNullable<Awaited<ReturnType<typeof applicationSide>>>, to: Side, n: { type: string; title: string; message: string }
) {
  const { app } = found;
  const recipients = to === "candidate" ? [app.userId] : [...new Set([app.job.postedById, ...app.job.managers.map((m) => m.userId)])];
  try {
    await prisma.notification.createMany({
      data: recipients.map((userId) => ({ userId, ...n, jobId: app.jobId, jobTitle: app.job.title, company: app.job.company })),
    });
  } catch (error) {
    console.error("[conversations] notification failed:", error);
  }
}
