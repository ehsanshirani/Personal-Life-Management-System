import { today } from "@plms/shared/calendar/jalali";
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
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { View } from "react-native";
import { useMutation } from "@/api/use-mutation";
import { DateField } from "@/ui/date-field";
import { FormScreen, useCloseForm } from "@/ui/form-screen";
import { Text } from "@/ui/text";
import { AmountField } from "./amount-field";

const t = messages.planned;

interface RecordFormProps {
  planned: OpenPlanned;
  accounts: Account[];
}

/** Turns the next due date into a transaction. */
export function RecordForm({ planned, accounts }: RecordFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => randomUUID());
  const [input, setInput] = useState<RecordInput>(() => {
    const { amount, toAmount } = toMoneyInput(accounts, planned);
    return { amount, toAmount, occurredOn: today() };
  });
  const [errors, setErrors] = useState<{ amount?: string; toAmount?: string }>(
    {},
  );
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();
  const change = (part: Partial<RecordInput>) =>
    setInput((current) => ({ ...current, ...part }));

  async function submit() {
    const { errors, body } = readRecord(input, planned, accounts);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate(
      {
        method: "POST",
        path: `/finance/planned/${planned.id}/record`,
        body: { id, ...body },
      },
      { conflict: t.settled },
    );
    if (saved) closeForm();
  }

  return (
    <FormScreen
      title={t.recordTitle}
      pending={pending}
      error={error}
      onSubmit={submit}
    >
      <View>
        <Text weight="medium">{planned.title}</Text>
        <Text size="small" color="subtle">
          {formatPlannedDetails(planned, accounts)}
        </Text>
      </View>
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
      <DateField
        label={t.occurredOn}
        value={input.occurredOn}
        onChange={(occurredOn) => change({ occurredOn })}
      />
    </FormScreen>
  );
}
