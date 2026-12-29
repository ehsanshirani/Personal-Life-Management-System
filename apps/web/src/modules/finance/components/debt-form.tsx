"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  DEBT_DIRECTIONS,
  newDebtTransfer,
  readNewDebt,
  type NewDebtErrors,
  type NewDebtInput,
} from "@plms/shared/finance/debts";
import { CURRENCIES, type Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import { Dialog } from "@/shared/components/dialog";
import {
  CheckboxField,
  Form,
  SelectField,
  TextField,
} from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { AmountField } from "./amount-field";
import { DebtTransferFields } from "./debt-transfer-fields";

const t = messages.debts;

interface DebtFormProps {
  /** Those that the money can come from or go to. */
  accounts: Account[];
  today: IsoDate;
  onClose: () => void;
}

export function DebtForm({ accounts, today, onClose }: DebtFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState<NewDebtInput>(() => ({
    ...newDebtTransfer(accounts),
    name: "",
    currency: accounts[0]?.currency ?? "IRR",
    direction: "lent",
    moved: false,
    occurredOn: today,
  }));
  const [errors, setErrors] = useState<NewDebtErrors>({});
  const { mutate, pending, error } = useMutation();
  const change = (part: Partial<NewDebtInput>) =>
    setInput((current) => ({ ...current, ...part }));

  async function submit() {
    const { errors, body } = readNewDebt(input, accounts);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate({
      method: "POST",
      path: "/finance/accounts",
      body: { id, ...body },
      conflict: t.conflict,
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={input.name}
          onChange={(name) => change({ name })}
          error={errors.name}
          maxLength={100}
        />
        <SelectField
          label={t.direction}
          value={input.direction}
          onChange={(direction) => change({ direction })}
          options={DEBT_DIRECTIONS.map((value) => ({
            value,
            label: t.directionChoices[value],
          }))}
        />
        <SelectField
          label={t.currency}
          value={input.currency}
          onChange={(currency) => change({ currency })}
          hint={messages.accounts.currencyHint}
          options={CURRENCIES.map((value) => ({
            value,
            label: messages.currency[value],
          }))}
        />
        <AmountField
          label={t.amountOwed}
          currency={input.currency}
          value={input.amount}
          onChange={(amount) => change({ amount })}
          error={errors.amount}
        />
        <div>
          <CheckboxField
            label={t.moved[input.direction]}
            checked={input.moved}
            onChange={(moved) => change({ moved })}
          />
          <p className="text-sm text-subtle">
            {input.moved ? t.movedHint : t.notMovedHint}
          </p>
        </div>
        {input.moved && (
          <>
            <DebtTransferFields
              input={input}
              onChange={change}
              currency={input.currency}
              isOutgoing={input.direction === "lent"}
              accounts={accounts}
              errors={errors}
            />
            <JalaliDateField
              label={messages.transactions.date}
              value={input.occurredOn}
              onChange={(occurredOn) => change({ occurredOn })}
            />
          </>
        )}
      </Form>
    </Dialog>
  );
}
