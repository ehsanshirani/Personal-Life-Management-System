const PERSIAN_ZERO = 0x06f0;

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) =>
    String.fromCharCode(PERSIAN_ZERO + Number(digit)),
  );
}

/** Accepts Persian (U+06F0) and Arabic (U+0660) digits. */
export function toLatinDigits(value: string): string {
  return value.replace(/[\u06f0-\u06f9\u0660-\u0669]/g, (digit) =>
    String(digit.charCodeAt(0) & 0xf),
  );
}
