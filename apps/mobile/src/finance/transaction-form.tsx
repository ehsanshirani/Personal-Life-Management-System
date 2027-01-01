import { today } from "@plms/shared/calendar/jalali";
import { accountOptions } from "@plms/shared/finance/accounts";
import {
  currencyOf,
  needsToAmount,
  readTransaction,
  toMoneyInput,
  type MoneyErrors,
  type TransactionInput,
} from "@plms/shared/finance/transaction-input";
import {
  TRANSACTION_TYPES,
  type Account,
  type Category,
} from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useMutation } from "@/api/use-mutation";
import { DateField } from "@/ui/date-field";
import { ChoiceField, PickerField, TextField } from "@/ui/fields";
import { FormScreen, useCloseForm } from "@/ui/form-screen";
import { AmountField } from "./amount-field";

const t = messages.transactions;

interface TransactionFormProps {
  accounts: Account[];
  categories: Category[];
  initial?: TransactionInput;
  onSaved?: () => void;
}

export function TransactionForm({
  accounts,
  categories,
  initial,
  onSaved,
}: TransactionFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => randomUUID());
  const [input, setInput] = useState<TransactionInput>(
    () =>
      initial ?? {
        ...toMoneyInput(accounts),
        occurredOn: today(),
        description: "",
      },
  );
  const [errors, setErrors] = useState<MoneyErrors>({});
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();
  const change = (part: Partial<TransactionInput>) =>
    setInput((current) => ({ ...current, ...part }));

  const isTransfer = input.type === "transfer";
  const accountChoices = [
    { value: "", label: t.choose },
    ...accountOptions(accounts),
  ];
  const categoryOptions = [
    { value: "", label: t.uncategorized },
    ...categories
      .filter((category) => category.kind === input.type)
      .map((category) => ({ value: category.id, label: category.name })),
  ];

  async function submit() {
    const { errors, body } = readTransaction(input, accounts);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate(
      {
        method: "POST",
        path: "/finance/transactions",
        body: { id, ...body },
      },
      { conflict: t.conflict },
    );
    if (!saved) return;
    onSaved?.();
    closeForm();
  }

  return (
    <FormScreen title={t.new} pending={pending} error={error} onSubmit={submit}>
      <ChoiceField
        label={t.type}
        value={input.type}
        onChange={(type) => change({ type, categoryId: "" })}
        options={TRANSACTION_TYPES.map((value) => ({
          value,
          label: t.types[value],
        }))}
      />
      <PickerField
        label={isTransfer ? t.fromAccount : t.account}
        value={input.accountId}
        onChange={(accountId) => change({ accountId })}
        options={accountChoices}
        error={errors.accountId}
      />
      {isTransfer && (
        <PickerField
          label={t.toAccount}
          value={input.toAccountId}
          onChange={(toAccountId) => change({ toAccountId })}
          options={accountChoices}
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
        <PickerField
          label={t.category}
          value={input.categoryId}
          onChange={(categoryId) => change({ categoryId })}
          options={categoryOptions}
        />
      )}
      <DateField
        label={t.date}
        value={input.occurredOn}
        onChange={(occurredOn) => change({ occurredOn })}
      />
      <TextField
        label={t.description}
        value={input.description}
        onChangeText={(description) => change({ description })}
        maxLength={1000}
      />
    </FormScreen>
  );
}
