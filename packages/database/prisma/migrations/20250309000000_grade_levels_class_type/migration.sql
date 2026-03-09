-- CreateEnum
CREATE TYPE "ClassType" AS ENUM ('GRADE_BASED', 'STREAM_BASED', 'CUSTOM');

-- AlterTable
ALTER TABLE "grade_levels" ADD COLUMN "classType" "ClassType" NOT NULL DEFAULT 'GRADE_BASED';
ALTER TABLE "grade_levels" ADD COLUMN "description" TEXT;
