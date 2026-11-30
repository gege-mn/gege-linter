import { cp, FVS, isDigit, isMongolLetter, MVS, NIRUGU } from './chars.js';

const PAIRS = new Map<string, string>(
  ['()', '[]', '{}', '«»', '‹›', '《》', '〈〉', '「」', '『』', '【】', '〔〕', '〖〗']
    .concat(['︵︶', '︷︸', '︹︺', '︻︼', '︽︾', '︿﹀', '﹁﹂', '﹃﹄', '﹇﹈'])
    .map((pair) => [pair[1] as string, pair[0] as string]),
);
// What may have opened each quotation mark that closes: “…” and „…“, ‘…’ and ‚…‘.
const QUOTES = new Map<string, string>([
  ['"', '"'],
  ["'", "'"],
  ['”', '“„”'],
  ['“', '„'],
  ['’', '‘‚’'],
  ['‘', '‚'],
]);
const OPENING = new Set([...PAIRS.values(), '„', '‚']);
const EITHER = new Set(['"', "'", '“', '‘', '”', '’']);
const WINDOW = 256;
const NESTED = 4;

const isSpace = (ch: string): boolean => /\s/u.test(ch);
const isMark = (ch: string): boolean => /[᠁-᠅᠈᠉]/u.test(ch);
const isLatin = (ch: string | undefined): boolean =>
  ch !== undefined && /[A-Za-zÀ-ÖØ-öø-ɏḀ-ỿ]/u.test(ch);
const inBichigWord = (ch: string | undefined): boolean =>
  ch !== undefined && (isMongolLetter(cp(ch)) || FVS.has(ch) || ch === MVS || ch === NIRUGU);

/** Nothing, whitespace, or a bracket or quotation mark that opens: no word ends before `j`. */
export function startsWord(cps: readonly string[], j: number): boolean {
  for (let i = j - 1; i >= j - 1 - NESTED; i--) {
    const ch = cps[i];
    if (ch === undefined || isSpace(ch) || OPENING.has(ch)) return true;
    if (!EITHER.has(ch)) return false;
  }
  return false;
}

/** Where the bracket or quotation mark that closes at `k` was opened, on the same line. */
function openedAt(cps: readonly string[], k: number): number | undefined {
  const closer = cps[k] as string;
  const pair = PAIRS.get(closer);
  const openers = pair ?? QUOTES.get(closer);
  if (openers === undefined) return undefined;
  let depth = 1;
  for (let i = k - 1; i >= Math.max(0, k - WINDOW); i--) {
    const ch = cps[i] as string;
    if (ch === '\n') return undefined;
    if (pair !== undefined) {
      if (ch === closer) depth++;
      else if (ch === pair && --depth === 0) return i;
    } else if (openers.includes(ch) && startsWord(cps, i + 1)) return i;
  }
  return undefined;
}

/** A run that stands alone: right after whitespace, a bracket, a quotation mark or a Mongolian mark. */
const standsAlone = (cps: readonly string[], start: number): boolean => {
  const before = cps[start - 1];
  return (
    before === undefined ||
    isSpace(before) ||
    OPENING.has(before) ||
    (EITHER.has(before) && startsWord(cps, start)) ||
    isMark(before)
  );
};

/**
 * What ends right before `end` and may take a suffix though it is no bichig
 * word: a Latin word or a number that stands alone, so no address, handle or
 * file name; or a bracket or quotation mark that closes, on its own line, one
 * that opened. `quoted` when a bichig word is right inside it, `bracketed`
 * when a letter of any script, or a digit after one, is.
 *
 * Nuruu's keyboard joins a suffix to the same places (its adr/0112), but for
 * the number, and with the bracket's opening found for every one. A list
 * marker such as `1)` or `(iv)`, a lone letter `(a)`, a smiley and a sentence
 * mark before the bracket are none. Nor is `>`, which ends a tag.
 */
export function suffixHostAt(
  cps: readonly string[],
  end: number,
): 'latin' | 'number' | 'quoted' | 'bracketed' | undefined {
  const last = cps[end - 1];
  if (last === undefined) return undefined;

  if (isLatin(last)) {
    let i = end;
    while (isLatin(cps[i - 1]) || /^[0-9'’-]$/u.test(cps[i - 1] ?? '')) i--;
    return standsAlone(cps, i) ? 'latin' : undefined;
  }

  if (isDigit(cp(last))) {
    let i = end;
    while (
      isDigit(cp(cps[i - 1])) ||
      (/^[.,]$/u.test(cps[i - 1] ?? '') && isDigit(cp(cps[i - 2])) && isDigit(cp(cps[i])))
    )
      i--;
    return standsAlone(cps, i) ? 'number' : undefined;
  }

  let inner = end;
  let open = end;
  while (end - inner < NESTED) {
    const at = openedAt(cps, inner - 1);
    if (at === undefined) break;
    inner--;
    open = at;
  }
  if (inner === end) return undefined;
  const inside = cps.slice(open + 1, inner).filter((ch) => !FVS.has(ch));
  if (inside.filter((ch) => !EITHER.has(ch) && !OPENING.has(ch)).length < 2) return undefined;
  if (/^[ivxlcdm]+$/iu.test(inside.join(''))) return undefined;
  const closed = inside.at(-1) as string;
  if (isMongolLetter(cp(closed))) {
    let i = inner;
    while (inBichigWord(cps[i - 1])) i--;
    return cps[i] === MVS || inside.some((ch) => /\p{L}/u.test(ch) && !isMongolLetter(cp(ch)))
      ? 'bracketed'
      : 'quoted';
  }
  return /[\p{L}\p{Nd}]/u.test(closed) && inside.some((ch) => /\p{L}/u.test(ch))
    ? 'bracketed'
    : undefined;
}

/**
 * Text in a Latin-script language that names bichig in passing, as English
 * about suffixes does: a suffix there is quoted, not joined to the word before.
 */
export function inLatinProse(cps: readonly string[], at: number): boolean {
  const before = cps
    .slice(Math.max(0, at - WINDOW), at)
    .join('')
    .split('\n')
    .at(-1);
  const after = cps
    .slice(at, at + WINDOW)
    .join('')
    .split('\n')[0];
  const words = `${before}${after}`;
  const latin = words.match(/\p{Script=Latin}+/gu)?.length ?? 0;
  const bichig = words.match(/[\u1820-\u18aa][\u180b-\u180f\u1820-\u18aa]*/gu)?.length ?? 0;
  return latin > 2 * bichig + 2;
}
