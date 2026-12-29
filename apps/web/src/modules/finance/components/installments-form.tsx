"use client";

import { useState } from "react";
import { formatDate, type IsoDate } from "@plms/shared/calendar/jalali";
import {
  installmentsSum,
  lastInstallmentOn,
  newDebtTransfer,
  readCount,
  readInstallments,
  type InstallmentsErrors,
  type InstallmentsInput,
} from "@plms/shared/finance/debts";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { AmountField } from "./amount-field";
import { DebtRemaining } from "./debt-remaining";
import { DebtTransferFields } from "./debt-transfer-fields";
import { Money } from "./money";

const t = messages.debts;

interface InstallmentsFormProps {
  debt: Account;
  /** Those that the money can come from or go to. */
  accounts: Account[];
  today: IsoDate;
  onClose: () => void;
}

/** Makes one planned transfer that repeats every Jalali month. */
export function InstallmentsForm({
  debt,
  accounts,
  today,
  onClose,
}: InstallmentsFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState<InstallmentsInput>(() => ({
    ...newDebtTransfer(accounts),
    title: `${t.installment} ${debt.name}`,
    count: "",
    startOn: today,
    reminders: [],
  }));
  const [errors, setErrors] = useState<InstallmentsErrors>({});
  const { mutate, pending, error } = useMutation();
  const change = (part: Partial<InstallmentsInput>) =>
    setInput((current) => ({ ...current, ...part }));
  const count = readCount(input.count);
  const sum = installmentsSum(input, debt);

  async function submit() {
    const { errors, body } = readInstallments(input, debt, accounts);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate({
      method: "POST",
      path: "/finance/planned",
      body: { id, ...body },
      conflict: messages.planned.conflict,
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.plan} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <DebtRemaining debt={debt} />
        <p className="text-sm text-subtle">{t.planHint}</p>
        <TextField
          label={messages.planned.name}
          value={input.title}
          onChange={(title) => change({ title })}
          error={errors.title}
          maxLength={200}
        />
        <AmountField
          label={t.installmentAmount}
          currency={debt.currency}
          value={input.amount}
          onChange={(amount) => change({ amount })}
          error={errors.amount}
        />
        <div>
          <TextField
            numeric
            label={t.count}
            value={input.count}
            onChange={(count) => change({ count })}
            error={errors.count}
            hint={
              count !== null &&
              `${t.lastOn}: ${formatDate(lastInstallmentOn(input.startOn, count))}`
            }
            maxLength={3}
          />
          <div role="status" className="text-sm">
            {sum !== null && (
              <p className="mt-1.5">
                {t.sum}: <Money amount={sum} currency={debt.currency} />
              </p>
            )}
            {sum !== null && sum > Math.abs(debt.balance) && (
              <p className="mt-1 font-medium">{t.sumOver}</p>
            )}
          </div>
        </div>
        <JalaliDateField
          label={t.firstOn}
          value={input.startOn}
          onChange={(startOn) => change({ startOn })}
        />
        <DebtTransferFields
          input={input}
          onChange={change}
          currency={debt.currency}
          isOutgoing={debt.balance < 0}
          accounts={accounts}
          errors={errors}
        />
        <ReminderField
          allDay
          value={input.reminders}
          onChange={(reminders) => change({ reminders })}
        />
      </Form>
    </Dialog>
  );
}
