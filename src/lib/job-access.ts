import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

type Viewer = { id: string; role?: string | null };

/**
 * Jobs a hiring user can work with: jobs they posted plus jobs they were added to as a
 * manager. Admins can access every job. Use for listing jobs and scoping applicants.
 */
export function accessibleJobsWhere(viewer: Viewer): Prisma.JobWhereInput {
  if (viewer.role === "admin") return {};
  return ownedOrManagedJobsWhere(viewer.id);
}

/** Jobs the user posted or manages, without the admin "see everything" shortcut. */
export function ownedOrManagedJobsWhere(userId: string): Prisma.JobWhereInput {
  return {
    OR: [{ postedById: userId }, { managers: { some: { userId } } }],
  };
}

export type JobAccess = {
  isOwner: boolean;
  isAdmin: boolean;
  isManager: boolean;
  /** View the job's applicants, their profiles and resumes; change application status; export. */
  canManageApplicants: boolean;
  /** Edit job details, change job status, delete the job, and assign managers. */
  canEditJob: boolean;
};

const NO_ACCESS: JobAccess = {
  isOwner: false,
  isAdmin: false,
  isManager: false,
  canManageApplicants: false,
  canEditJob: false,
};

export async function getJobAccess(
  jobId: string,
  viewer: Viewer | null | undefined
): Promise<JobAccess> {
  if (!viewer?.id || (viewer.role !== "hr" && viewer.role !== "admin")) return NO_ACCESS;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      postedById: true,
      managers: { where: { userId: viewer.id }, select: { id: true } },
    },
  });
  if (!job) return NO_ACCESS;

  const isAdmin = viewer.role === "admin";
  const isOwner = job.postedById === viewer.id;
  const isManager = job.managers.length > 0;

  return {
    isOwner,
    isAdmin,
    isManager,
    canManageApplicants: isAdmin || isOwner || isManager,
    canEditJob: isAdmin || isOwner,
  };
}
