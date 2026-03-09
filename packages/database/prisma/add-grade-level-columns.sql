-- Add classType and description to grade_levels (run once if migrate deploy isn't used)
-- Run with: psql $DATABASE_URL -f prisma/add-grade-level-columns.sql
-- Or paste into your DB client.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ClassType') THEN
    CREATE TYPE "ClassType" AS ENUM ('GRADE_BASED', 'STREAM_BASED', 'CUSTOM');
  END IF;
END$$;

ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "classType" "ClassType" NOT NULL DEFAULT 'GRADE_BASED';
ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "description" TEXT;
