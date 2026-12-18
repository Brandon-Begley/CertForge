# ADR-0002: Better Auth instead of Auth.js

Status: Accepted (2026-12-17)

## Context
The brief suggested Auth.js "or another mature, self-hostable authentication solution". As of December 2026
the `next-auth` `latest` tag is still v4 and v5 has remained in beta (`5.0.0-beta.32`). In 2025 the Auth.js
project announced it is maintained by the Better Auth team, who recommend Better Auth for new projects.
CertForge needs credentials login (Auth.js v4/v5 discourages this and does not manage password hashing),
username login, admin user management, rate limiting, optional OIDC and future 2FA.

## Decision
Use Better Auth (1.7.x) with the Prisma adapter and the `username` and `nextCookies` plugins. Its
sign-up endpoint is disabled. CertForge creates accounts itself (setup wizard, invitations, open
registration, admin-created), which enforces the registration policy on the server, and hashes passwords
with Better Auth's own hasher.

The `admin` plugin is **not** used (revised 2026-12-17). It brings impersonation and a large admin API
surface we don't need. Roles (`user.role`) and suspension (`user.banned`) are CertForge fields
(`input: false`, so users can't set them). Admin actions are CertForge server actions that check the role
on every call and write to the audit log. A `session.create` database hook refuses sessions for
suspended users.

Planned: `genericOAuth` for OIDC providers (Authentik, Keycloak, Authelia, Zitadel) and `twoFactor`.

## Consequences
+ Password hashing, sessions, rate limiting and account management come from one maintained library.
+ Database-backed sessions can be revoked by admins.
− Its tables (`user`, `session`, `account`, `verification`) follow Better Auth's naming; we map them in Prisma.
− Library-specific API; auth calls are wrapped in `apps/web/src/server/auth*.ts` to limit the blast radius.
