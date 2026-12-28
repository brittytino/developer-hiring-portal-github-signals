import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function expireJobsIfNeeded() {
  const now = new Date();

  await prisma.job.updateMany({
    where: {
      expiresAt: { lt: now },
      status: { notIn: ["expired", "closed"] },
    },
    data: {
      status: "expired",
      isActive: false,
      closedAt: now,
    },
  });
}

/** Jobs anyone can see and apply to right now. */
export function liveJobsWhere(now: Date = new Date()): Prisma.JobWhereInput {
  return { isActive: true, status: "live", AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }] };
}
