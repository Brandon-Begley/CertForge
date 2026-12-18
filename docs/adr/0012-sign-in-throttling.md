# ADR-0012: Sign-in throttling per IP and per account

Status: Accepted (2026-12-17)

## Context
Better Auth rate-limits by client IP, which it reads from a request header (default `X-Forwarded-For`).
Next.js fills that header from the socket address **only when the client didn't send one**. A client that
reaches the app directly, without a reverse proxy, can therefore choose its own "IP" on every request and
dodge a per-IP limit. Behind a correctly configured proxy the header is trustworthy.

## Decision
- Per-IP limit: 5 sign-in or password-change attempts per minute (Better Auth). The header is configurable
  (`CERTFORGE_CLIENT_IP_HEADER`, for example `cf-connecting-ip`), and so are trusted proxies
  (`CERTFORGE_TRUSTED_PROXIES`).
- **Per-account limit that ignores the IP:** after 10 failed sign-ins for one username or email within 15
  minutes, further attempts for that account are refused until the window ends. A successful sign-in clears
  the counter (`apps/web/src/server/login-throttle.ts`, applied through Better Auth hooks).
- The default deployment binds the web port to 127.0.0.1, and the docs require a proxy that *sets* the
  header.
- Both limits are covered by E2E tests, including rotating forged `X-Forwarded-For` values.

## Consequences
+ Password guessing against a known account is bounded even when the IP header is untrustworthy.
− Someone who knows a username can keep that account locked out by failing repeatedly (a targeted denial
  of service). The owner can still sign in once the window passes, and an operator can use
  `pnpm admin:recover`. We accept this trade-off for a self-hosted, small-group app.
− Counters are in memory: they reset on restart and assume one web process, which is the default
  deployment.
