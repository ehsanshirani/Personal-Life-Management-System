import type { ReactNode } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatPlannedDetails,
  type PlannedTransaction,
} from "@plms/shared/finance/planned";
import { currencyOf } from "@plms/shared/finance/transaction-input";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { Money } from "./money";
import { AMOUNT_COLOR } from "./transaction-list";

interface PlannedItemProps {
  planned: PlannedTransaction;
  accounts: Account[];
  today: IsoDate;
  /** The buttons. */
  children: ReactNode;
}

export function PlannedItem({
  planned,
  accounts,
  today,
  children,
}: PlannedItemProps) {
  const isOverdue = planned.nextOn !== null && planned.nextOn < today;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="min-w-0 flex-1 basis-52">
        <p className="font-medium wrap-anywhere">{planned.title}</p>
        <p className="text-sm text-subtle wrap-anywhere">
          {isOverdue && (
            <>
              <span className="font-medium text-danger">
                {messages.planned.overdue}
              </span>
              {" · "}
            </>
          )}
          {formatPlannedDetails(planned, accounts)}
        </p>
      </div>
      <div className="flex flex-col items-end">
        <Money
          amount={planned.amount}
          currency={currencyOf(accounts, planned.accountId)}
          className={`font-bold ${AMOUNT_COLOR[planned.type]}`}
        />
        <span className="text-sm text-subtle">
          {messages.transactions.types[planned.type]}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1">{children}</div>
    </li>
  );
}
