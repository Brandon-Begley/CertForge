-- CreateTable
CREATE TABLE "pack_lesson" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL,
    "reviewStatus" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "pack_lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_objective" (
    "lessonId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "lesson_objective_pkey" PRIMARY KEY ("lessonId","objectiveId")
);

-- CreateTable
CREATE TABLE "lesson_progress" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pack_question" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "reviewStatus" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "pack_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_objective" (
    "questionId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "question_objective_pkey" PRIMARY KEY ("questionId","objectiveId")
);

-- CreateTable
CREATE TABLE "question_attempt" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "response" JSONB NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pack_lesson_packRowId_key_key" ON "pack_lesson"("packRowId", "key");

-- CreateIndex
CREATE INDEX "lesson_objective_objectiveId_idx" ON "lesson_objective"("objectiveId");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_enrollmentId_lessonId_key" ON "lesson_progress"("enrollmentId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "pack_question_packRowId_key_key" ON "pack_question"("packRowId", "key");

-- CreateIndex
CREATE INDEX "question_objective_objectiveId_idx" ON "question_objective"("objectiveId");

-- CreateIndex
CREATE INDEX "question_attempt_enrollmentId_answeredAt_idx" ON "question_attempt"("enrollmentId", "answeredAt");

-- CreateIndex
CREATE INDEX "question_attempt_enrollmentId_questionId_idx" ON "question_attempt"("enrollmentId", "questionId");

-- AddForeignKey
ALTER TABLE "pack_lesson" ADD CONSTRAINT "pack_lesson_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_objective" ADD CONSTRAINT "lesson_objective_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "pack_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_objective" ADD CONSTRAINT "lesson_objective_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "objective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "pack_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_question" ADD CONSTRAINT "pack_question_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_objective" ADD CONSTRAINT "question_objective_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "pack_question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_objective" ADD CONSTRAINT "question_objective_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "objective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_attempt" ADD CONSTRAINT "question_attempt_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_attempt" ADD CONSTRAINT "question_attempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "pack_question"("id") ON DELETE CASCADE ON UPDATE CASCADE;
