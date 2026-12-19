-- AlterTable
ALTER TABLE "pack_resource" ADD COLUMN     "embedYoutubeId" TEXT;

-- AlterTable
ALTER TABLE "resource_progress" ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "video_watch" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "segments" INTEGER[],
    "durationSeconds" INTEGER NOT NULL,
    "secondsPlayed" INTEGER NOT NULL DEFAULT 0,
    "lastMinuteAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_watch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "video_watch_enrollmentId_resourceId_key" ON "video_watch"("enrollmentId", "resourceId");

-- AddForeignKey
ALTER TABLE "video_watch" ADD CONSTRAINT "video_watch_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "enrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_watch" ADD CONSTRAINT "video_watch_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "pack_resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

