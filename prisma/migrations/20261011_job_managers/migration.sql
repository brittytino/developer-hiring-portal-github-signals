-- CreateTable
CREATE TABLE "JobManager" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobManager_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "JobManager_userId_idx" ON "JobManager"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "JobManager_jobId_userId_key" ON "JobManager"("jobId", "userId");

-- AddForeignKey
ALTER TABLE "JobManager" ADD CONSTRAINT "JobManager_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobManager" ADD CONSTRAINT "JobManager_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobManager" ADD CONSTRAINT "JobManager_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

