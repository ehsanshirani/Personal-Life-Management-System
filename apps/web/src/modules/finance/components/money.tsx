import messages from "@/messages/fa.json";
import { formatAmount } from "../money";
import type { Currency } from "../types";

interface MoneyProps {
  amount: number;
  currency: Currency;
  className?: string;
}

export function Money({ amount, currency, className = "" }: MoneyProps) {
  return (
    <span className={`whitespace-nowrap ${className}`}>
      <bdi dir="ltr">{formatAmount(amount, currency)}</bdi>{" "}
      <span className="text-sm font-normal">{messages.currency[currency]}</span>
    </span>
  );
}
