import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate, type IsoDate } from "@plms/shared/calendar/jalali";
import { debtStatus } from "@plms/shared/finance/debts";
import type { OpenPlanned } from "@plms/shared/finance/planned";
import { currencyOf } from "@plms/shared/finance/transaction-input";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { quietButton, secondaryButton } from "@/shared/components/styles";
import { transactionsHref } from "../transaction-filter";
import { Money } from "./money";

const t = messages.debts;

interface DebtItemProps {
  debt: Account;
  installment?: OpenPlanned;
  accounts: Account[];
  today: IsoDate;
  onRecord: (installment: OpenPlanned) => void;
  /** The buttons. */
  children: ReactNode;
}

export function DebtItem({
  debt,
  installment,
  accounts,
  today,
  onRecord,
  children,
}: DebtItemProps) {
  return (
    <li className="flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere">{debt.name}</p>
          <p className="text-sm text-subtle">
            {t.directions[debtStatus(debt)]}
            {debt.archived && ` · ${messages.common.archived}`}
          </p>
        </div>
        {debt.balance !== 0 && (
          <Money
            amount={Math.abs(debt.balance)}
            currency={debt.currency}
            className="text-lg font-bold"
          />
        )}
      </div>

      {installment && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted p-3">
          <div className="min-w-0 flex-1 basis-44 text-sm">
            <p className="font-medium wrap-anywhere">
              {t.nextInstallment}: {installment.title}
            </p>
            <p className="text-subtle">
              {installment.nextOn < today && (
                <>
                  <span className="font-medium text-danger">
                    {messages.planned.overdue}
                  </span>
                  {" · "}
                </>
              )}
              {formatDate(installment.nextOn)}
              {" · "}
              <Money
                amount={installment.amount}
                currency={currencyOf(accounts, installment.accountId)}
              />
            </p>
          </div>
          <button
            type="button"
            className={secondaryButton}
            aria-label={`${t.recordInstallment}: ${installment.title}`}
            onClick={() => onRecord(installment)}
          >
            {t.recordInstallment}
          </button>
        </div>
      )}

      <div className="-ms-3 flex flex-wrap items-center">
        {children}
        <Link
          href={transactionsHref({ month: null, accountId: debt.id, page: 1 })}
          className={quietButton}
          aria-label={`${t.history}: ${debt.name}`}
        >
          {t.history}
        </Link>
      </div>
    </li>
  );
}
