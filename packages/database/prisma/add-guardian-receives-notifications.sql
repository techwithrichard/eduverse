-- Add receivesNotifications to guardian_students (run once if migration wasn't applied)
-- Run with your DB client (pgAdmin, TablePlus, Docker psql, etc.)

ALTER TABLE "guardian_students" ADD COLUMN IF NOT EXISTS "receivesNotifications" BOOLEAN NOT NULL DEFAULT true;
