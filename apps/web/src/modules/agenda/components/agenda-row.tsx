import Link from "next/link";
import {
  AGENDA_KINDS,
  agendaTitle,
  type AgendaItem,
} from "@plms/shared/agenda/agenda";
import { formatDate, type IsoDate } from "@plms/shared/calendar/jalali";
import { formatRecurrence, formatTime } from "@plms/shared/events/types";
import { currencyOf } from "@plms/shared/finance/transaction-input";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { formatTaskDetails } from "@plms/shared/tasks/types";
import { tasksHref } from "@/modules/tasks/href";
import { calendarHref } from "../href";
import { KindMark } from "./kind-mark";
import { PaymentAmount } from "./payment-amount";

interface AgendaRowProps {
  item: AgendaItem;
  accounts: Account[];
  today: IsoDate;
  /** For a list that is not grouped by day. */
  showDate?: boolean;
}

/** The whole row is the link, so it is easy to touch. */
export function AgendaRow({ item, accounts, today, showDate }: AgendaRowProps) {
  const isOverdue = item.kind !== "event" && item.date < today;
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex items-center gap-2">
          <KindMark kind={item.kind} />
          <Link
            href={hrefOf(item)}
            className="min-w-0 font-medium wrap-anywhere after:absolute after:inset-0 hover:underline"
          >
            {agendaTitle(item)}
          </Link>
        </p>
        <p className="text-sm text-subtle wrap-anywhere">
          {messages.agenda.kinds[item.kind]}
          {isOverdue && !showDate && (
            <>
              {" · "}
              <span className="font-medium text-danger">
                {messages.agenda.overdue}
              </span>
            </>
          )}
          {showDate && ` · ${messages.planned.dueOn}: ${formatDate(item.date)}`}
          {detailsOf(item).map((detail) => ` · ${detail}`)}
        </p>
      </div>
      {item.kind === "payment" && (
        <PaymentAmount
          planned={item.planned}
          currency={currencyOf(accounts, item.planned.accountId)}
        />
      )}
    </li>
  );
}

function hrefOf(item: AgendaItem): string {
  switch (item.kind) {
    case "event":
      return calendarHref({ kinds: [...AGENDA_KINDS], day: item.date });
    case "task":
      return tasksHref("open");
    case "payment":
      return "/finance/planned";
  }
}

function detailsOf(item: AgendaItem): string[] {
  switch (item.kind) {
    case "event": {
      const { recurrence } = item.event;
      const time = formatTime(item.occurrence);
      return recurrence ? [time, formatRecurrence(recurrence)] : [time];
    }
    case "task": {
      // The due date is the day of the list, or is already shown.
      const details = formatTaskDetails({ ...item.task, dueOn: null });
      return details ? [details] : [];
    }
    case "payment":
      return [messages.transactions.types[item.planned.type]];
  }
}
