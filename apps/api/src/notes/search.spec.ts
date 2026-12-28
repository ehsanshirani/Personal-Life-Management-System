import { searchPatterns } from './search.js';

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

  it('makes the special characters of LIKE plain', () => {
    expect(searchPatterns('50%_\\')).toEqual(['%50\\%\\_\\\\%']);
  });
});
