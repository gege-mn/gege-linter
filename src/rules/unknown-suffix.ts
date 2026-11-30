import { cp, FVS, isDigit, isMongolLetter, MVS, NNBSP, prevBaseCp } from '../chars.js';
import { type SuffixEntry, spaceParticles, suffixes } from '../data/suffixes.js';
import { msg } from '../messages/index.js';
import type { Diagnostic, Rule } from '../types.js';
import { detachedAt } from './detached-suffix.js';

/** Dictionary entries with pre-split sequences, longest first for greedy matching. */
const entries = suffixes
  .map((entry) => ({ entry, seq: [...entry.sequence] }))
  .sort((a, b) => b.seq.length - a.seq.length);

/** Index after any FVS run starting at j — FVS modifies the letter before it. */
const afterFvs = (cps: readonly string[], j: number): number => {
  while (j < cps.length) {
    const ch = cps[j];
    if (ch === undefined || !FVS.has(ch)) break;
    j++;
  }
  return j;
};

/** Index after the run of letters, and their FVS, that starts at j. */
const runEnd = (cps: readonly string[], j: number): number => {
  for (;;) {
    const ch = cps[j];
    if (ch === undefined || (!isMongolLetter(cp(ch)) && !FVS.has(ch))) return j;
    j++;
  }
};

/**
 * The dictionary suffix that is the whole letter run at `j`, if it is one; a
 * run that is one only once its FVS are dropped is `strayFvs`. `mvs-context`
 * asks too: no known suffix is an error after MVS.
 */
export function suffixAt(
  cps: readonly string[],
  j: number,
): { entry: SuffixEntry; strayFvs: boolean } | undefined {
  const exact = entries.find(
    ({ seq }) =>
      seq.every((ch, k) => cps[j + k] === ch) &&
      !isMongolLetter(cp(cps[afterFvs(cps, j + seq.length)])),
  );
  if (exact !== undefined) return { entry: exact.entry, strayFvs: false };
  if (!isMongolLetter(cp(cps[j]))) return undefined;
  const plain = cps
    .slice(j, runEnd(cps, j))
    .filter((ch) => !FVS.has(ch))
    .join('');
  const stray = entries.find(({ entry }) => entry.sequence === plain);
  return stray && { entry: stray.entry, strayFvs: true };
}

/**
 * A suffix connector (MVS, or legacy NNBSP) must introduce a letter sequence
 * from the Hudum suffix dictionary — `connectorSuffixes` in
 * @gege-mn/mongol-bichig, whose normative source is that package's
 * references/suffixes.md. Warning, not error: the dictionary is believed complete
 * for standard Hudum, but foreign names and Ali Gali text exist.
 *
 * Out of scope here: bare or misplaced connectors (mvs-context; after MVS, a
 * known suffix is never one, whatever precedes it), the NNBSP
 * connector itself (nnbsp-legacy), and space-joined particles like ᠤᠤ/ᠦᠦ.
 * A lone ᠠ/ᠡ after MVS is the separated final vowel (ᠬᠠᠷ\u180Eᠠ) — or the
 * archaic dative — and is always accepted. An FVS inside the sequence
 * defeats matching on purpose: standard suffixes never need one.
 */
export const unknownSuffix: Rule = {
  name: 'unknown-suffix',
  check(text) {
    const out: Diagnostic[] = [];
    const cps = [...text];
    /** Connector positions consumed by a matched multi-part entry (ᠯᠤᠭ\u180Eᠠ). */
    const consumed = new Set<number>();
    for (let i = 0; i < cps.length; i++) {
      const conn = cps[i];
      if ((conn !== MVS && conn !== NNBSP) || consumed.has(i)) continue;
      const base = prevBaseCp(cps, i);
      const afterStem = isMongolLetter(base) || isDigit(base);
      if (!afterStem && conn === NNBSP) continue;
      if (!isMongolLetter(cp(cps[i + 1]))) continue;
      // detached-suffix owns these whether or not the dictionary lists them.
      if (detachedAt(cps, i, false) !== undefined) continue;
      if (
        (cps[i + 1] === 'ᠠ' || cps[i + 1] === 'ᠡ') &&
        !isMongolLetter(cp(cps[afterFvs(cps, i + 2)]))
      ) {
        continue;
      }
      const found = suffixAt(cps, i + 1);
      if (found !== undefined && !found.strayFvs) {
        [...found.entry.sequence].forEach((ch, k) => {
          if (ch === MVS) consumed.add(i + 1 + k);
        });
        continue;
      }
      // Anything else after MVS with no stem before it is mvs-context's.
      if (found === undefined && !afterStem) continue;
      const j = runEnd(cps, i + 1);
      const run = cps.slice(i + 1, j);

      // A connector in front of something that is a whole word, not a suffix.
      // Naming it beats reporting an unknown suffix: the reader's answer on
      // 2026-07-27 for four of the six commonest runs in a real corpus was
      // "real word — takes a plain space, never a connector", and a message
      // that says so tells them what to do about it.
      //
      // The fix is offered only after MVS. After NNBSP, `nnbsp-legacy` already
      // corrects the connector to a space over a span inside this one, and two
      // fixes overlapping the same code points would corrupt `applyFixes`.
      const word = spaceParticles.find((e) => e.sequence === run.join(''));
      if (word !== undefined) {
        out.push({
          rule: 'unknown-suffix',
          severity: 'warning',
          ...msg('unknown-suffix/particle', { word: word.sequence, cyrillic: word.cyrillic }),
          start: conn === MVS ? i : i + 1,
          end: j,
          ...(conn === MVS ? { fix: ` ${word.sequence}` } : {}),
        });
        continue;
      }

      // A run that is a dictionary suffix once stray FVS are dropped gets a
      // mechanical fix — particle shaping is automatic after the connector,
      // so the FVS is at best redundant (real case: gege.mn's ᠤ+FVS1+ᠳ).
      const repaired = found?.entry;
      out.push({
        rule: 'unknown-suffix',
        severity: 'warning',
        ...(repaired !== undefined
          ? msg('unknown-suffix/stray-fvs', {
              suffix: repaired.sequence,
              translit: repaired.translit,
            })
          : msg('unknown-suffix/unknown', {
              suffix: run.join(''),
              connector: conn === MVS ? 'MVS' : 'NNBSP',
            })),
        start: i + 1,
        end: j,
        ...(repaired !== undefined ? { fix: repaired.sequence } : {}),
      });
    }
    return out;
  },
};
