/**
 * Adds missing columns: guardian_students.receivesNotifications, grade_levels.classType & description.
 * Run: npx dotenv -e ../../.env -- tsx prisma/add-missing-columns.ts (from packages/database)
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Add receivesNotifications to guardian_students (safe if column exists)
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "guardian_students" ADD COLUMN IF NOT EXISTS "receivesNotifications" BOOLEAN NOT NULL DEFAULT true;
    `);
    console.log("guardian_students.receivesNotifications: ok");
  } catch (e) {
    console.warn("guardian_students.receivesNotifications:", (e as Error).message);
  }

  // Add classType and description to grade_levels (requires ClassType enum)
  try {
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ClassType') THEN
          CREATE TYPE "ClassType" AS ENUM ('GRADE_BASED', 'STREAM_BASED', 'CUSTOM');
        END IF;
      END $$;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "classType" "ClassType" NOT NULL DEFAULT 'GRADE_BASED';
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "description" TEXT;
    `);
    console.log("grade_levels.classType & description: ok");
  } catch (e) {
    console.warn("grade_levels:", (e as Error).message);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
