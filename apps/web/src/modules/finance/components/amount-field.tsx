"use client";

import messages from "@plms/shared/messages";
import { TextField } from "@/shared/components/form";
import { parseAmount } from "@plms/shared/finance/money";
import type { Currency } from "@plms/shared/finance/types";
import { Money } from "./money";

interface AmountFieldProps {
  label: string;
  currency: Currency;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** Shows how the typed text was understood, so an extra zero is easy to notice. */
export function AmountField({ label, currency, ...field }: AmountFieldProps) {
  const amount = parseAmount(field.value, currency);
  return (
    <TextField
      {...field}
      numeric
      label={`${label} (${messages.currency[currency]})`}
      hint={amount !== null && <Money amount={amount} currency={currency} />}
    />
  );
}
