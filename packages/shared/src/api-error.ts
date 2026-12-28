import messages from "./messages/fa.json";

/** Texts for answers whose meaning depends on the request. */
export interface ErrorTexts {
  /** Shown when the API answers 409. */
  conflict?: string;
  /** Shown when the API answers 401. By default, that the session has ended. */
  unauthorized?: string;
}

export function errorMessage(
  status: number,
  { conflict, unauthorized }: ErrorTexts = {},
): string {
  if (status === 401) return unauthorized ?? messages.errors.signedOut;
  if (status === 429) return messages.errors.tooMany;
  if (status === 409 && conflict) return conflict;
  if (status === 400) return messages.errors.invalid;
  if (status === 404) return messages.errors.notFound;
  if (status >= 500) return messages.errors.network;
  return messages.errors.unknown;
}
