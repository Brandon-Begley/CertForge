-- CreateTable
CREATE TABLE "glossary_term" (
    "id" TEXT NOT NULL,
    "packRowId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "aliases" TEXT[],
    "definition" TEXT NOT NULL,
    "objectiveKeys" TEXT[],
    "reviewStatus" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "glossary_term_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "glossary_term_packRowId_term_idx" ON "glossary_term"("packRowId", "term");

-- CreateIndex
CREATE UNIQUE INDEX "glossary_term_packRowId_key_key" ON "glossary_term"("packRowId", "key");

-- AddForeignKey
ALTER TABLE "glossary_term" ADD CONSTRAINT "glossary_term_packRowId_fkey" FOREIGN KEY ("packRowId") REFERENCES "certification_pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

