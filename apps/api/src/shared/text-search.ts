import { and, ilike, sql, type SQL, type SQLChunk } from 'drizzle-orm';

// Characters that are written in more than one way: Arabic yeh and kaf, and
// the Persian and the Arabic digits.
const VARIANTS =
  '\u064a\u0643' +
  '\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9' +
  '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
const PLAIN = '\u06cc\u06a9' + '0123456789' + '0123456789';
const ANY_VARIANT = new RegExp(`[${VARIANTS}]`, 'g');

/** Writes letters and digits in one way, as the searched text has them. */
export const toPlainText = (text: string) =>
  text.replace(ANY_VARIANT, (character) => PLAIN[VARIANTS.indexOf(character)]);

/** LIKE patterns, one for each word of the query. */
export function searchPatterns(query: string): string[] {
  return (
    toPlainText(query)
      // A zero-width non-joiner separates words like a space does. No word
      // contains either, so the searched text can keep whichever it has.
      .split(/[\s\u200c]+/)
      .filter(Boolean)
      .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`)
  );
}

/**
 * Matches rows whose texts together contain every word of the query, in any
 * order. Undefined when the query has no word.
 */
export function matchesSearch(
  query: string,
  texts: SQLChunk[],
): SQL | undefined {
  const searched = sql`translate(
    concat_ws(E'\n', ${sql.join(texts, sql`, `)}),
    ${VARIANTS}, ${PLAIN}
  )`;
  return and(
    ...searchPatterns(query).map((pattern) => ilike(searched, pattern)),
  );
}

/** The items of a text array, as one text for matchesSearch. */
export const joined = (items: SQLChunk): SQL =>
  sql`array_to_string(${items}, E'\n')`;
