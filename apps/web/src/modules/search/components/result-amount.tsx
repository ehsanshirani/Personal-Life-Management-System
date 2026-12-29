"use client";

import messages from "@plms/shared/messages";
import { useHiddenAmounts } from "@/modules/agenda/use-hidden-amounts";
import { Money } from "@/modules/finance/components/money";
import { AMOUNT_COLOR } from "@/modules/finance/components/transaction-list";
import type { RowMoney } from "../result-rows";

export function ResultAmount({ money }: { money: RowMoney }) {
  const hidden = useHiddenAmounts();
  if (hidden) {
    return (
      <span className="font-bold text-subtle">
        <span aria-hidden>••••</span>
        <span className="sr-only">{messages.agenda.amountHidden}</span>
      </span>
    );
  }
  const { type, amount, currency, received } = money;
  // Until the choice is known, the amount keeps its place without being seen.
  return (
    <div
      className={`flex flex-col items-end ${hidden === null ? "invisible" : ""}`}
    >
      <Money
        amount={amount}
        currency={currency}
        className={`font-bold ${AMOUNT_COLOR[type]}`}
      />
      {received && (
        <span className="text-sm text-subtle">
          {messages.transactions.received} <Money {...received} />
        </span>
      )}
    </div>
  );
}
