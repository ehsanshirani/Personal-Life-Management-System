import { AGENDA_KINDS } from "@plms/shared/agenda/agenda";
import { formatDate, fromIsoDate, today } from "@plms/shared/calendar/jalali";
import { formatRecurrence } from "@plms/shared/events/types";
import { isDebt } from "@plms/shared/finance/accounts";
import type {
  Category,
  Currency,
  TransactionType,
} from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import type {
  FoundAccount,
  FoundEvent,
  FoundNote,
  FoundPlanned,
  FoundTask,
  FoundTransaction,
  SearchKind,
  SearchResults,
} from "@plms/shared/search/types";
import { calendarHref } from "@/modules/agenda/href";
import { transactionsHref } from "@/modules/finance/transaction-filter";
import { notesHref } from "@/modules/notes/note-filter";
import { tasksHref } from "@/modules/tasks/href";

interface MoneyAmount {
  amount: number;
  currency: Currency;
}

export interface RowMoney extends MoneyAmount {
  type: TransactionType;
  /** Of a transfer into another currency. */
  received?: MoneyAmount;
}

/** What one result shows, and the place where it is managed. */
export interface ResultRow {
  id: string;
  title: string;
  details: string[];
  href: string;
  money?: RowMoney;
}

export const resultRows = (
  results: SearchResults,
): Record<SearchKind, ResultRow[]> => ({
  transactions: results.transactions.items.map(transactionRow),
  planned: results.planned.items.map(plannedRow),
  tasks: results.tasks.items.map(taskRow),
  events: results.events.items.map(eventRow),
  notes: results.notes.items.map(noteRow),
  accounts: results.accounts.items.map(accountRow),
  categories: results.categories.items.map(categoryRow),
});

function transactionRow(found: FoundTransaction): ResultRow {
  const t = messages.transactions;
  const { type, amount, currency, toAmount, toCurrency } = found;
  const kind =
    type === "transfer"
      ? t.types.transfer
      : `${t.types[type]}: ${found.categoryName ?? t.uncategorized}`;
  const isExchange =
    toAmount !== null && toCurrency !== null && toCurrency !== currency;
  return {
    id: found.id,
    title: found.description || kind,
    details: [
      formatDate(found.occurredOn),
      ...(found.description ? [kind] : []),
      found.toAccountName
        ? `${t.from} ${found.accountName} ${t.to} ${found.toAccountName}`
        : found.accountName,
    ],
    href: transactionsHref({
      month: fromIsoDate(found.occurredOn),
      accountId: found.accountId,
      categoryId: found.categoryId ?? undefined,
      page: 1,
    }),
    money: {
      type,
      amount,
      currency,
      ...(isExchange && {
        received: { amount: toAmount, currency: toCurrency },
      }),
    },
  };
}

function plannedRow(found: FoundPlanned): ResultRow {
  const { id, title, type, amount, currency, nextOn } = found;
  const t = messages.planned;
  return {
    id,
    title,
    details: [
      messages.transactions.types[type],
      nextOn ? `${t.dueOn}: ${formatDate(nextOn)}` : t.finished,
    ],
    href: "/finance/planned",
    money: { type, amount, currency },
  };
}

function taskRow({ id, title, status, dueOn }: FoundTask): ResultRow {
  const t = messages.tasks;
  const isClosed = status === "done" || status === "canceled";
  return {
    id,
    title,
    details: [
      t.statuses[status],
      ...(dueOn ? [`${t.dueOn}: ${formatDate(dueOn)}`] : []),
    ],
    href: tasksHref(isClosed ? status : "open"),
  };
}

function eventRow({ id, title, startOn, recurrence }: FoundEvent): ResultRow {
  return {
    id,
    title,
    details: [
      formatDate(startOn),
      ...(recurrence ? [formatRecurrence(recurrence)] : []),
    ],
    href: calendarHref({ kinds: [...AGENDA_KINDS], day: startOn }),
  };
}

function noteRow({ id, text, updatedAt }: FoundNote): ResultRow {
  const changedOn = formatDate(today(new Date(updatedAt)));
  return {
    id,
    title: text,
    details: [`${messages.notes.updatedOn} ${changedOn}`],
    // A note has no page of its own, but its own words find it in the list.
    href: notesHref({ search: text, tag: "", page: 1 }),
  };
}

function accountRow(found: FoundAccount): ResultRow {
  return {
    id: found.id,
    title: found.name,
    details: [
      messages.accounts.types[found.type],
      messages.currency[found.currency],
      ...archivedDetail(found),
    ],
    href: isDebt(found) ? "/finance/debts" : "/finance/accounts",
  };
}

function categoryRow(found: Category): ResultRow {
  return {
    id: found.id,
    title: found.name,
    details: [messages.categories[found.kind], ...archivedDetail(found)],
    href: "/finance/categories",
  };
}

const archivedDetail = ({ archived }: { archived: boolean }) =>
  archived ? [messages.common.archived] : [];
