"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatPlannedDetails,
  hasTwoAmounts,
  readRecord,
  type OpenPlanned,
  type RecordInput,
} from "@plms/shared/finance/planned";
import {
  currencyOf,
  toMoneyInput,
} from "@plms/shared/finance/transaction-input";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { Dialog } from "@/shared/components/dialog";
import { Form } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { AmountField } from "./amount-field";

const t = messages.planned;

interface RecordFormProps {
  planned: OpenPlanned;
  accounts: Account[];
  today: IsoDate;
  onClose: () => void;
}

/** Turns the next due date into a transaction. */
export function RecordForm({
  planned,
  accounts,
  today,
  onClose,
}: RecordFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState<RecordInput>(() => {
    const { amount, toAmount } = toMoneyInput(accounts, planned);
    return { amount, toAmount, occurredOn: today };
  });
  const [errors, setErrors] = useState<{ amount?: string; toAmount?: string }>(
    {},
  );
  const { mutate, pending, error } = useMutation();
  const change = (part: Partial<RecordInput>) =>
    setInput((current) => ({ ...current, ...part }));

  async function submit() {
    const { errors, body } = readRecord(input, planned, accounts);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate({
      method: "POST",
      path: `/finance/planned/${planned.id}/record`,
      body: { id, ...body },
      conflict: t.settled,
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.recordTitle} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        submitLabel={t.record}
        pending={pending}
        error={error}
      >
        <div>
          <p className="font-medium wrap-anywhere">{planned.title}</p>
          <p className="text-sm text-subtle wrap-anywhere">
            {formatPlannedDetails(planned, accounts)}
          </p>
        </div>
        <AmountField
          label={messages.transactions.amount}
          currency={currencyOf(accounts, planned.accountId)}
          value={input.amount}
          onChange={(amount) => change({ amount })}
          error={errors.amount}
        />
        {hasTwoAmounts(planned, accounts) && (
          <AmountField
            label={messages.transactions.toAmount}
            currency={currencyOf(accounts, planned.toAccountId)}
            value={input.toAmount}
            onChange={(toAmount) => change({ toAmount })}
            error={errors.toAmount}
          />
        )}
        <JalaliDateField
          label={t.occurredOn}
          value={input.occurredOn}
          onChange={(occurredOn) => change({ occurredOn })}
        />
      </Form>
    </Dialog>
  );
}
