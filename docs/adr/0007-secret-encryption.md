# ADR-0007: Encrypting integration secrets at rest

Status: Accepted (2026-12-17)

## Decision
Sensitive configuration (webhook URLs, bot/app tokens, SMTP passwords, OIDC client secrets, push
subscription keys) is encrypted with AES-256-GCM (random 12-byte IV, 16-byte tag, key id prefix:
`v1:<keyId>:<iv>:<tag>:<ciphertext>` base64url). The 32-byte key comes from `CERTFORGE_ENCRYPTION_KEY`
(base64) or, if unset, from `${CERTFORGE_DATA_DIR}/secrets/encryption.key`, generated with mode 0600 on first
start. The key id (first 8 hex chars of SHA-256 of the key) enables future rotation.

## Consequences
+ A database dump alone does not reveal integration credentials.
− Losing the key makes stored integration secrets unrecoverable (users re-enter them). Backups must
  include the key file, stored separately from database dumps where possible. Documented in `docs/backup-restore.md`.
