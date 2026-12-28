import type { ReactNode } from "react";
import { toPersianDigits } from "@plms/shared/digits";
import { budgetProgress, type Budget } from "@plms/shared/finance/budgets";
import messages from "@plms/shared/messages";
import { Money } from "./money";

const t = messages.budgets;
const PERCENT_SIGN = "\u066a";

interface BudgetItemProps {
  budget: Budget;
  name: string;
  /** The name with the currency, for screen readers. */
  label: string;
  /** The buttons. */
  children: ReactNode;
}

export function BudgetItem({ budget, name, label, children }: BudgetItemProps) {
  const { amount, spent, currency } = budget;
  const { left, percent } = budgetProgress(budget);
  const isExceeded = left < 0;
  const percentText = `${toPersianDigits(percent)}${PERCENT_SIGN}`;
  const filled = Math.min(percent, 100);

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-center gap-x-4">
        <p className="min-w-0 flex-1 basis-28 font-medium wrap-anywhere">
          {name}
        </p>
        <div className="flex flex-wrap">{children}</div>
      </div>
      <div className="my-2 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label={`${t.progress} ${label}`}
          aria-valuenow={filled}
          aria-valuetext={percentText}
          className="h-2.5 flex-1 overflow-hidden rounded-full border border-border bg-muted"
        >
          <div
            className={`h-full ${isExceeded ? "bg-danger" : "bg-primary"}`}
            style={{ width: `${filled}%` }}
          />
        </div>
        <span aria-hidden className="text-sm text-subtle">
          {percentText}
        </span>
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
        <p className="text-subtle">
          {t.spent} <Money amount={spent} currency={currency} /> {t.of}{" "}
          <Money amount={amount} currency={currency} />
        </p>
        <p className={`font-medium ${isExceeded ? "text-danger" : ""}`}>
          {isExceeded ? t.exceeded : t.left}{" "}
          <Money amount={Math.abs(left)} currency={currency} />
        </p>
      </div>
    </li>
  );
}
