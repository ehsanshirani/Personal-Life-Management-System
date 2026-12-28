"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import {
  readTransaction,
  toMoneyInput,
  type MoneyErrors,
} from "@plms/shared/finance/transaction-input";
import type {
  Account,
  Category,
  Transaction,
} from "@plms/shared/finance/types";
import { MoneyFields } from "./money-fields";

const t = messages.transactions;

interface TransactionFormProps {
  transaction?: Transaction;
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
  onClose: () => void;
}

export function TransactionForm({
  transaction,
  accounts,
  categories,
  today,
  onClose,
}: TransactionFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [money, setMoney] = useState(() => toMoneyInput(accounts, transaction));
  const [occurredOn, setOccurredOn] = useState(
    transaction?.occurredOn ?? today,
  );
  const [description, setDescription] = useState(
    transaction?.description ?? "",
  );
  const [errors, setErrors] = useState<MoneyErrors>({});
  const { mutate, pending, error } = useMutation();

  async function submit() {
    const { errors, body } = readTransaction(
      { ...money, occurredOn, description },
      accounts,
    );
    setErrors(errors);
    if (!body) return;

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
        <MoneyFields
          input={money}
          onChange={setMoney}
          stored={transaction}
          accounts={accounts}
          categories={categories}
          errors={errors}
        />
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
