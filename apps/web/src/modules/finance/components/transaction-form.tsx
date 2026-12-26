"use client";

import { useState } from "react";
import messages from "@/messages/fa.json";
import type { IsoDate } from "@/modules/calendar/jalali";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, SelectField, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { parseAmount, toAmountInput } from "../money";
import {
  TRANSACTION_TYPES,
  type Account,
  type Category,
  type Currency,
  type Transaction,
  type TransactionType,
} from "../types";
import { AmountField } from "./amount-field";

const t = messages.transactions;
const DEFAULT_CURRENCY: Currency = "IRR";

interface TransactionFormProps {
  transaction?: Transaction;
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
  onClose: () => void;
}

type Errors = Partial<
  Record<"accountId" | "toAccountId" | "amount" | "toAmount", string>
>;

export function TransactionForm({
  transaction,
  accounts,
  categories,
  today,
  onClose,
}: TransactionFormProps) {
  const currencyOf = (id: string | null) =>
    accounts.find((account) => account.id === id)?.currency ?? DEFAULT_CURRENCY;
  const initialAmount = (amount: number | null, accountId: string | null) =>
    amount === null ? "" : toAmountInput(amount, currencyOf(accountId));

  const openAccounts = accounts.filter((account) => !account.archived);

  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? "expense",
  );
  const [accountId, setAccountId] = useState(
    transaction?.accountId ??
      (openAccounts.length === 1 ? openAccounts[0].id : ""),
  );
  const [toAccountId, setToAccountId] = useState(
    transaction?.toAccountId ?? "",
  );
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "");
  const [amount, setAmount] = useState(
    initialAmount(transaction?.amount ?? null, accountId),
  );
  const [toAmount, setToAmount] = useState(
    initialAmount(transaction?.toAmount ?? null, toAccountId),
  );
  const [occurredOn, setOccurredOn] = useState(
    transaction?.occurredOn ?? today,
  );
  const [description, setDescription] = useState(
    transaction?.description ?? "",
  );
  const [errors, setErrors] = useState<Errors>({});
  const { mutate, pending, error } = useMutation();

  const isTransfer = type === "transfer";
  const currency = currencyOf(accountId);
  const toCurrency = currencyOf(toAccountId);
  const needsToAmount =
    isTransfer &&
    accountId !== "" &&
    toAccountId !== "" &&
    currency !== toCurrency;

  // Archived items stay available only where this transaction already uses them.
  const accountOptions = [
    { value: "", label: t.choose },
    ...accounts
      .filter(
        (account) =>
          !account.archived ||
          account.id === transaction?.accountId ||
          account.id === transaction?.toAccountId,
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
          category.kind === type &&
          (!category.archived || category.id === transaction?.categoryId),
      )
      .map((category) => ({ value: category.id, label: category.name })),
  ];

  async function submit() {
    const parsedAmount = parseAmount(amount, currency);
    const parsedToAmount = parseAmount(toAmount, toCurrency);
    const nextErrors: Errors = {};

    if (!accountId) nextErrors.accountId = messages.errors.select;
    if (!parsedAmount || parsedAmount < 0) {
      nextErrors.amount = messages.errors.amount;
    }
    if (isTransfer && !toAccountId) {
      nextErrors.toAccountId = messages.errors.select;
    } else if (isTransfer && toAccountId === accountId) {
      nextErrors.toAccountId = messages.errors.sameAccount;
    }
    if (needsToAmount && (!parsedToAmount || parsedToAmount < 0)) {
      nextErrors.toAmount = messages.errors.amount;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = {
      type,
      accountId,
      amount: parsedAmount,
      occurredOn,
      description,
      ...(isTransfer
        ? { toAccountId, ...(needsToAmount && { toAmount: parsedToAmount }) }
        : { categoryId: categoryId || null }),
    };
    const saved = transaction
      ? await mutate({
          method: "PUT",
          path: `/finance/transactions/${transaction.id}`,
          body,
        })
      : await mutate({
          method: "POST",
          path: "/finance/transactions",
          body: { id: newId, ...body },
          conflict: t.conflict,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={transaction ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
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
                  checked={type === option}
                  onChange={() => {
                    setType(option);
                    setCategoryId("");
                  }}
                />
                {t.types[option]}
              </label>
            ))}
          </div>
        </fieldset>
        <SelectField
          label={isTransfer ? t.fromAccount : t.account}
          value={accountId}
          onChange={setAccountId}
          options={accountOptions}
          error={errors.accountId}
        />
        {isTransfer && (
          <SelectField
            label={t.toAccount}
            value={toAccountId}
            onChange={setToAccountId}
            options={accountOptions}
            error={errors.toAccountId}
          />
        )}
        <AmountField
          label={t.amount}
          currency={currency}
          value={amount}
          onChange={setAmount}
          error={errors.amount}
        />
        {needsToAmount && (
          <AmountField
            label={t.toAmount}
            currency={toCurrency}
            value={toAmount}
            onChange={setToAmount}
            error={errors.toAmount}
          />
        )}
        {!isTransfer && (
          <SelectField
            label={t.category}
            value={categoryId}
            onChange={setCategoryId}
            options={categoryOptions}
          />
        )}
        <JalaliDateField
          label={t.date}
          value={occurredOn}
          onChange={setOccurredOn}
        />
        <TextField
          label={t.description}
          value={description}
          onChange={setDescription}
          maxLength={1000}
        />
      </Form>
    </Dialog>
  );
}
