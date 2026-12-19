-- CreateTable
CREATE TABLE "lab" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "labType" TEXT NOT NULL,
    "objectiveKeys" TEXT[],
    "difficulty" INTEGER NOT NULL,
    "instructions" TEXT,
    "params" JSONB NOT NULL,
    "reviewStatus" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "lab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_round" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "labId" TEXT NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "seconds" INTEGER NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_round_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lab_packRowId_key_key" ON "lab"("packRowId", "key");

-- CreateIndex
CREATE INDEX "lab_round_enrollmentId_finishedAt_idx" ON "lab_round"("enrollmentId", "finishedAt");

-- CreateIndex
CREATE INDEX "lab_round_labId_idx" ON "lab_round"("labId");

-- AddForeignKey
ALTER TABLE "lab" ADD CONSTRAINT "lab_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_round" ADD CONSTRAINT "lab_round_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_round" ADD CONSTRAINT "lab_round_labId_fkey" FOREIGN KEY ("labId") REFERENCES "lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

