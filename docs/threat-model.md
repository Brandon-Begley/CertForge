# Threat model (Phase 1)

Scope: a self-hosted instance used by one person, a household or a small team. The assets are account
credentials, study data (private but low sensitivity) and, from Phase 4, notification credentials (webhook
URLs, bot tokens, SMTP passwords).

## Trust boundaries

Browser ⇄ reverse proxy ⇄ `web` ⇄ PostgreSQL ⇄ `worker`. The database has no host port. Uploaded pack
archives and (later) user-supplied URLs are untrusted input.

## Threats and mitigations

| Threat | Mitigation | Status |
|---|---|---|
| Taking over a fresh instance before the owner does | No default admin or password; setup closes once an admin exists (atomic check). By default the **first visitor** becomes admin, so a new instance should not be reachable by untrusted people until setup is done; the default 127.0.0.1 bind helps. Optional `CERTFORGE_SETUP_TOKEN` closes the race for exposed installs ([ADR-0008](adr/0008-setup-token.md)) | Implemented, E2E-tested (default path) |
| Password guessing | 5 attempts/min per IP plus 10 failures per 15 min per account ([ADR-0012](adr/0012-sign-in-throttling.md)); 12–128 character passwords; Better Auth scrypt hashing | Implemented, E2E-tested |
| Spoofed client IP | Configurable trusted header; per-account limit independent of IP; loopback bind by default | Implemented |
| Unwanted registrations | Registration closed by default; single-use, expiring, hashed invite tokens; Better Auth sign-up endpoint disabled | Implemented, E2E-tested |
| Learner reading another learner's data | Every query is scoped to the session user on the server; IDs from the client are always re-checked against the owner | Implemented, E2E-tested (isolation) |
| Privilege escalation | `role` and `banned` can't be set through the auth API; admin pages and actions call `requireRole("admin")` on the server, not just in the UI; the role is re-read from the database on each request; the last admin can't be demoted or banned | Implemented, E2E-tested (learner denied) |
| Suspended user keeps a session | Suspension deletes the user's sessions and a session-creation hook refuses new ones | Implemented |
| Malicious pack archive (zip bomb, path traversal, symlink, script content) | Streaming inflate with byte limits; path and extension allowlist; SVG/HTML rejected; unsafe Markdown rejected and re-sanitised on render; SHA-256 manifest | Implemented, unit- and E2E-tested |
| XSS | React escaping; nonce-based CSP with `strict-dynamic`; sanitised Markdown; no `dangerouslySetInnerHTML` on unsanitised input | Implemented |
| CSRF | Server Actions check origin; Better Auth checks `trustedOrigins`; cookies are `SameSite=Lax` and `Secure` over HTTPS | Implemented |
| Clickjacking | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | Implemented, E2E-tested |
| Secret disclosure in logs or errors | Structured logger redacts tokens, webhook URLs and credentials in URLs; generic error messages | Implemented, unit-tested |
| Notification credentials at rest | AES-256-GCM with a versioned key ID ([ADR-0007](adr/0007-secret-encryption.md)) | Crypto implemented and tested; no credentials stored until Phase 4 |
| SSRF through webhooks | Design in `docs/notification-providers.md` | Planned (Phase 4) |
| Telemetry or data leaving the instance | No telemetry (Next.js and Better Auth telemetry disabled); fonts self-hosted. The only outbound call is the pack catalog, made when an admin opens "Add a certification"; it sends no instance or user data and can be turned off | Implemented |
| Malicious or tampered catalog pack | Admin-only; HTTPS (loopback HTTP for tests only); no redirects; archive must be on the catalog's origin; size caps on index (1 MB) and archive (25 MB); SHA-256 must match the index; then full pack validation; manifest must match the entry; every attempt audited | Implemented, E2E-tested with a tampered entry |
| Lost admin access | `pnpm admin:recover` needs shell access; it has no web surface | Implemented, E2E-tested |

## Known gaps

- No 2FA or OIDC yet (planned).
- In-memory rate-limit counters assume a single web process.
- Containers haven't been run yet (see `docs/deployment.md`).
- There has been no independent security review.
