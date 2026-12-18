import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

export type Db = InstanceType<typeof PrismaClient>;

const globalForPrisma = globalThis as unknown as { __certforgePrisma?: Db };

export function createPrismaClient(connectionString = process.env.DATABASE_URL): Db {
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/** Process-wide client (reused across Next.js hot reloads in development). */
export function getDb(): Db {
  if (!globalForPrisma.__certforgePrisma) globalForPrisma.__certforgePrisma = createPrismaClient();
  return globalForPrisma.__certforgePrisma;
}
