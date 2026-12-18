import { existsSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// Local development: use the repository-root .env (containers receive real environment variables).
const repoRoot = path.join(import.meta.dirname, "../../");
if (existsSync(path.join(repoRoot, ".env"))) loadEnvConfig(repoRoot, process.env.NODE_ENV !== "production");

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: repoRoot,
  poweredByHeader: false,
  // Project guidance lives in the root CLAUDE.md; do not generate apps/web/AGENTS.md.
  agentRules: false,
  reactStrictMode: true,
  transpilePackages: [
    "@certforge/core",
    "@certforge/database",
    "@certforge/schemas",
    "@certforge/certification-engine",
    "@certforge/readiness-engine",
  ],
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: "26mb" }, // pack archive uploads (engine limit is 25 MiB)
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default config;
