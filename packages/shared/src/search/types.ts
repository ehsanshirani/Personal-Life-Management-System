import type { IsoDate } from "../calendar/jalali";
import type { Recurrence } from "../events/types";
import type {
  Account,
  Category,
  Currency,
  Transaction,
} from "../finance/types";
import type { Task } from "../tasks/types";

/** In the order in which the results are shown. */
export const SEARCH_KINDS = [
  "transactions",
  "planned",
  "tasks",
  "events",
  "notes",
  "accounts",
  "categories",
] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

export interface FoundTransaction extends Omit<Transaction, "toAccountId"> {
  currency: Currency;
  accountName: string;
  toCurrency: Currency | null;
  toAccountName: string | null;
  categoryName: string | null;
}

export interface FoundPlanned {
  id: string;
  title: string;
  type: Transaction["type"];
  amount: number;
  currency: Currency;
  /** The next due date that is open. Null when the plan is over. */
  nextOn: IsoDate | null;
}

export type FoundTask = Pick<Task, "id" | "title" | "status" | "dueOn">;

export interface FoundEvent {
  id: string;
  title: string;
  /** The first date, also of a recurring event. */
  startOn: IsoDate;
  recurrence: Recurrence | null;
}

export interface FoundNote {
  id: string;
  /** The title, or the start of the body when there is none. */
  text: string;
  /** An instant. */
  updatedAt: string;
}

export type FoundAccount = Omit<Account, "openingBalance" | "balance">;

interface Found<Item> {
  items: Item[];
  /** How many there are, also beyond the items. */
  total: number;
}

export interface SearchResults {
  transactions: Found<FoundTransaction>;
  planned: Found<FoundPlanned>;
  tasks: Found<FoundTask>;
  events: Found<FoundEvent>;
  notes: Found<FoundNote>;
  accounts: Found<FoundAccount>;
  categories: Found<Category>;
}
