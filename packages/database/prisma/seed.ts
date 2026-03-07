/**
 * Seed script - placeholder. Full seed (1 institution, 2 branches, etc.) in Phase 2.
 * Run: pnpm db:seed (from repo root) or from packages/database: npx tsx prisma/seed.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seed placeholder. Add full seed data in Database phase.");
  try {
    const count = await prisma.institution.count();
    console.log("Institutions in DB:", count);
  } catch (e: unknown) {
    const msg = String((e as Error)?.message ?? e);
    if (msg.includes("Authentication failed") || msg.includes("ECONNREFUSED") || msg.includes("P1001")) {
      console.warn("Database not available (start Docker and run db:push first). Skipping seed.");
      process.exit(0);
    }
    throw e;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
