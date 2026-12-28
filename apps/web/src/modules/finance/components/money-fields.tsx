"use client";

import {
  currencyOf,
  needsToAmount,
  type MoneyErrors,
  type MoneyInput,
} from "@plms/shared/finance/transaction-input";
import {
  TRANSACTION_TYPES,
  type Account,
  type Category,
} from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { SelectField } from "@/shared/components/form";
import { AmountField } from "./amount-field";

const t = messages.transactions;

interface MoneyFieldsProps {
  input: MoneyInput;
  onChange: (input: MoneyInput) => void;
  /** What is being edited. Its archived items stay available. */
  stored?: {
    accountId: string;
    toAccountId: string | null;
    categoryId: string | null;
  };
  accounts: Account[];
  categories: Category[];
  errors: MoneyErrors;
}

/** Type, accounts, amounts, and category of a recorded or planned transaction. */
export function MoneyFields({
  input,
  onChange,
  stored,
  accounts,
  categories,
  errors,
}: MoneyFieldsProps) {
  const change = (part: Partial<MoneyInput>) => onChange({ ...input, ...part });
  const isTransfer = input.type === "transfer";

  const accountOptions = [
    { value: "", label: t.choose },
    ...accounts
      .filter(
        (account) =>
          !account.archived ||
          account.id === stored?.accountId ||
          account.id === stored?.toAccountId,
      )
      .map((account) => ({
        value: account.id,
        label: `${account.name} (${messages.currency[account.currency]})`,
      })),
  ];
  const categoryOptions = [
    { value: "", label: t.uncategorized },
    ...categories
      .filter(
        (category) =>
          category.kind === input.type &&
          (!category.archived || category.id === stored?.categoryId),
      )
      .map((category) => ({ value: category.id, label: category.name })),
  ];

  return (
    <>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t.type}</legend>
        <div className="grid grid-cols-3 gap-2">
          {TRANSACTION_TYPES.map((option) => (
            <label
              key={option}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
            >
              <input
                type="radio"
                name="type"
                className="sr-only"
                checked={input.type === option}
                onChange={() => change({ type: option, categoryId: "" })}
              />
              {t.types[option]}
            </label>
          ))}
        </div>
      </fieldset>
      <SelectField
        label={isTransfer ? t.fromAccount : t.account}
        value={input.accountId}
        onChange={(accountId) => change({ accountId })}
        options={accountOptions}
        error={errors.accountId}
      />
      {isTransfer && (
        <SelectField
          label={t.toAccount}
          value={input.toAccountId}
          onChange={(toAccountId) => change({ toAccountId })}
          options={accountOptions}
          error={errors.toAccountId}
        />
      )}
      <AmountField
        label={t.amount}
        currency={currencyOf(accounts, input.accountId)}
        value={input.amount}
        onChange={(amount) => change({ amount })}
        error={errors.amount}
      />
      {needsToAmount(input, accounts) && (
        <AmountField
          label={t.toAmount}
          currency={currencyOf(accounts, input.toAccountId)}
          value={input.toAmount}
          onChange={(toAmount) => change({ toAmount })}
          error={errors.toAmount}
        />
      )}
      {!isTransfer && (
        <SelectField
          label={t.category}
          value={input.categoryId}
          onChange={(categoryId) => change({ categoryId })}
          options={categoryOptions}
        />
      )}
    </>
  );
}
