import { parseAmount } from "@plms/shared/finance/money";
import type { Currency } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { TextField } from "@/ui/fields";
import { Money } from "./money";

interface AmountFieldProps {
  label: string;
  currency: Currency;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** Shows how the typed text was understood, so an extra zero is easy to notice. */
export function AmountField({
  label,
  currency,
  value,
  onChange,
  error,
}: AmountFieldProps) {
  const amount = parseAmount(value, currency);
  return (
    <TextField
      isLtr
      inputMode="decimal"
      label={`${label} (${messages.currency[currency]})`}
      value={value}
      onChangeText={onChange}
      error={error}
      hint={
        amount !== null && (
          <Money amount={amount} currency={currency} color="subtle" />
        )
      }
    />
  );
}
