import { describe, expect, it } from 'vitest';
import { applyFixes, formalRules, lint, rules, spaceBeforeSuffix, suffixes } from '../src/index.js';

const MVS = '\u180e';
const only = (text: string) => lint(text, [spaceBeforeSuffix]);

const bichig = 'ᠪᠢᠴᠢᠭ';
const nom = 'ᠨᠣᠮ';
const tei = 'ᠲᠡᠢ';
const tai = 'ᠲᠠᠢ';
const nugud = 'ᠨᠤᠭᠤᠳ';
const bar = 'ᠪᠠᠷ';

describe('space-before-suffix', () => {
  it('warns on a suffix after a plain space and fixes it to MVS', () => {
    const text = `${bichig} ${tei}`;
    const [d] = only(text);
    expect(d).toMatchObject({
      severity: 'warning',
      code: 'GL1301',
      start: bichig.length,
      end: bichig.length + 1 + tei.length,
    });
    expect(applyFixes(text, only(text))).toBe(`${bichig}${MVS}${tei}`);
  });

  it('covers plurals', () => {
    expect(only(`${nom} ${nugud}`)).toHaveLength(1);
  });

  it.each([
    ['tai', tai],
    ['bar', bar],
  ])('only hints at %s, which is also a word, and offers no fix', (_, suffix) => {
    const [d] = only(`${nom} ${suffix}`);
    expect(d).toMatchObject({ severity: 'info', code: 'GL1302' });
    expect(d?.fix).toBeUndefined();
  });

  it.each([
    ['the question particle ᠤᠤ', 'ᠤᠤ'],
    ['ᠦᠭᠡᠢ', 'ᠦᠭᠡᠢ'],
    ['the particle ᠨᠢ', 'ᠨᠢ'],
    ['a vocative ᠠ', 'ᠠ'],
    ['an ordinary word', nom],
    ['a longer word that starts like a suffix', `${tei}ᠨ`],
  ])('leaves %s alone', (_, word) => {
    expect(only(`${nom} ${word}`)).toEqual([]);
  });

  it.each([
    ['ᠨᠡᠷ', 'ᠡ'],
    ['ᠦᠨ', 'ᠡ'],
    ['ᠤᠳ', 'ᠠ'],
    ['ᠨᠠᠷ', 'ᠠ'],
  ])('leaves %s with a separated final %s alone: it is a word', (stem, vowel) => {
    expect(only(`${nom} ${stem}${MVS}${vowel}`)).toEqual([]);
  });

  it('still reports a suffix stacked on by a connector', () => {
    expect(only(`${nom} ${tei}${MVS}ᠪᠡᠨ`)).toHaveLength(1);
  });

  it('matches through an FVS inside the suffix', () => {
    expect(only(`${nom} ${'\u1824\u180b\u1828'}`)).toHaveLength(1);
  });

  it('drops the FVS when it fixes', () => {
    const fvs = String.fromCodePoint(0x180b);
    const text = `${nom} ᠤ${fvs}ᠨ`;
    const fixed = applyFixes(text, only(text));
    expect(fixed).toBe(`${nom}${MVS}ᠤᠨ`);
    expect(lint(fixed)).toEqual([]);
  });

  it('leaves connector-joined suffixes alone', () => {
    expect(only(`${bichig}${MVS}${tei}`)).toEqual([]);
  });

  it('needs a Mongolian word before the space', () => {
    expect(only(`МУИС ${tei}`)).toEqual([]);
    expect(only(`᠃ ${tei}`)).toEqual([]);
    expect(only(tei)).toEqual([]);
  });

  it('accepts punctuation after the suffix', () => {
    expect(only(`${bichig} ${tei}᠂`)).toHaveLength(1);
  });

  it('runs in both rule sets', () => {
    expect(rules).toContain(spaceBeforeSuffix);
    expect(formalRules).toContain(spaceBeforeSuffix);
  });

  it('lands clean in default mode after the fix', () => {
    const text = `${bichig} ${tei}`;
    expect(lint(applyFixes(text, lint(text)))).toEqual([]);
  });
});

// Owner's ruling, 2026-11-30: a hint there, never more, and never a fix.
describe('space-before-suffix / after a Latin word, a number or a closed bracket', () => {
  const tu = '\u1832\u1826';
  const ger = 'ᠭᠡᠷ';

  it.each([
    'Facebook',
    `${ger} Facebook`,
    'ᠡᠨᠡ᠂Facebook',
    'Wi-Fi',
    'O’Reilly',
    '5G',
    'Müller',
    'Google Play',
    '2026',
    '᠒᠐',
    'iPhone 15',
    '1,250.5',
    `«${ger}»`,
    `(${ger})`,
    `"${ger}"`,
    `„${ger}“`,
    `‘${ger}’`,
    `((${ger}))`,
    `«${ger}\u180b»`,
    `(2026 ${ger})`,
    '[Facebook]',
    '"Facebook"',
    '(Фэйсбүүк)',
    '《红楼梦》',
    '(iPhone 15)',
    `(Facebook${MVS}ᠶᠢᠨ)`,
  ])('hints after %s, with no fix', (before) => {
    const text = `${before} ${tu}`;
    const at = [...before].length;
    expect(only(text)).toMatchObject([
      { code: 'GL1302', severity: 'info', start: at, end: at + 1 },
    ]);
    expect(applyFixes(text, lint(text))).toBe(text);
    expect(only(`${before}${MVS}${tu}`)).toEqual([]);
  });

  it.each([
    'nuruu.gege.mn',
    'a@gege.mn',
    '@facebook',
    '#Nuruu',
    'https://x',
    '/usr/bin',
    'a_b',
    'README.md',
    'C++',
    'МУИС',
    `${ger}Facebook`,
    'Facebook.',
    'Facebook᠂',
    'Facebook -',
    'Facebook\n',
    'Facebook ',
    'v1.2',
    '№5',
    '15%',
    '1.',
    '1)',
    'a)',
    '(a)',
    '(iv)',
    `(${'ᠠ'})`,
    ':)',
    '(?)',
    '(2026)',
    '[1]',
    '«»',
    '«',
    `${ger}»`,
    `«${ger}᠃»`,
    `«${ger} »`,
    `«${ger}»᠃`,
    '[Face\nbook]',
    'don’',
    '15"',
    `${ger} "`,
    '<br>',
  ])('is silent after %j', (before) => {
    expect(only(`${before} ${tu}`)).toEqual([]);
  });

  it('is silent on a one-letter suffix after Latin, or after a bracket around it', () => {
    for (const s of suffixes.filter((x) => [...x.sequence].length === 1)) {
      expect(only(`Facebook ${s.sequence}`), s.translit).toEqual([]);
      expect(only(`Facebook ${s.sequence}\u180b`), s.translit).toEqual([]);
      expect(only(`«Facebook» ${s.sequence}`), s.translit).toEqual([]);
      expect(only(`«${ger}» ${s.sequence}`), s.translit).toHaveLength(1);
    }
  });

  it('is silent on daγan, daqi and duγar there, oftener words than suffixes', () => {
    for (const s of suffixes.filter((x) => ['daγan', 'daqi', 'duγar'].includes(x.translit)))
      for (const before of ['Facebook', '2026', '(Facebook)'])
        expect(only(`${before} ${s.sequence}`), s.translit).toEqual([]);
  });

  it('is never more than an info, whatever the suffix', () => {
    for (const s of suffixes)
      for (const before of ['Facebook', '2026', `«${ger}»`, '(Facebook)'])
        for (const d of only(`${before} ${s.sequence}`))
          expect(d).not.toMatchObject({ fix: expect.anything() });
    expect(
      suffixes.flatMap((s) => only(`Facebook ${s.sequence}`)).every((d) => d.severity === 'info'),
    ).toBe(true);
  });

  it('leaves suffixes named in running Latin text alone', () => {
    expect(only(`The dative ${tu} and the reflexive take MVS`)).toEqual([]);
    expect(only(`the suffix «${ger}» ${tu} stays apart in running English`)).toEqual([]);
  });

  it('leaves a longer word and the words that take a space alone', () => {
    for (const word of [`${tu}ᠨ`, 'ᠤᠤ', 'ᠦᠭᠡᠢ', 'ᠨᠢ', `ᠨᠡᠷ${MVS}ᠡ`])
      expect(only(`Facebook ${word}`)).toEqual([]);
  });
});

it('reads a long run of quotation marks in time', () => {
  const start = performance.now();
  only(`${'"'.repeat(50_000)} ᠲᠦ`);
  only('Facebook ᠲᠦ '.repeat(5_000));
  expect(performance.now() - start).toBeLessThan(2_000);
});
