import messages from "@plms/shared/messages";

const t = messages.settings.password;

/** The same limit as the API. */
const MIN_LENGTH = 10;

export interface PasswordInput {
  current: string;
  next: string;
  repeated: string;
}

/** What the user has to correct before the API is asked. */
export function passwordErrors({ current, next, repeated }: PasswordInput) {
  const errors: Partial<Record<keyof PasswordInput, string>> = {};
  if (!current) errors.current = messages.errors.required;
  if (next.length < MIN_LENGTH) {
    errors.next = next ? t.tooShort : messages.errors.required;
  }
  if (repeated !== next) errors.repeated = t.different;
  if (!repeated) errors.repeated = messages.errors.required;
  return errors;
}
