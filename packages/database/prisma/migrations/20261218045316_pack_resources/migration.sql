-- CreateTable
CREATE TABLE "pack_resource" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "cost" TEXT NOT NULL,
    "difficulty" TEXT,
    "estimatedMinutes" INTEGER,
    "notes" TEXT,
    "verifiedAt" DATE NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "pack_resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_objective" (
    "resourceId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "resource_objective_pkey" PRIMARY KEY ("resourceId","objectiveId")
);

-- CreateTable
CREATE TABLE "resource_progress" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pack_resource_packRowId_key_key" ON "pack_resource"("packRowId", "key");

-- CreateIndex
CREATE INDEX "resource_objective_objectiveId_idx" ON "resource_objective"("objectiveId");

-- CreateIndex
CREATE UNIQUE INDEX "resource_progress_enrollmentId_resourceId_key" ON "resource_progress"("enrollmentId", "resourceId");

-- AddForeignKey
ALTER TABLE "pack_resource" ADD CONSTRAINT "pack_resource_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_objective" ADD CONSTRAINT "resource_objective_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "pack_resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_objective" ADD CONSTRAINT "resource_objective_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "objective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_progress" ADD CONSTRAINT "resource_progress_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_progress" ADD CONSTRAINT "resource_progress_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "pack_resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
