import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { Money } from "./money";

/** Whose debt a form is about, and what is left of it. */
export function DebtRemaining({ debt }: { debt: Account }) {
  return (
    <div>
      <p className="font-medium wrap-anywhere">{debt.name}</p>
      <p className="text-sm text-subtle">
        {messages.debts.remaining}:{" "}
        <Money amount={Math.abs(debt.balance)} currency={debt.currency} />
      </p>
    </div>
  );
}
