import { searchPatterns, toPlainText } from './text-search.js';

describe('searchPatterns', () => {
  it('has one pattern for each word', () => {
    expect(searchPatterns('  two\n words ')).toEqual(['%two%', '%words%']);
    expect(searchPatterns(' \u200c ')).toEqual([]);
  });

  it('splits at a zero-width non-joiner', () => {
    expect(searchPatterns('\u0645\u06cc\u200c\u0631\u0648\u0645')).toEqual([
      '%\u0645\u06cc%',
      '%\u0631\u0648\u0645%',
    ]);
  });

  it('uses the Persian yeh and kaf', () => {
    expect(searchPatterns('\u064a\u0643')).toEqual(['%\u06cc\u06a9%']);
  });

  it('uses Latin digits', () => {
    expect(searchPatterns('\u06f1\u06f4 \u0660\u0669')).toEqual([
      '%14%',
      '%09%',
    ]);
  });

  it('makes the special characters of LIKE plain', () => {
    expect(searchPatterns('50%_\\')).toEqual(['%50\\%\\_\\\\%']);
  });
});

describe('toPlainText', () => {
  it('writes every variant in one way and keeps the rest', () => {
    expect(toPlainText('\u064a\u0643 a1 \u06f0\u06f9 \u0660\u0669')).toBe(
      '\u06cc\u06a9 a1 09 09',
    );
  });
});
