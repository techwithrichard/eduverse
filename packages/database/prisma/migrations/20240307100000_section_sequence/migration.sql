-- AddSectionSequence: display order within grade for drag-drop reorder
ALTER TABLE "sections" ADD COLUMN IF NOT EXISTS "sequence" INTEGER NOT NULL DEFAULT 0;
