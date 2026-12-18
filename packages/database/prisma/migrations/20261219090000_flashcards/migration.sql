-- AlterTable
ALTER TABLE "user_profile" ADD COLUMN     "newCardsPerDay" INTEGER NOT NULL DEFAULT 20;

-- CreateTable
CREATE TABLE "pack_flashcard" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "reviewStatus" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "tags" TEXT[],
    "sortOrder" INTEGER NOT NULL,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "pack_flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_objective" (
    "flashcardId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "flashcard_objective_pkey" PRIMARY KEY ("flashcardId","objectiveId")
);

-- CreateTable
CREATE TABLE "personal_flashcard" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personal_flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_state" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "packCardId" TEXT,
    "personalCardId" TEXT,
    "card" JSONB NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "reps" INTEGER NOT NULL,
    "lapses" INTEGER NOT NULL,
    "lastReviewAt" TIMESTAMP(3),
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcard_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_review" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "stateId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "elapsedDays" DOUBLE PRECISION NOT NULL,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcard_review_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pack_flashcard_packRowId_key_key" ON "pack_flashcard"("packRowId", "key");

-- CreateIndex
CREATE INDEX "flashcard_objective_objectiveId_idx" ON "flashcard_objective"("objectiveId");

-- CreateIndex
CREATE INDEX "personal_flashcard_enrollmentId_idx" ON "personal_flashcard"("enrollmentId");

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_state_personalCardId_key" ON "flashcard_state"("personalCardId");

-- CreateIndex
CREATE INDEX "flashcard_state_enrollmentId_dueAt_idx" ON "flashcard_state"("enrollmentId", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_state_enrollmentId_packCardId_key" ON "flashcard_state"("enrollmentId", "packCardId");

-- CreateIndex
CREATE INDEX "flashcard_review_enrollmentId_reviewedAt_idx" ON "flashcard_review"("enrollmentId", "reviewedAt");

-- AddForeignKey
ALTER TABLE "pack_flashcard" ADD CONSTRAINT "pack_flashcard_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_objective" ADD CONSTRAINT "flashcard_objective_flashcardId_fkey" FOREIGN KEY ("flashcardId") REFERENCES "pack_flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_objective" ADD CONSTRAINT "flashcard_objective_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "objective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_flashcard" ADD CONSTRAINT "personal_flashcard_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_flashcard" ADD CONSTRAINT "personal_flashcard_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "objective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_state" ADD CONSTRAINT "flashcard_state_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_state" ADD CONSTRAINT "flashcard_state_packCardId_fkey" FOREIGN KEY ("packCardId") REFERENCES "pack_flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_state" ADD CONSTRAINT "flashcard_state_personalCardId_fkey" FOREIGN KEY ("personalCardId") REFERENCES "personal_flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_review" ADD CONSTRAINT "flashcard_review_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_review" ADD CONSTRAINT "flashcard_review_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "flashcard_state"("id") ON DELETE CASCADE ON UPDATE CASCADE;

