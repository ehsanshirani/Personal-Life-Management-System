"use client";

import Link from "next/link";
import { useState } from "react";
import type { JalaliMonth } from "@plms/shared/calendar/jalali";
import { budgetName, type Budget } from "@plms/shared/finance/budgets";
import type { Account, Category } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import {
  card,
  primaryButton,
  quietButton,
  secondaryButton,
} from "@/shared/components/styles";
import { BudgetForm } from "./budget-form";
import { BudgetItem } from "./budget-item";
import { BudgetRemoveDialog } from "./budget-remove-dialog";

const t = messages.budgets;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "remove"; budget: Budget } | null;

interface BudgetListProps {
  /** The budgets of the shown month. */
  budgets: Budget[];
  categories: Category[];
  accounts: Account[];
  month: JalaliMonth;
}

export function BudgetList({
  budgets,
  categories,
  accounts,
  month,
}: BudgetListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const hasCategory = categories.some(
    ({ kind, archived }) => kind === "expense" && !archived,
  );

  return (
    <>
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>

      {budgets.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty}</p>
      ) : (
        <>
          <ul className={`${card} divide-y divide-border`}>
            {budgets.map((budget) => {
              const name = budgetName(budget, categories);
              // A category can have a budget in more than one currency.
              const label = `${name} (${messages.currency[budget.currency]})`;
              return (
                <BudgetItem
                  key={`${budget.categoryId}-${budget.currency}`}
                  budget={budget}
                  name={name}
                  label={label}
                >
                  <button
                    type="button"
                    className={quietButton}
                    aria-label={`${messages.common.edit} ${label}`}
                    onClick={() => setDialog({ kind: "edit", budget })}
                  >
                    {messages.common.edit}
                  </button>
                  <button
                    type="button"
                    className={quietButton}
                    aria-label={`${messages.common.delete} ${label}`}
                    onClick={() => setDialog({ kind: "remove", budget })}
                  >
                    {messages.common.delete}
                  </button>
                </BudgetItem>
              );
            })}
          </ul>
          <p className="text-sm text-subtle">{t.note}</p>
        </>
      )}

      {!hasCategory && (
        <div className={`${card} flex flex-col items-start gap-3 p-4`}>
          <p>{t.needCategory}</p>
          <Link href="/finance/categories" className={secondaryButton}>
            {t.createCategory}
          </Link>
        </div>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <BudgetForm
          budget={dialog.kind === "edit" ? dialog.budget : undefined}
          budgets={budgets}
          categories={categories}
          accounts={accounts}
          month={month}
          onClose={close}
        />
      )}
      {dialog?.kind === "remove" && (
        <BudgetRemoveDialog
          budget={dialog.budget}
          name={budgetName(dialog.budget, categories)}
          month={month}
          onClose={close}
        />
      )}
    </>
  );
}
