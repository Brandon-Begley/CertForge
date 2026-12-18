-- CreateTable
CREATE TABLE "mock_exam" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "questionIds" TEXT[],
    "questionCount" INTEGER NOT NULL,
    "unseenCount" INTEGER NOT NULL,
    "timeLimitSec" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "score" DOUBLE PRECISION,
    "answered" INTEGER,
    "late" BOOLEAN NOT NULL DEFAULT false,
    "domainScores" JSONB,

    CONSTRAINT "mock_exam_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mock_exam_enrollmentId_submittedAt_idx" ON "mock_exam"("enrollmentId", "submittedAt");

-- AddForeignKey
ALTER TABLE "mock_exam" ADD CONSTRAINT "mock_exam_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

