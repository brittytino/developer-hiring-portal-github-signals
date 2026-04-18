-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('draft', 'review', 'live', 'closed');

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "status" "JobStatus" NOT NULL DEFAULT 'live',
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "expiresAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "JobAuditLog" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "fromStatus" "JobStatus",
    "toStatus" "JobStatus",
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobAuditLog_pkey" PRIMARY KEY ("id")
);

-- Backfill status timestamps for existing jobs
UPDATE "Job" SET "status" = 'closed' WHERE "isActive" = false;
UPDATE "Job" SET "status" = 'live' WHERE "isActive" = true AND "status" = 'live';
UPDATE "Job" SET "publishedAt" = "createdAt" WHERE "isActive" = true AND "publishedAt" IS NULL;
UPDATE "Job" SET "closedAt" = "updatedAt" WHERE "isActive" = false AND "closedAt" IS NULL;

-- CreateIndex
CREATE INDEX "Job_status_idx" ON "Job"("status");

-- CreateIndex
CREATE INDEX "Job_expiresAt_idx" ON "Job"("expiresAt");

-- CreateIndex
CREATE INDEX "JobAuditLog_jobId_createdAt_idx" ON "JobAuditLog"("jobId", "createdAt");

-- AddForeignKey
ALTER TABLE "JobAuditLog" ADD CONSTRAINT "JobAuditLog_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobAuditLog" ADD CONSTRAINT "JobAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
