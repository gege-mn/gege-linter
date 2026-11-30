# gege-linter

`@gege-mn/gege-linter` (bin: `gege-linter`) — lints traditional Mongolian
script (Mongol bichig) text for incorrect or legacy Unicode usage. Public API
is whatever `src/index.ts` exports; the CLI is done, and `runCli` is exported
for tests.

<!-- Maintainer note: block-level HTML comments are stripped before this file
     reaches Claude's context. Keep this file near 40 lines. Detail belongs in
     docs/, linked below with plain backticked paths — NOT @imports, which load
     eagerly and would defeat the purpose. -->

## Commands

`pnpm run build` · `pnpm run typecheck` · `pnpm run test` · `pnpm run lint`.
`pnpm run real-pages` (after a build) runs the rules over live bichig pages.

## Rules that hold in every session

- **Never publish.** The registry needs an OTP an agent cannot supply. You may
  bump the version, write the CHANGELOG, run build, typecheck and test, confirm
  `pnpm pack --dry-run` ships the right files, then stop and report it ready.
- **Before calling a release ready:** a rule with a fix is not ready on
  synthetic samples. Run `pnpm run build && pnpm run real-pages`, read what it
  reports, and check every suffix or word it names is a true hit.
- **Never type invisible characters as literals in source** (NNBSP U+202F,
  MVS U+180E, FVS1–4, ZWJ/ZWNJ): always `\uXXXX` escapes. Invisible literals
  get silently mistranscribed.
- **No third-party runtime dependencies.** The only one is first-party
  `@gege-mn/mongol-bichig`.
- **Script facts and the suffix dictionary are not this repo's data.** They
  live in ~/Projects/mongol-bichig (`connectorSuffixes`); corrections go
  there. So does this linter's user-facing skill (`skills/gege-linter/SKILL.md`),
  which must follow rule renames by hand.
- **Looking right proves nothing**: checks read code points, never rendering.
  Judge bichig by rendering to HTML in `.tmp/`, not from terminal output.

## Docs

- `docs/rules.md` — adding, renaming or changing a rule, deciding a severity, finding codes, or picking the next task
- `docs/conventions.md` — writing a rule or message (catalogs, codes, samples), code-point offsets, why the project exists, siblings
- mongol-bichig `skills/mongol-bichig/references/` — any question about the script itself
- mongol-bichig `sources.md` — the provenance of a claim
