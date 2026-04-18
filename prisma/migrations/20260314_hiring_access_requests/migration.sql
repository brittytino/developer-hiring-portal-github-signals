-- Create enum for hiring access request lifecycle
CREATE TYPE "HiringAccessStatus" AS ENUM ('pending', 'approved', 'rejected');

-- Create table for manual hiring-team verification requests
CREATE TABLE "HiringAccessRequest" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "workEmail" TEXT NOT NULL,
  "companyWebsite" TEXT,
  "linkedinUrl" TEXT,
  "reason" TEXT NOT NULL,
  "status" "HiringAccessStatus" NOT NULL DEFAULT 'pending',
  "adminNotes" TEXT,
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HiringAccessRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HiringAccessRequest_userId_key" ON "HiringAccessRequest"("userId");
CREATE INDEX "HiringAccessRequest_status_idx" ON "HiringAccessRequest"("status");
CREATE INDEX "HiringAccessRequest_createdAt_idx" ON "HiringAccessRequest"("createdAt");

ALTER TABLE "HiringAccessRequest"
  ADD CONSTRAINT "HiringAccessRequest_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HiringAccessRequest"
  ADD CONSTRAINT "HiringAccessRequest_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
