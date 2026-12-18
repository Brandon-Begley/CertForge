# Contributing

Thanks for helping. Please read [CLAUDE.md](CLAUDE.md) for the project rules; they apply to human
contributors too. The short version is below.

## Ground rules

- **Honesty over polish.** Don't add fake statistics, placeholder dashboards or buttons that do nothing.
  If something is only scaffolded, say so in `ROADMAP.md`.
- **Content integrity.** Never submit exam dumps, leaked questions, or material copied from commercial
  courses or question banks. Write original questions. Link to resources instead of copying them, and
  record the date you checked each link (`verifiedAt`). Mark content `reviewed` only when a named person
  actually reviewed it.
- **Security.** Check authorisation on the server for every action. Keep secrets out of logs and responses.
  Report vulnerabilities privately (see `SECURITY.md`), not in issues.

## Workflow

1. Open an issue first for anything bigger than a small fix.
2. Branch from `main`. Keep changes focused.
3. Run `pnpm typecheck && pnpm test && pnpm packs:validate`. For UI or auth changes, also run
   `pnpm --filter @certforge/web build && pnpm test:e2e`.
4. Schema change: `pnpm db:migrate --name <change>`, then `pnpm db:generate`, and commit the migration.
5. Pack format change: run `pnpm packs:schemas` and update `docs/certification-pack-spec.md`.
6. Sign off your commits (`git commit -s`). This is the Developer Certificate of Origin
   (https://developercertificate.org): it certifies you have the right to submit the work under the
   project's licences. No separate contributor agreement is needed.

## Content contributions

Fixing an objective title, adding a verified resource or writing original questions all go in the pack
folder under `certification-packs/`. Run `pnpm packs:hash <dir>` and `pnpm packs:validate` before opening
a pull request. Include your source (for example, the vendor document and version) in the description.
