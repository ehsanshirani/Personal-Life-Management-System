"use client";

import type { PlannedTransaction } from "@plms/shared/finance/planned";
import type { Currency } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { Money } from "@/modules/finance/components/money";
import { AMOUNT_COLOR } from "@/modules/finance/components/transaction-list";
import { useHiddenAmounts } from "../use-hidden-amounts";

interface PaymentAmountProps {
  planned: PlannedTransaction;
  currency: Currency;
}

export function PaymentAmount({ planned, currency }: PaymentAmountProps) {
  const hidden = useHiddenAmounts();
  if (hidden) {
    return (
      <span className="font-bold text-subtle">
        <span aria-hidden>••••</span>
        <span className="sr-only">{messages.agenda.amountHidden}</span>
      </span>
    );
  }
  // Until the choice is known, the amount keeps its place without being seen.
  return (
    <Money
      amount={planned.amount}
      currency={currency}
      className={`font-bold ${AMOUNT_COLOR[planned.type]} ${hidden === null ? "invisible" : ""}`}
    />
  );
}
