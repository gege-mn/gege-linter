import { cp, isDigit, isMongolLetter, MVS, prevBaseCp } from '../chars.js';
import { msg } from '../messages/index.js';
import { startsWord } from '../suffix-host.js';
import type { Diagnostic, Rule } from '../types.js';
import { suffixAt } from './unknown-suffix.js';

/**
 * MVS (U+180E) joins a suffix, or a separated final a/e, to what precedes it.
 *
 * Before a suffix the dictionary knows it is never an error, whatever precedes
 * it: Latin, Cyrillic, a bracket, a quotation mark (owner's ruling,
 * 2026-11-30). With nothing, whitespace or an opening bracket before it the
 * suffix has no word, an info and not an error because `text` may be a fragment
 * whose word is in the piece before. A separated a/e is not in the dictionary
 * and needs its letter.
 *
 * Anywhere else it is structurally broken, and fonts render a visible nominal
 * glyph by design. The left context looks through FVS (a stem may end in an
 * FVS-modified letter) and accepts digits (UTN #57 leaves digit suffixation
 * unspecified — not an error).
 */
export const mvsContext: Rule = {
  name: 'mvs-context',
  check(text) {
    const out: Diagnostic[] = [];
    const cps = [...text];
    for (let i = 0; i < cps.length; i++) {
      if (cps[i] !== MVS) continue;
      const base = prevBaseCp(cps, i);
      if ((isMongolLetter(base) || isDigit(base)) && isMongolLetter(cp(cps[i + 1]))) continue;
      const found = suffixAt(cps, i + 1);
      if (found !== undefined && base >= 0 && !startsWord(cps, i)) continue;
      out.push({
        rule: 'mvs-context',
        ...(found === undefined
          ? { severity: 'error', ...msg('mvs-context/misplaced') }
          : { severity: 'info', ...msg('mvs-context/no-word', { suffix: found.entry.sequence }) }),
        start: i,
        end: i + 1,
      });
    }
    return out;
  },
};
