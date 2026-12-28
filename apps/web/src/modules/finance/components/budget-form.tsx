"use client";

import { useState } from "react";
import {
  formatMonth,
  fromIsoDate,
  monthRange,
  type JalaliMonth,
} from "@plms/shared/calendar/jalali";
import {
  budgetChoices,
  budgetName,
  readBudget,
  toBudgetTarget,
  type Budget,
  type BudgetErrors,
  type BudgetInput,
} from "@plms/shared/finance/budgets";
import { toAmountInput } from "@plms/shared/finance/money";
import {
  CURRENCIES,
  type Account,
  type Category,
} from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { Dialog } from "@/shared/components/dialog";
import { Form, SelectField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { AmountField } from "./amount-field";

const t = messages.budgets;

interface BudgetFormProps {
  budget?: Budget;
  /** All budgets of the month. What has one is not offered again. */
  budgets: Budget[];
  categories: Category[];
  accounts: Account[];
  /** The limit holds from this month on. */
  month: JalaliMonth;
  onClose: () => void;
}

export function BudgetForm({
  budget,
  budgets,
  categories,
  accounts,
  month,
  onClose,
}: BudgetFormProps) {
  const used = CURRENCIES.filter((currency) =>
    accounts.some((account) => account.currency === currency),
  );
  const currencies = used.length > 0 ? used : CURRENCIES;
  const [input, setInput] = useState<BudgetInput>(() =>
    budget
      ? {
          target: toBudgetTarget(budget),
          currency: budget.currency,
          amount: toAmountInput(budget.amount, budget.currency),
        }
      : { target: "", currency: currencies[0], amount: "" },
  );
  const [errors, setErrors] = useState<BudgetErrors>({});
  const { mutate, pending, error } = useMutation();
  const change = (part: Partial<BudgetInput>) =>
    setInput({ ...input, ...part });
  const choices = budgetChoices(budgets, categories, input.currency);

  async function submit() {
    const { errors: found, body } = readBudget(input);
    setErrors(found);
    if (!body) return;
    const saved = await mutate({
      method: "PUT",
      path: "/finance/budgets",
      body: { ...body, startsOn: monthRange(month).from },
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={budget ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        {budget ? (
          <p className="font-medium wrap-anywhere">
            {budgetName(budget, categories)}
          </p>
        ) : (
          <>
            {currencies.length > 1 && (
              <SelectField
                label={messages.accounts.currency}
                value={input.currency}
                onChange={(currency) => change({ currency, target: "" })}
                options={currencies.map((value) => ({
                  value,
                  label: messages.currency[value],
                }))}
              />
            )}
            <SelectField
              label={t.target}
              value={input.target}
              onChange={(target) => change({ target })}
              options={[
                { value: "", label: messages.transactions.choose },
                ...choices,
              ]}
              hint={choices.length === 0 && t.nothingLeft}
              error={errors.target}
            />
          </>
        )}
        <AmountField
          label={t.limit}
          currency={input.currency}
          value={input.amount}
          onChange={(amount) => change({ amount })}
          error={errors.amount}
        />
        <p className="text-sm text-subtle">
          {(budget ? t.changeHint : t.repeatHint).replace(
            "{month}",
            formatMonth(month),
          )}
        </p>
        {budget?.nextStartsOn && (
          <p className="text-sm text-subtle">
            {t.laterHint.replace(
              "{month}",
              formatMonth(fromIsoDate(budget.nextStartsOn)),
            )}
          </p>
        )}
      </Form>
    </Dialog>
  );
}
