-- Store a server-side copy of resume PDFs so previews work even if external delivery is blocked.
CREATE TABLE "ResumeBlob" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "data" BYTEA NOT NULL,
  "contentType" TEXT NOT NULL DEFAULT 'application/pdf',
  "fileName" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResumeBlob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ResumeBlob_userId_key" ON "ResumeBlob"("userId");

ALTER TABLE "ResumeBlob"
ADD CONSTRAINT "ResumeBlob_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
