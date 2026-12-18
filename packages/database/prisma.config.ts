import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Load the repository-root .env for local development; containers pass real environment variables.
const rootEnv = resolve(import.meta.dirname, "../../.env");
if (existsSync(rootEnv)) config({ path: rootEnv, quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // `prisma generate` does not need a database; migrate commands do.
    url: process.env.DATABASE_URL ?? "postgresql://unset:unset@localhost:5432/unset",
  },
});
