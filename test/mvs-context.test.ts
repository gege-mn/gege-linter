import { describe, expect, it } from 'vitest';
import { applyFixes, lint, mvsContext, suffixes } from '../src/index.js';

const MVS = '\u180E';
const NNBSP = '\u202F';
const FVS1 = '\u180B';

describe('mvs-context', () => {
  it('accepts MVS between two Mongolian letters', () => {
    expect(lint(`ᠰᠢᠨ${MVS}ᠡ`, [mvsContext])).toHaveLength(0);
  });

  it('flags MVS at the start or end of a word', () => {
    expect(lint(`${MVS}ᠠ`, [mvsContext])).toMatchObject([{ start: 0, severity: 'error' }]);
    expect(lint(`ᠰᠢᠨ${MVS}`, [mvsContext])).toMatchObject([{ start: 3 }]);
  });

  it('flags MVS beside a space and doubled MVS', () => {
    expect(lint(`ᠠ${MVS} ᠡ`, [mvsContext])).toHaveLength(1);
    expect(lint(`ᠠ${MVS}${MVS}ᠡ`, [mvsContext])).toHaveLength(2);
  });

  it('looks through FVS on the left and accepts digits', () => {
    expect(lint(`ᠳ\u180B${MVS}ᠤᠨ`, [mvsContext])).toHaveLength(0);
    expect(lint(`᠑${MVS}ᠳᠦᠭᠡᠷ`, [mvsContext])).toHaveLength(0);
  });
});

// Owner's ruling, 2026-11-30: MVS before a known suffix is never an error.
describe('mvs-context / a known suffix after something else', () => {
  it.each([
    'Nuruu',
    'Нуруу',
    'Wi-Fi 6',
    '2026',
    '᠑᠐',
    ')',
    '»',
    'Nuruu"',
    '“Nuruu”',
    '᠂',
    '》',
    '%',
    '😀',
  ])('accepts every dictionary suffix after %s', (before) => {
    for (const s of suffixes) expect(lint(`${before}${MVS}${s.sequence}`), s.translit).toEqual([]);
  });

  it('accepts a stack, the ᠯᠤᠭ\u180Eᠠ entry, and a suffix with a word or mark after it', () => {
    expect(lint(`Nuruu${MVS}ᠲᠠᠢ${MVS}ᠪᠠᠨ`)).toEqual([]);
    expect(lint(`Nuruu${MVS}ᠯᠤᠭ${MVS}ᠠ`)).toEqual([]);
    expect(lint(`(Nuruu)${MVS}ᠶᠢᠨ ᠨᠣᠮ᠂`)).toEqual([]);
  });

  it('hints, without a fix, where nothing, whitespace or an opening bracket precedes', () => {
    for (const before of [
      '',
      ' ',
      'ᠨᠡᠷ ',
      'Nuruu ',
      'ᠨᠡᠷ\n',
      '\t',
      '\u3000',
      '\u00A0',
      NNBSP,
      '«',
      'ᠨᠡᠷ (',
      '"',
      'Nuruu "',
    ]) {
      const ds = lint(`${before}${MVS}ᠤᠨ`);
      const i = [...before].length;
      expect(ds, JSON.stringify(before)).toMatchObject([
        { code: 'GL0202', severity: 'info', start: i, end: i + 1 },
      ]);
      expect(ds[0]?.fix).toBeUndefined();
    }
  });

  it('hints once for a stack with no word', () => {
    expect(lint(`${MVS}ᠲᠠᠢ${MVS}ᠪᠠᠨ`)).toMatchObject([{ code: 'GL0202', start: 0 }]);
  });

  it('still errors before what is not a known suffix', () => {
    for (const after of [
      'ᠤᠨᠠ', // letters past a suffix
      'ᠽᠽᠽ',
      'ᠠ', // a separated vowel needs its letter
      'ᠳᠠᠭ', // detached-suffix: never written apart
      'ᠤᠤ', // takes a plain space
      `${FVS1}ᠤᠨ`,
      ' ᠤᠨ',
      'in',
      '',
    ]) {
      for (const before of ['Nuruu', ')', '', ' ']) {
        const ds = lint(`${before}${MVS}${after}`).filter((d) => d.rule !== 'fvs-placement');
        expect(ds, `${before}|${after}`).toMatchObject([{ code: 'GL0201', severity: 'error' }]);
      }
    }
  });

  it('reports one MVS of a doubled pair, not the one that has its suffix', () => {
    expect(lint(`Nuruu${MVS}${MVS}ᠤᠨ`)).toMatchObject([{ code: 'GL0201', start: 5 }]);
  });

  it('leaves a stray FVS to unknown-suffix and its fix', () => {
    const text = `Nuruu${MVS}ᠤ${FVS1}ᠳ`;
    const ds = lint(text);
    expect(ds).toMatchObject([{ code: 'GL0802', start: 6, end: 9 }]);
    expect(applyFixes(text, ds)).toBe(`Nuruu${MVS}ᠤᠳ`);
    expect(lint(applyFixes(text, ds))).toEqual([]);
  });

  it('never lets a fix move it: the text comes back as it was', () => {
    for (const text of [`Nuruu${MVS}ᠤᠨ ᠨᠣᠮ`, `ᠨᠡᠷ (Nuruu)${MVS}ᠶᠢᠨ`, `ᠨᠡᠷ ${MVS}ᠤᠨ`, `${MVS}ᠤᠨ`])
      expect(applyFixes(text, lint(text))).toBe(text);
  });
});
