import { prisma } from "@/lib/db";

export async function expireJobsIfNeeded() {
  const now = new Date();

  await prisma.job.updateMany({
    where: {
      expiresAt: { lt: now },
      status: { not: "expired" },
    },
    data: {
      status: "expired",
      isActive: false,
      closedAt: now,
    },
  });
}