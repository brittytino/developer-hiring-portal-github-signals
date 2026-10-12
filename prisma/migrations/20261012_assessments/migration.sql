-- Assessment briefs (reusable take-home tasks) + structured submissions and rubric scores.
-- Additive only. Assessment.id and updatedAt have DB defaults so rows can be inserted with plain SQL.

-- AlterTable
ALTER TABLE "ApplicationTask" ADD COLUMN     "assessmentId" TEXT,
ADD COLUMN     "demoUrl" TEXT,
ADD COLUMN     "scores" JSONB,
ADD COLUMN     "timeSpentMinutes" INTEGER,
ADD COLUMN     "totalScore" INTEGER;

-- CreateTable
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "title" TEXT NOT NULL,
    "role" TEXT,
    "experience" TEXT,
    "timeEstimate" TEXT,
    "compensation" TEXT,
    "problem" TEXT NOT NULL,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "rubric" JSONB NOT NULL DEFAULT '[]',
    "passThreshold" INTEGER NOT NULL DEFAULT 70,
    "submissionWindowDays" INTEGER NOT NULL DEFAULT 3,
    "insight" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "jobId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Assessment_jobId_idx" ON "Assessment"("jobId");

-- AddForeignKey
ALTER TABLE "ApplicationTask" ADD CONSTRAINT "ApplicationTask_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

