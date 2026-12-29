"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  isOverpaid,
  newDebtTransfer,
  readPayment,
  type DebtTransferErrors,
  type DebtTransferInput,
} from "@plms/shared/finance/debts";
import { toAmountInput } from "@plms/shared/finance/money";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { Dialog } from "@/shared/components/dialog";
import { Form } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { AmountField } from "./amount-field";
import { DebtRemaining } from "./debt-remaining";
import { DebtTransferFields } from "./debt-transfer-fields";

const t = messages.debts;

interface DebtPaymentFormProps {
  debt: Account;
  /** Those that the money can come from or go to. */
  accounts: Account[];
  today: IsoDate;
  onClose: () => void;
}

export function DebtPaymentForm({
  debt,
  accounts,
  today,
  onClose,
}: DebtPaymentFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState(() =>
    newDebtTransfer(
      accounts,
      toAmountInput(Math.abs(debt.balance), debt.currency),
    ),
  );
  const [occurredOn, setOccurredOn] = useState(today);
  const [errors, setErrors] = useState<DebtTransferErrors>({});
  const { mutate, pending, error } = useMutation();
  const change = (part: Partial<DebtTransferInput>) =>
    setInput((current) => ({ ...current, ...part }));

  async function submit() {
    const { errors, body } = readPayment(
      { ...input, occurredOn },
      debt,
      accounts,
    );
    setErrors(errors);
    if (!body) return;
    const saved = await mutate({
      method: "POST",
      path: "/finance/transactions",
      body: { id, ...body },
      conflict: messages.transactions.conflict,
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={debt.balance > 0 ? t.receive : t.pay} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <DebtRemaining debt={debt} />
        <div>
          <AmountField
            label={t.amount}
            currency={debt.currency}
            value={input.amount}
            onChange={(amount) => change({ amount })}
            error={errors.amount}
          />
          <div role="status" className="text-sm font-medium">
            {isOverpaid(input.amount, debt) && (
              <p className="mt-1.5">{t.overpaid}</p>
            )}
          </div>
        </div>
        <DebtTransferFields
          input={input}
          onChange={change}
          currency={debt.currency}
          isOutgoing={debt.balance < 0}
          accounts={accounts}
          errors={errors}
        />
        <JalaliDateField
          label={messages.transactions.date}
          value={occurredOn}
          onChange={setOccurredOn}
        />
      </Form>
    </Dialog>
  );
}
