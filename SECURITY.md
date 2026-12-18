# Security policy

## Reporting a vulnerability

Please **don't** open a public issue. Once the repository is published, use GitHub's private vulnerability
reporting ("Report a vulnerability" on the Security tab). *A dedicated contact address is still to be
decided by the project owner.*

Include the version or commit, the steps to reproduce and the impact. Expect an acknowledgement within 7
days. Coordinated disclosure is preferred, and reporters are credited unless they ask not to be.

## Supported versions

Only the latest release receives security fixes while the project is pre-1.0.

## Scope notes

- Deployment hardening that CertForge relies on (HTTPS proxy, the proxy setting the client IP header, the
  database not being published) is described in `docs/deployment.md`. Reports about deployments that
  ignore it are still welcome if the defaults or docs could be safer.
- The current threat model is in `docs/threat-model.md`.
