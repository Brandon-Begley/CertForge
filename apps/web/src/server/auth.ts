import "server-only";
import { getDb } from "@certforge/database";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { env } from "./env";
import { accountKey, clearFailures, isLockedOut, recordFailure } from "./login-throttle";

const SIGN_IN_PATHS = new Set(["/sign-in/email", "/sign-in/username"]);

function createAuth() {
  const e = env();
  const db = getDb();
  return betterAuth({
    appName: "CertForge",
    baseURL: e.CERTFORGE_URL,
    secret: e.BETTER_AUTH_SECRET,
    trustedOrigins: e.trustedOrigins,
    database: prismaAdapter(db, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      // Accounts are created by CertForge (setup wizard, invites, admins) — see server/users.ts.
      disableSignUp: true,
    },
    // Sign-up endpoints are disabled entirely; CertForge enforces the registration policy itself.
    disabledPaths: ["/sign-up/email", "/delete-user"],
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "user", input: false },
        banned: { type: "boolean", required: false, defaultValue: false, input: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-in/username": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
      },
    },
    advanced: {
      // Client IP for rate limiting comes from a header your reverse proxy sets (docs/deployment.md).
      ipAddress: { ipAddressHeaders: [e.CERTFORGE_CLIENT_IP_HEADER], ...(e.trustedProxies.length ? { trustedProxies: e.trustedProxies } : {}) },
      useSecureCookies: e.secureCookies,
      cookiePrefix: "certforge",
    },
    telemetry: { enabled: false },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!SIGN_IN_PATHS.has(ctx.path)) return;
        const key = accountKey(ctx.body);
        if (key && isLockedOut(key)) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Too many failed sign-in attempts for this account. Try again later." });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (!SIGN_IN_PATHS.has(ctx.path)) return;
        const key = accountKey(ctx.body);
        if (!key) return;
        const returned = ctx.context.returned;
        if (isAPIError(returned)) {
          if (returned.statusCode === 401 || returned.statusCode === 403) recordFailure(key);
        } else {
          clearFailures(key);
        }
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Banned users cannot start sessions.
          before: async (session) => {
            const user = await db.user.findUnique({ where: { id: session.userId }, select: { banned: true } });
            if (!user || user.banned) return false;
          },
        },
      },
    },
    plugins: [username({ minUsernameLength: 3, maxUsernameLength: 32 }), nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __certforgeAuth?: Auth };

export function getAuth(): Auth {
  if (!g.__certforgeAuth) g.__certforgeAuth = createAuth();
  return g.__certforgeAuth;
}
