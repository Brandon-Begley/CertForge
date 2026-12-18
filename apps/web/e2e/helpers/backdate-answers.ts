/**
 * Test helper (E2E only): spread one user's practice answers over the last six days, so charts that
 * need more than one day of evidence can be checked. Usage: tsx backdate-answers.ts <username>
 */
import { createPrismaClient } from "@certforge/database";

const username = process.argv[2];
if (!username || !process.env.DATABASE_URL?.includes("certforge_e2e")) {
  console.error("Refusing: needs a username and the E2E database.");
  process.exit(1);
}
const db = createPrismaClient();
const n = await db.$executeRawUnsafe(
  `UPDATE question_attempt qa SET "answeredAt" = qa."answeredAt" - make_interval(days => s.n)
     FROM (SELECT a.id, ((row_number() OVER (ORDER BY a."answeredAt")) % 6)::int AS n
             FROM question_attempt a JOIN enrollment e ON e.id = a."enrollmentId" JOIN "user" u ON u.id = e."userId"
            WHERE u.username = $1) s
    WHERE qa.id = s.id`,
  username,
);
console.log(`backdated ${n}`);
await db.$disconnect();
