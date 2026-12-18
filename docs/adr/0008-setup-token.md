# ADR-0008: First-run setup

Status: Accepted (2026-12-17), revised 2026-12-17 at the owner's request

## Context
"No default administrator password" plus a web-based setup page creates a race: whoever loads the page first
could become admin, which matters if the instance is reachable by others during install.

The first version required a random token printed to the server log. The owner found that too awkward for
the people who will self-host this ("how is someone else supposed to get their setup token?") and asked for
a plain username-and-password first run.

## Decision
- By default `/setup` asks for a username, password and confirmation (email optional). Whoever completes it
  first becomes the administrator.
- Optional: if `CERTFORGE_SETUP_TOKEN` (16+ characters) is set in `.env`, `/setup` also asks for it, compared
  in constant time. No random token is generated or logged any more.
- The admin is created inside a transaction that re-checks that no admin exists; setup is then marked
  complete and never offered again. The endpoint is rate limited.
- Registration starts as invite-only.
- An account created without an email gets a placeholder in the reserved `.invalid` domain (the auth schema
  needs a unique email); the UI shows "No email".

## Consequences
+ First run is just "pick a username and password". No default credentials.
− The race is back for the window between `docker compose up` and finishing setup. Mitigations: the default
  deployment binds to 127.0.0.1, the docs say to finish setup before exposing the instance, and the token
  remains available for installs that are exposed from the start.
