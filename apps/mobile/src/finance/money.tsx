import { formatAmount } from "@plms/shared/finance/money";
import type { Currency } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import type { ComponentProps } from "react";
import { Text } from "@/ui/text";

/** By the type of a transaction. */
export const AMOUNT_COLOR = {
  income: "income",
  expense: "expense",
  transfer: "foreground",
} as const;

interface MoneyProps extends Omit<ComponentProps<typeof Text>, "children"> {
  amount: number;
  currency: Currency;
}

export function Money({ amount, currency, ...text }: MoneyProps) {
  // The isolate keeps a minus sign on the left of the number.
  return (
    <Text {...text}>
      {`\u2066${formatAmount(amount, currency)}\u2069 `}
      <Text size="small">{messages.currency[currency]}</Text>
    </Text>
  );
}
