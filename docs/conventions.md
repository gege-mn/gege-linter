# Code conventions and background

<!-- Background doc. CLAUDE.md points here; it is NOT loaded into context
automatically. -->

Read this before writing or changing a rule, a message, or the diagnostics
model.

## Tooling

Biome (2-space indent, single quotes), Vitest, plain `tsc` to `dist/`. **No
third-party runtime dependencies** — the single dependency is first-party
`@gege-mn/mongol-bichig`, itself dependency-free. Keep it that way.

## Rules

One rule per file under `src/rules/`, registered in `src/index.ts`. Each rule
is `{ name, check(text): Diagnostic[] }`, a pure function, and offers a `fix`
string whenever the correction is mechanical. The inventory, severities and
finding codes are in `docs/rules.md`.

## Diagnostics are code-point offsets

Diagnostics use **code-point offsets**, not UTF-16 units — matching the
gege.mn /type pad's caret model. Consumers must never `String.slice` with them;
that is what `applyFixes` is for.

## Messages

Messages live in `src/messages/`, never inline: a rule spreads `msg(id, data)`.
A new message needs:

- an entry in all four catalogs (en is the source, `{name}` placeholders only);
- a code in `src/messages/codes.ts` — never renumber or reuse a published one;
- a sample in `test/fixtures/message-samples.ts`.

The Mongolian is reviewed by the owner on
`node scripts/build-messages-review.mjs` (after `pnpm run build`).

## Looking right proves nothing

NNBSP- and MVS-joined suffixes shape byte-identically in Noto v3.100 (as in
v3.002); only the bytes differ. Every check reads code points, never
rendering. Corollary for review: bichig cannot be judged from terminal output —
render to HTML in the gitignored `.tmp/` instead.

## Why this project exists

**Unicode 16.0 (Sept 2024) moved the suffix connector from NNBSP (U+202F) to
MVS (U+180E)** — core spec ch. 13.5, unchanged through 18.0 (see mongol-bichig
`sources.md`). It changed **zero UCD properties** and is absent from the
release notes, so the whole model lives in core-spec prose and font GSUB. That
is why a text-level linter is the only enforcement layer that can exist, and
this is the first one.

## Siblings

- **~/Projects/mongol-bichig** — the shared source of truth: canonical data,
  the reference documents (source-cited, plus `sources.md`), and the agent
  skills. Script-fact and suffix corrections go there, not here; do not copy
  script facts back into this repo. The suffix dictionary is `connectorSuffixes`
  from that package, so a suffix correction made there reaches the converter
  too.
- **~/Projects/gege-converter** — the inverse problem (Cyrillic → bichig). Its
  stage 8 takes `lint` from here as an injected hook, so it depends on this
  package and this one never depends on it.
- **~/Projects/gege.mn** — the first consumer, via the /type pad's issues panel
  and a CI scan of bichig string constants.
- This linter's **user-facing skill lives in mongol-bichig**, at
  `skills/gege-linter/SKILL.md`. Nothing enforces that it stays in step with
  the code, so a rule rename means updating it there.
