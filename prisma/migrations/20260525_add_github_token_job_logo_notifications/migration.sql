-- Add githubToken to CandidateProfile
ALTER TABLE "CandidateProfile"
ADD COLUMN "githubToken" TEXT;

-- Add logoUrl to Job
ALTER TABLE "Job"
ADD COLUMN "logoUrl" TEXT;

-- Create Notification table
CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" VARCHAR(50) NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "jobId" TEXT,
  "jobTitle" TEXT,
  "company" TEXT,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
