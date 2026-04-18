-- Add enum value for JobStatus
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'JobStatus' AND e.enumlabel = 'expired'
  ) THEN
    ALTER TYPE "JobStatus" ADD VALUE 'expired';
  END IF;
END $$;

-- Add indexes
CREATE INDEX IF NOT EXISTS "Application_jobId_idx" ON "Application"("jobId");
CREATE INDEX IF NOT EXISTS "Application_userId_idx" ON "Application"("userId");
CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role");
