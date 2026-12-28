/** The limits of the API. */
const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 50;

/** Reads tags that are separated with a Latin or a Persian comma. */
export function parseTags(text: string): string[] {
  const tags = text.split(/[,\u060c]/).map((tag) => tag.trim());
  return [...new Set(tags.filter(Boolean))];
}

export function formatTags(tags: string[]): string {
  return tags.join("\u060c ");
}

export function areTagsValid(tags: string[]): boolean {
  return (
    tags.length <= MAX_TAGS && tags.every((tag) => tag.length <= MAX_TAG_LENGTH)
  );
}
