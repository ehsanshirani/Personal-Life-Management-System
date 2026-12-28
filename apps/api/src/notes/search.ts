import { and, ilike, sql, type SQL } from 'drizzle-orm';
import { notes } from '../db/schema.js';

// Arabic yeh and kaf, and the Persian letters that look the same.
const ARABIC_LETTERS = '\u064a\u0643';
const PERSIAN_LETTERS = '\u06cc\u06a9';

const searchedText = sql`translate(
  concat_ws(E'\n', ${notes.title}, ${notes.body}, array_to_string(${notes.tags}, E'\n')),
  ${ARABIC_LETTERS}, ${PERSIAN_LETTERS}
)`;

/** LIKE patterns, one for each word of the query. */
export function searchPatterns(query: string): string[] {
  return (
    query
      .replaceAll(ARABIC_LETTERS[0], PERSIAN_LETTERS[0])
      .replaceAll(ARABIC_LETTERS[1], PERSIAN_LETTERS[1])
      // A zero-width non-joiner separates words like a space does. No word
      // contains either, so the searched text can keep whichever it has.
      .split(/[\s\u200c]+/)
      .filter(Boolean)
      .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`)
  );
}

/** Matches notes that contain every word of the query, in any order. */
export function matchesSearch(query: string): SQL | undefined {
  return and(
    ...searchPatterns(query).map((pattern) => ilike(searchedText, pattern)),
  );
}
