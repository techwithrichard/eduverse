-- CreateTable
CREATE TABLE "streams" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "streams_pkey" PRIMARY KEY ("id")
);

-- Add streamId to sections
ALTER TABLE "sections" ADD COLUMN "streamId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "streams_branchId_name_key" ON "streams"("branchId", "name");

-- AddForeignKey
ALTER TABLE "streams" ADD CONSTRAINT "streams_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_streamId_fkey" FOREIGN KEY ("streamId") REFERENCES "streams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
