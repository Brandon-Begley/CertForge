import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/src/**/*.test.ts", "apps/*/src/**/*.test.ts", "tests/**/*.test.ts"],
    exclude: ["**/node_modules/**", "apps/web/e2e/**"],
    // Integration tests start an embedded PostgreSQL; give them time.
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
