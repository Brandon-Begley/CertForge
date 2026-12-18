# ADR-0005: Certification packs are declarative data validated by Zod-generated schemas

Status: Accepted (2026-12-17)

## Context
Community packs will come from untrusted sources. Executable plugins would require sandboxing.

## Decision
A pack is a directory or `.zip` of JSON, Markdown and static assets. Zod schemas in `packages/schemas` are
the single source of truth; JSON Schema files in `docs/schemas/` are generated from them (`pnpm packs:schemas`)
for editors and third-party tooling. Validation also checks referential integrity (every item maps to an
existing objective), uniqueness of IDs, SHA-256 hashes declared in the manifest, size limits, file types,
path traversal and Markdown sanitization. Labs reference built-in lab *types* by name with parameters; packs
never ship code.

## Consequences
+ Safe to import community packs; contributors need no TypeScript knowledge.
− New interactive behaviour requires a new built-in lab type in the app, reviewed like any code change.
