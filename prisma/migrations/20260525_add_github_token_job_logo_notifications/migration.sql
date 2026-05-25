-- Add githubToken to CandidateProfile
ALTER TABLE "CandidateProfile"
ADD COLUMN IF NOT EXISTS "githubToken" TEXT;

-- Add logoUrl to Job
ALTER TABLE "Job"
ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;

-- Create Notification table
CREATE TABLE IF NOT EXISTS "Notification" (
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

CREATE INDEX IF NOT EXISTS "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX IF NOT EXISTS "Notification_createdAt_idx" ON "Notification"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'Notification'
      AND constraint_name = 'Notification_userId_fkey'
  ) THEN
    ALTER TABLE "Notification"
      ADD CONSTRAINT "Notification_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
