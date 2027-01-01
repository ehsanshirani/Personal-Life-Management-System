import type { IsoDate } from "../calendar/jalali";
import type { Account, Category, Currency } from "../finance/types";

export const CAPTURE_KINDS = [
  "expense",
  "income",
  "task",
  "event",
  "note",
] as const;
export type CaptureKind = (typeof CAPTURE_KINDS)[number];

export interface CaptureContext {
  today: IsoDate;
  /** Without debts and archived accounts. */
  accounts: Account[];
  categories: Category[];
}

/** What a sentence seems to mean. Nothing is stored before the user confirms. */
export interface Capture {
  /** The most likely kind. The user can choose another one. */
  kind: CaptureKind;
  /** The sentence without the parts that are in the other fields. */
  title: string;
  /** Null when the sentence names no day. */
  date: IsoDate | null;
  /** "HH:MM". Null when the sentence names no time. */
  time: string | null;
  amount: { minor: number; currency: Currency } | null;
  accountId: string | null;
  categoryId: string | null;
}
