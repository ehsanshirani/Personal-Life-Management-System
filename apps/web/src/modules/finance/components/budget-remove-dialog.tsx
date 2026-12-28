"use client";

import {
  formatMonth,
  fromIsoDate,
  monthRange,
  type JalaliMonth,
} from "@plms/shared/calendar/jalali";
import type { Budget } from "@plms/shared/finance/budgets";
import messages from "@plms/shared/messages";
import { Dialog, FormError } from "@/shared/components/dialog";
import { dangerButton, secondaryButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";

const t = messages.budgets;

interface BudgetRemoveDialogProps {
  budget: Budget;
  name: string;
  /** The budget ends before this month. */
  month: JalaliMonth;
  onClose: () => void;
}

export function BudgetRemoveDialog({
  budget: { categoryId, currency, nextStartsOn },
  name,
  month,
  onClose,
}: BudgetRemoveDialogProps) {
  const { mutate, pending, error } = useMutation();

  async function remove() {
    const startsOn = monthRange(month).from;
    const saved = await mutate({
      method: "PUT",
      path: "/finance/budgets",
      body: { categoryId, currency, startsOn, amount: null },
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.removeTitle} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="font-medium wrap-anywhere">
          {name} ({messages.currency[currency]})
        </p>
        <p>{t.removeBody.replace("{month}", formatMonth(month))}</p>
        {nextStartsOn && (
          <p>
            {t.laterHint.replace(
              "{month}",
              formatMonth(fromIsoDate(nextStartsOn)),
            )}
          </p>
        )}
      </div>
      <FormError message={error} />
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={dangerButton}
          disabled={pending}
          onClick={remove}
        >
          {pending ? messages.common.deleting : messages.common.delete}
        </button>
        <button
          type="button"
          data-focus-first
          className={secondaryButton}
          onClick={onClose}
        >
          {messages.common.cancel}
        </button>
      </div>
    </Dialog>
  );
}
