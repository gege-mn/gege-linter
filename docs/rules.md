# The rule inventory and roadmap

<!-- Background doc. CLAUDE.md points here; it is NOT loaded into context
automatically. -->

Read this when adding, renaming, or changing a rule, when deciding a
severity, or when picking up the next piece of work.

## Rules, tier by tier

The numbers below are the roadmap's, not the finding codes'. Codes
(`src/messages/codes.ts`) number the rules in the order they shipped —
`nnbsp-legacy` GL01 through `undotted-sha` GL16 — and a new rule takes the
next free GL number, along with message ids in all four catalogs and a sample
in `test/fixtures/message-samples.ts`. A published code is never renumbered
or reused.

Tier 1 — pure sequence checks, no data files — ALL DONE (2026-07-23):
1. `nnbsp-legacy` — DONE (first rule, sets the pattern). It is a **warning
   with a mechanical fix, not an error**, because **no keyboard or IME emits
   MVS yet** (as of 2026-07). Real-world input stays NNBSP-joined for years,
   so erroring on it would flag essentially every honestly-typed document.
2. `mvs-context` — DONE. MVS not between two Mongolian letters → error. Before
   a known suffix it is never one, whatever precedes it (owner's ruling,
   2026-11-30); nothing, whitespace or an opening bracket
   before it → info (GL0202).
3. `fvs-placement` — DONE. FVS1–4 (U+180B–180D, U+180F) not directly after
   a Mongolian letter (doubling fails the same test) → error.
4. `no-pua` — DONE. U+E000–F8FF, contiguous runs grouped into one
   diagnostic → error. A run wholly inside Menksoft's Hudum band
   (U+E234–E34F) with a letter in it carries its Unicode reading as the fix,
   from `src/menksoft/` — a port of suragch's `mongol_code` (CC0).
5. `wrong-block` — DONE. Todo (U+1843–185C) / Sibe (U+185D–1872) / Manchu
   (U+1873–1877) / Ali Gali (U+1880–18AA) in Hudum text → warning; the
   Tungaamal look-alikes U+1888/U+1889 carry mechanical fixes to ᠬ/ᠭ;
   U+1878 (chart-classified "Buryat letter", Unicode 11.0 — Hudum-sphere)
   deliberately not flagged. U+1879 ALTERNATE UE is pipeline-limbo
   (accepted 2025, reverted 2026) — treat as unassigned, may return.
6. `zwj-zwnj` — DONE. Flagged only **between** two Mongolian letters →
   warning, so emoji sequences never false-positive and neither does the
   abbreviation pattern (below).

   Narrowed 2026-07-27, from "adjacent to a Mongolian letter". The core spec
   (16.0 §13.5) sanctions the joiners for "select[ing] a particular positional
   form of a letter in isolation" and tabulates them — `<1820 200D>` initial,
   `<200D 1820>` final, `<200D 1820 200D>` medial. That is exactly how bichig
   writes abbreviations: ЗХУ is each letter followed by ZWJ and U+1802, the
   joiner holding an initial form that would otherwise go final before the
   punctuation. A reader confirmed most sources write them so. **All 85
   joiners in the corpus are that pattern** — the rule was 100% false
   positives and is now silent on every one. What remains flagged, a joiner
   *between* letters, occurs zero times in the corpus; FVS1–4 is the
   registered mechanism for a form override, and the spec notes older
   documentation ordered ZWJ and FVS the other way round, so a mid-word
   joiner is more likely legacy debris than intent.

Bonus (user request, 2026-07-23): `non-initial-o` — DONE. Dumb
vowel-position heuristic at info severity: O/Ö (U+1823/1825) after the
word's first vowel; MVS/NNBSP/nirugu/FVS count as word-internal.

**The rule is categorical — ᠮᠣᠩᠭᠣᠯ is a real hit, not an exception**
(corrected 2026-07-26; these notes previously claimed the opposite). The
correct spelling is ᠮᠣᠩᠭᠤᠯ, `mongγul`. Two independent confirmations: a
bichig reader ruled on it, quoting the school rule that after the first
syllable masculine words take у and feminine ү; and Tungaamal applies
the rule throughout its own output (ᠪᠣᠭᠤᠨᠢ, ᠣᠷᠤᠢ, ᠲᠣᠭᠤᠭ᠎ᠠ), exempting
this one word alone. Severity stays **info** regardless, because loanwords
keep their o (ᠹᠣᠲᠣ, ᠻᠢᠨᠣ) and ᠭᠣᠣᠯ is a genuine lexical exception with a
doubled short o.

Bonus (user request, 2026-07-27): `fusable-stack` — DONE. An analytic
(задлаг) case + reflexive stack that has a registered fused (нийлэг)
equivalent: ᠳᠤ + ᠪᠠᠨ → ᠳᠠᠭᠠᠨ, ᠳᠦ + ᠪᠡᠨ → ᠳᠡᠭᠡᠨ, and the same for
ᠲᠤ/ᠲᠦ and ᠠᠴᠠ/ᠡᠴᠡ. **Info, and deliberately with no `fix`** — both
spellings are correct, so a mechanical fix would let `--fix` rewrite an
author's style into the other valid form. The fused sequence is named in
the message; a consumer wanting one-click apply builds connector + that
sequence over the reported span. The pairing is keyed by translit and
resolved against `connectorSuffixes` at load, so this repo still holds no
copy of the dictionary's letters.

Worth surfacing on the evidence: 538 analytic stacks in 4,000 sentences of
real bichig and 76 in 31,320 words — with **zero** fused forms anywhere in
the corpus. Whatever the reason writers avoid the fused form, they are not
choosing it, and a linter that only ever complains would never tell them it
exists.

**Exported but not in `rules`** (owner's ruling, 2026-07-27). It is the only
rule that reports text which is *right*, and 538 hits per 4,000 sentences of
correct writing is how a tool teaches people to ignore its output. Opt in with
`lint(text, [...rules, fusableStack])`, or run it alone for an editor panel
that wants the hint — the /type pad is the intended consumer. The CLI and CI
never see it.

Tier 2 — data-driven (the data lives in `@gege-mn/mongol-bichig`):
7. `unknown-suffix` — DONE. Connector followed by a sequence not in the
   `connectorSuffixes` registry (warn, not error). No count is quoted here:
   it moves whenever mongol-bichig publishes.
8. `space-before-suffix` — DONE (2026-10-31). `pnpm run real-pages` shows what it finds on live sites. Plain U+0020 before a known suffix ("did you mean
   MVS?") — a warning with a fix, or an info with none where the suffix is also
   a dictionary headword — the exact bug found by hand in gege.mn's footer. The words in
   `spaceParticles` take a space, and they never match because the rule reads
   only the connector dictionary. **Its mirror is done**
   (2026-07-27): `unknown-suffix` now recognises a connector in front of a
   space-joined word and says so — "‘ᠦᠭᠡᠢ’ (үгүй) is a separate word, not a
   suffix" — with a fix swapping the connector for a space. The fix is offered
   only after MVS; after NNBSP, `nnbsp-legacy` already corrects the connector
   over a span *inside* this one, and two fixes overlapping the same code
   points would corrupt `applyFixes`.
   After a Latin word, a number or a closed bracket it is an info with no fix
   (owner's ruling, 2026-11-30); `src/suffix-host.ts` says what counts. On
   mixed text measured that day: 2.1 hints per 1,000 words on wikibilig pages,
   0.2 on a help site, 0.06 on English docs about suffixes.
9. `fvs-unregistered` — DONE (2026-11-06, GL15). An FVS after a Hudum letter
   (U+1820–1842, U+1878) that selects no Hudum form → **warning, no fix**.
   Decided by mongol-bichig 0.3.1's `fvsStatus`, which reads
   mongfontbuilder's MNG locale; UCD 18.0 agrees with it but has no
   writing-system field, so on its own it would accept Manchu-only forms.
   GL1501 is a form no Hudum position has, GL1502 one that only Todo, Sibe,
   Manchu or Ali Gali registers. The joining position comes from the
   neighbours (FVS runs looked through); next to MVS, NNBSP, ZWJ, ZWNJ,
   nirugu, U+1806 or U+1807 the rule checks per letter only, so it never
   guesses a position. Other scripts' letters are `wrong-block`'s and a
   selector with no letter before it is `fvs-placement`'s. No fix because a
   wrong FVS usually means a different form was meant.

   Live pages on 2026-11-06: 17 hits, all GL1502 and all on wikibilig.mn,
   all one habit — NA + FVS3 before a consonant in loanwords (энзим,
   интернет, Александр, Сталинград, квант). Noto v3.002 draws that FVS3 as
   a visible `fvs3` marker (hb-shape), so they are true hits; removing it
   gives the dotless medial NA the writer wanted, which is the default
   there.

Tier 3 — linguistic (optional, later): vowel-harmony agreement between stem
and suffix (UTN #57 Table 5 masculine {a,o,u} vs feminine {e,ö,ü} is a decent
heuristic); full lexicon checks are spell-checker territory — out of scope.

Two candidates promoted out of tier 3 by the 2026-07-27 spot check, both
mechanical and both with a fix:

10. `medial-glide` — DROPPED as a lint rule (owner's ruling, 2026-10-25).
    Plain vowel + ᠶ + ᠢ is valid house spelling where the y is real —
    маяг ᠮᠠᠶᠢᠭ `mayiγ`, хаяг ᠬᠠᠶᠢᠭ `qayiγ`, маяглах `mayiγlaqu` — so a rule
    dropping the ᠶ from arbitrary text would break correct words, and nothing
    in the bichig alone tells ᠮᠠᠶᠢᠭ from Tungaamal's ᠰᠠᠶᠢᠨ. The mapping lives
    in `tungaamalToUnicode` instead, for text known to be Tungaamal's (Kimo's),
    in one pass: vowel + y + i → vowel + i (ᠰᠠᠶᠢᠨ → ᠰᠠᠢᠨ, the double tooth);
    vowel + y + FVS1 + i → vowel + y + i (Kimo's `may1iγ` → ᠮᠠᠶᠢᠭ; never to a
    plain i); чамайг/намайг, plain or with FVS1, → `čimay1i` / `namay1i`.
    gege-converter's `dropGlideYa` does the first row only: it leaves Kimo's
    FVS1 on the second, and would read a plain ᠴᠢᠮᠠᠶᠢ as ᠴᠢᠮᠠᠢ.
11. `doubled-ae` — DONE (2026-07-27). Adjacent ᠠᠠ (U+1820 U+1820) or ᠡᠡ
    (U+1821 U+1821), warning, **no fix**. Long a/e take the γ/g hiatus and are
    never doubled, so a pair is Cyrillic аа/ээ copied letter for letter. The
    reader ruled the sequence "not valid Mongolian" and named both populations
    behind it: a reflexive that should have been ᠢᠶᠠᠨ/ᠢᠶᠡᠨ (адмиралаа,
    аюулаа), and the vocative for calling someone, which is a **single** ᠠ/ᠡ
    written as its own word (аав аа). Those two want different repairs, which
    is why there is no mechanical fix — guessing would corrupt one to fix the
    other. Doubling is specific to a/e: ᠣᠣ marks a short o (ᠭᠣᠣᠯ, ᠳᠣᠣᠷ᠎ᠠ) and
    ᠤᠤ/ᠦᠦ are the question particles, so neither is touched. Fires on 88 of
    35,320 harvest rows and on none of the four words the reader confirmed
    clean.

12. `compat-punctuation` — DONE (2026-08-02, user request). Punctuation
    encoded as a *presentation form* rather than as a character. Two tiers in
    one rule, because the sources are not equally strong:

    - **warning, always fixable** — any code point from Vertical Forms
      (U+FE10–FE1F), CJK Compatibility Forms (U+FE30–FE4F) or Small Form
      Variants (U+FE50–FE6F). 69 entries.
    - **info, fixable, guarded on the text containing a Hudum letter** —
      U+3001/U+3002 and their halfwidth twins U+FF61/U+FF64 → ᠂/᠃.

    Two independent sources say the same thing from opposite directions.
    Core spec 16.0 §6.2.14: the Vertical Forms block holds "compatibility
    characters needed for round-trip mapping to the Chinese standard, GB
    18030", and "the preferred Unicode approach … is to simply use the
    nominal characters"; §6.2.1 repeats it for vertical text specifically.
    UTN #57 §2.3.1 makes it a *shaping* claim: vertical forms of punctuation
    are phase IB, "critical to the proper setting of Mongolian text, but …
    not part of the complex shaping between letters and format controls" —
    i.e. the vertical glyph is the font's job. Encoding it as a code point
    also breaks normalization: **NFKC maps U+FE16 to bare `?`, not to
    U+FF1F**, so a normalizing pipeline destroys the distinction entirely.

    Fix targets, and why they are not simply the UCD decomposition: the table
    is generated from each character's own compatibility decomposition and
    then overridden three ways. Comma, full stop and ellipsis go to the
    native ᠂ ᠃ ᠁ (U+1802/1803/1801) — owner's call, 2026-08-02, and core spec
    13.5 lists exactly those as the traditional Mongolian marks. The question
    mark goes to U+FF1F on UTN #57 Table 1, which lists the CJK question mark
    among the required characters. U+FE51 is routed to ᠂ rather than to its
    nominal U+3001 so a single `--fix` pass cannot leave text that the info
    tier immediately re-flags.

    **The sentence-final pair is deliberately asymmetric — ？ but `!`**
    (settled 2026-08-02). Only the *question* mark has a source requiring a
    CJK form: UTN #57 Table 1. Nothing requires a fullwidth exclamation, and
    core spec 13.5 mentions exclamation marks only among the "Western
    punctuation marks" that modern Mongolian "may use" — so U+FE15 and U+FE57
    both resolve to plain ASCII `!`. The earlier ！ (U+FF01) mapping rested
    on nothing but symmetry with ？ plus mongol-bichig's `orthography.md`
    recording practice as ？！, which is an observation about practice, not a
    requirement. `test/compat-punctuation.test.ts` pins both targets so the
    asymmetry cannot be quietly tidied away.

    Worth knowing when revisiting: ？ is formally just the *wide variant of
    ASCII* — U+FF1F decomposes `<wide> 003F`, and **NFKC maps ？ to `?` just
    as it maps ︖ to `?`**. So any normalizing step downstream erases the
    distinction the question-mark mapping creates, and the text lands on
    ASCII anyway — which 13.5 sanctions. The fullwidth target only survives
    a pipeline that does not normalize.

    **Deliberately not flagged: ASCII `,` `.` `?` `!` in bichig text.** The
    13.5 sentence above sanctions Western punctuation outright, so rewriting
    it would be inventing a rule. This one only ever moves text *off* a
    presentation form. Also out of scope: U+1807/1808/1809, the Sibe/Manchu
    marks — that is the separate `wrong-script-punctuation` candidate in
    mongol-bichig's `orthography.md`, and it belongs with `wrong-block`.

    **Fires on 0 of 35,320 harvest rows.** That is a false-positive result,
    not evidence of value: the corpus is punctuation-poor — its only marks
    are U+202F (10,465), ZWJ (42), ᠂ (31) and nirugu (4), with no full stop
    and no question mark anywhere. The rule targets text pasted out of
    legacy Chinese/Inner Mongolian systems, which this corpus is not, so it
    can neither confirm nor refute real-world incidence. Safe to ship in the
    default set; still unmeasured.

13. `detached-suffix` — DONE (2026-10-11, owner's ruling). A connector (MVS
    or NNBSP) between a Mongolian-letter stem and an ending that belongs on
    the stem, where the ending is followed by a non-letter or another
    connector. Two tiers:

    - **error, always on** — the habitual ᠳᠠᠭ/ᠳᠡᠭ (-даг/-дэг). It has no
      detached form: явдаг is `yabudaγ`, never `yabu` + MVS + `daγ`. The same
      holds for verbal endings generally; only this pair is in scope, because
      it is the one the suffix dictionary lists as connector-joined.
    - **warning, formal mode only** — the comitative ᠲᠠᠢ/ᠲᠡᠢ and the
      ordinals ᠳᠤᠭᠠᠷ/ᠳᠦᠭᠡᠷ, ᠳᠠᠬᠢ/ᠳᠡᠬᠢ. Either spelling is correct in
      ordinary text; legal and other formal documents attach them.

    The fix deletes the connector. A stem ending in a separated final a/e
    (stem + MVS + vowel) loses that MVS too, since the vowel is medial once a
    suffix is attached; the diagnostic spans from that MVS to the connector.
    **After a digit nothing is reported in any mode** — how a suffix joins a
    digit is unspecified.

    The sequences are **held in the rule**, not read from `connectorSuffixes`:
    ᠳᠠᠭ/ᠳᠡᠭ are being removed from the dictionary, and a rule about what a
    connector may *not* introduce cannot depend on a list of what it may.

    One connector, one diagnostic: `nnbsp-legacy` and `unknown-suffix` both
    ask `detachedAt` and stay silent where this rule reports, so no two fixes
    touch the same code point. `unknown-suffix` skips ᠳᠠᠭ/ᠳᠡᠭ regardless
    of the dictionary — `test/detached-suffix-registry.test.ts` runs against
    a dictionary without them and fails on a double report.

    **Modes** are rule sets, not an option on `lint`: `rules` is the default,
    `formalRules` (`rulesFor('formal')`) swaps in `detachedSuffixFormal` and
    `nnbspLegacyFormal`. CLI: `--mode formal`.

14. `ii-before-final-ae` — DONE (2026-11-03, owner's ruling). ᠢᠢ (U+1822
    U+1822), a connector (MVS or legacy NNBSP), then ᠠ/ᠡ with no Mongolian
    letter after it (an FVS on the vowel is looked through) → **warning, fix
    ᠢᠶ** over the pair. Сумъяа is ᠰᠤᠮᠢᠶ + MVS + ᠠ `sumiy-a`, never `sumii-a`.

    The evidence, gathered before the ruling: core spec ch. 13.5 encodes by
    phonetic value, not glyph shape; UTN #57 v4 lists `daliy·a` (d a l i y
    MVS a), drawn D A L I I Á; the UTN #57 shaping suites vendored in
    mongol-bichig (`vendor/mongfontbuilder/suites/`) have only i y MVS a/e —
    core-hud d-3, y-4 (аман захиа), eac-hud MXZ21-1 (жишээ), MTZ11-2
    (`aturiy-a`) — and no i i MVS; Kimo writes iy-a for Сумъяа, Адъяа, Мария,
    Азия, яриа, захиа. The 78,902-row harvest has i y + connector + final a/e
    2,332 times and i i + connector + final a/e never. In Noto Sans Mongolian
    3.103 ᠢᠢ‑ᠠ and ᠢᠶ‑ᠠ draw identically, which is why people type the wrong
    one and why only the bytes can show it.

    Narrow on purpose. A long i is written ii (`γaǰiiqu`, Хавий `qabii`,
    final -ий), so a doubled i is never reported on its own, and ii +
    connector + any suffix other than a lone final a/e (ᠶᠢᠨ, ᠶᠢ, ᠠᠴᠠ …) is
    left alone — 77 such connectors in the harvest, all silent. The vocative
    takes a plain space, never a connector (mongol-bichig `suffixes.md`), so
    ii + connector + a/e at a word's end has no other reading. A further
    connector after the vowel (ii‑a‑yin) still counts as the end of the word.

    **Both modes.** It is an encoding error, not a matter of register, so it
    is in `rules` and therefore in `formalRules`; the modes differ only in
    which endings are attached. The fix rewrites the pair and never the
    connector, so it combines with `nnbsp-legacy`'s NNBSP → MVS in one
    `applyFixes` pass: ᠢᠢ + NNBSP + ᠠ → ᠢᠶ + MVS + ᠠ. `detached-suffix`'s
    span starts at the MVS, also clear of the pair. 0 hits on the
    `real-pages` sites (2026-11-03).
15. `undotted-sha` — DONE (2026-11-07, owner's ruling, GL16). ᠱ (U+1831)
    directly before ᠢ (U+1822) with no selector → **warning, fix ᠱ + FVS2**
    over the SHA. UTN #57 makes SHA's dotless form (written unit `S`) the
    default before I, so the font draws SA: жишээ and жишиг, which the
    dictionary spells with a bare SHA I, read as if spelled with s. FVS2
    selects the dotted `Sh`. Measured on Noto 3.103: only I triggers it, in
    initial and medial position (a final I counts); every other following
    letter keeps the dots. The detail and the measurements are mongol-bichig
    `variation-sequences.md`, "SHA before I", and the data is its
    `undottedSha` (0.4.0).

    The fix is safe to apply unasked, because the dotted form is the one the
    letter SHA exists to show; a writer who wanted SA would have typed SA.
    An FVS1 there selects the dotless form on purpose and is left alone.
    **Both modes**, in `rules` and so in `formalRules`. One true hit on the
    `real-pages` sites (2026-11-07), a loanword with ш (ᠾᠧᠨᠢᠱᠢ). The
    converter needs no rule: mongol-bichig 0.4.0's `toScript` writes `ši`
    as SHA + FVS2 + I.

## What the 2026-07-27 spot check settled

28 items drawn at random from 31,320 words + 4,000 sentences of raw Tungaamal
output (`scripts/build-spotcheck.mjs --seed 161294890`), ruled on by a bichig
reader. Every verdict is recorded in `test/rulings.test.ts`; open ones are
`it.todo` with the correct answer written down. **Do not re-litigate them.**

Confirmed, 4 of 4 each: `nnbsp-legacy`'s NNBSP→MVS swap (and that it renders
identically in current Noto), `wrong-block`'s U+1888→ᠬ / U+1889→ᠭ, and
`unknown-suffix`'s stray-FVS drop. That last one **reverses an earlier
contradiction** — the reader had previously said the FVS spelling was the only
way they could get the font to behave; re-checked against current Noto, they
confirmed it four times. The clean group drew four words and found no misses.

Open, in rough order of how much corpus they move:

- **Bare ᠬᠢ (U+182C U+1822) is missing from the registry.** Ruled a real
  suffix twice (анчдынх, холтосныхоо — Cyrillic -ынх/-ных, the nominalizer).
  It appears in the registry only inside ᠳᠠᠬᠢ/ᠳᠡᠬᠢ. 208 of the 977
  unknown-suffix warnings that survive a full fix pass are this one sequence.
  The addition belongs in **mongol-bichig**, not here.
- **ᠳᠠᠬᠢ/ᠳᠡᠬᠢ: settled for the reference.** `suffixes.md` lists them as
  registry-confirmed fused suffixes taking MVS; the reader first said дахь/дэх
  is a separate word taking a plain space, then on re-ask ruled "keep it —
  sources win" (2026-07-27). The connector spelling stays silent.
- **`non-initial-o` fires on loanwords — and will keep doing so.** Both info
  hits were ruled "loanword, should be exempt", with the general rule stated:
  foreign words may carry o/ö after the first syllable. Decided 2026-07-27 not
  to act on it: keying off a foreign-only letter would clear рационализмаар
  (which carries ᠼ, U+183C) and still miss лантаноид, spelled entirely with
  native letters. Inconsistency for no coverage. The false positives are
  affordable only because the severity is info, so that must not change.
- **`fvs-placement` stays at error severity** (re-asked and settled
  2026-07-27). The one error in the whole corpus — редакторлах, a doubled FVS1
  — was first ruled a false alarm, but on a misreading: the old message did not
  say the selector had landed on another selector. A selector following a
  selector modifies nothing, which makes it structurally invalid rather than a
  matter of orthographic taste.
- **`zwj-zwnj` was ruled and the rule narrowed** (2026-07-27): "most sources do
  use ZWJ", and the core spec agrees. See rule 6 above — 85 of 85 corpus hits
  were false positives.
- **Rule 8 has real-world evidence now.** холтосныхоо, агаар мандал дахь… and
  Магадгүй… all write the genitive ᠤ as a separate token after a plain U+0020,
  and the linter says nothing. Not rare in the corpus.

Residual `unknown-suffix` runs, after a full fix-and-re-lint pass over the
whole corpus, are dominated by six sequences — ᠯᠡ/ᠯᠠ (465), ᠬᠢ (208), ᠰᠢᠭ
(121), ᠠᠠ/ᠡᠡ (88), ᠤᠷᠤᠭᠤ (65), ᠰᠠᠨ (15) — together 98% of the 977 that
survive. `scripts/build-sequence-check.mjs` asks one ruling per sequence.

## The sequence check, and what sources say about it

All six were ruled on 2026-07-27 and then checked against outside sources,
because five of the six answers were "separate word", which is a large claim
about shared data. Verdicts are in `test/rulings.test.ts`.

**The decisive source is L2/17-036 Appendix IV**, "Mongolian suffixes as
connected by NNBSP" — the 2017 proposal that produced U+180F, by Eck, West,
Sanlig, Siqinbilige and Ou Rileke. It is the only enumerated connector
inventory anyone has published. Diffing its 57 entries against the 63 we then
had (68 after the additions below):

- **ᠬᠢ (U+182C U+1822) and ᠬᠢᠨ are in it**, under "case-bound possession" —
  independently confirming the reader. ᠬᠢᠨ is the -ныхан of лууныхан.
- Also missing from our registry: ᠶᠤᠭᠠᠨ (the masculine mate of the ᠶᠦᠭᠡᠨ we
  do have), ᠲᠠᠶᠢᠭᠠᠨ/ᠲᠡᠶᠢᠭᠡᠨ, and the vocative ᠠ/ᠡ, which the code
  special-cases but the data never lists.
- **It contradicts us on ᠦᠭᠡᠢ**, listing it as NNBSP-connected — against the
  2026-07-25 ruling that it takes a space. It also hedges it under "negation
  (may or may not use NNBSP)", so our position survives, but the conflict is
  real and belongs in mongol-bichig's `sources.md`.
- **It lists ᠳᠠᠬᠢ/ᠳᠡᠬᠢ twice** as connector-joined, supporting `suffixes.md`
  over the reader's дахь ruling from the spot check.
- Our particle entries (ᠨᠢ, ᠮᠢᠨᠢ, ᠴᠢᠨᠢ, ᠳᠠ/ᠳᠡ, ᠬᠦ …) are absent from it, but
  its scope is case suffixes; its only "particles not using the NNBSP" are
  ᠤᠤ/ᠦᠦ.

Per sequence: **ᠰᠢᠭ** is corroborated — CeLCAR's grammar files it under
"postpositions of comparison: шиг, мэт". **ᠤᠷᠤᠭᠤ** is corroborated with a
hedge — Appendix IV marks the directive "may or may not use NNBSP", and
Wiktionary notes directive-case suffixes are written with a space because the
case developed recently. **ᠠᠠ/ᠡᠡ** is confirmed broken: the appendix's vocative
is a *single* ᠠ/ᠡ, exactly as the reader said, though it writes it with the
connector rather than a space. **ᠰᠠᠨ** looks mis-optioned — -сан is the verb
past-tense suffix written attached (bichig ᠭᠰᠠᠨ) and юмсан is one Cyrillic
word, so "belongs on the stem" fits the evidence better than "separate word".
**ᠯᠠ/ᠯᠡ is unresolved**: no source lists it either way, and the obvious
argument is a trap — Cyrillic writes нь, минь, чинь and даа as separate words
while bichig connects all four, and they are in our registry already. Cyrillic
spacing is not evidence about bichig spacing.

Every one of those was closed on 2026-07-27, three of them by re-asking:

- **ᠰᠠᠨ was mis-optioned, and the reader named why.** Two morphemes are
  identical in Cyrillic: the past-tense participle, "attached to the word as
  гсан or гсэн", and a wish/regret modal — "тэгэх юм сан" — written apart. The
  sources and the ruling were describing different words. Only the modal is
  registered; the participle lives inside the word and needs no entry.
- **ᠯᠠ/ᠯᠡ ships on the ruling despite the missing source**, because the failure
  mode is asymmetric: registering it only makes the linter *silent* on those
  465 hits, since nothing yet objects to the space spelling. Wrong here means
  under-reporting, never a fabricated error, and reversal is one registry line.
- **ᠤᠷᠤᠭᠤ keeps its warning and its fix** — re-asked with the Appendix IV
  hedge spelled out, and ruled to keep them anyway. This is the one place the
  linter is knowingly stricter than a published source. 65 corpus hits.
- **The vocative takes a plain space**, single ᠠ/ᠡ: a second deliberate dissent
  from Appendix IV, which writes it with the connector. The reader also
  explained where the corpus's doubled vowels come from — Cyrillic requires
  "аав аа" with a space, "but many people writing just smush them together, so
  it's hard to distinguish if 'ааваа' means abu-ban or abu a". The ambiguity is
  created in Cyrillic and then transliterated letter for letter, which is
  precisely why `doubled-ae` can carry no fix.

**Do not expect a standard to settle these.** MLREQ states the principle and
gives no inventory; UTN #57's particle dictionary governs *shaping*, not
connector-versus-space, and only reaches particles beginning with a/e/i/u/ü/d/y/n
— so ᠯᠠ, ᠰᠢᠭ, ᠰᠠᠨ and even ᠬᠢ could never appear in it whatever their status,
and their absence proves nothing. Richard Ishida's orthography notes put it
plainly: "there are no rules to determine when to apply it." Appendix IV plus a
reader is the best evidence available.

Surfaces: the CLI is DONE (2026-07-25; `src/cli.ts`, bin `gege-linter` —
`--fix`/`--json`/stdin via `-`, exit 1 only on error severity; `runCli` is
exported for tests). An ESLint plugin wrapper remains a possible later
surface; keep the core pure and free of *third-party* dependencies either
way.

## Relationship to gege-engine

gege-engine modelled legacy *font* encodings — Menksoft PUA / CMs ASCII glyph
tables extracted from font binaries, Unicode → glyph. Dropped 2026-10-11;
it survives only as the private repository `gege-mn/gege-engine`. Do NOT
depend on it. Rule 4's fix reads Menksoft the other way, glyph → Unicode,
from `src/menksoft/`.
