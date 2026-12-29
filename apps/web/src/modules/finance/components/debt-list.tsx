"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { isDebt, ownAccounts } from "@plms/shared/finance/accounts";
import {
  debtTotals,
  isOpenDebt,
  nextInstallment,
} from "@plms/shared/finance/debts";
import type {
  OpenPlanned,
  PlannedTransaction,
} from "@plms/shared/finance/planned";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { DeleteDialog, FormError } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { DebtForm } from "./debt-form";
import { DebtItem } from "./debt-item";
import { DebtNameForm } from "./debt-name-form";
import { DebtPaymentForm } from "./debt-payment-form";
import { DebtTotals } from "./debt-totals";
import { InstallmentsForm } from "./installments-form";
import { RecordForm } from "./record-form";

const t = messages.debts;

type OpenDialog =
  | { kind: "create" }
  | { kind: "pay" | "plan" | "edit" | "delete"; debt: Account }
  | { kind: "record"; installment: OpenPlanned }
  | null;

interface DebtListProps {
  /** All of them: a payment goes through a normal one. */
  accounts: Account[];
  planned: PlannedTransaction[];
  today: IsoDate;
}

export function DebtList({ accounts, planned, today }: DebtListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  const close = () => setDialog(null);
  const debts = accounts.filter(isDebt);
  const open = debts.filter(isOpenDebt);
  const closed = debts.filter((debt) => !isOpenDebt(debt));
  const own = ownAccounts(accounts);

  const button = (label: string, debt: Account, onClick: () => void) => (
    <button
      type="button"
      className={quietButton}
      disabled={pending}
      aria-label={`${label}: ${debt.name}`}
      onClick={onClick}
    >
      {label}
    </button>
  );

  const item = (debt: Account) => {
    const installment = nextInstallment(debt, planned);
    return (
      <DebtItem
        key={debt.id}
        debt={debt}
        installment={installment}
        accounts={accounts}
        today={today}
        onRecord={(installment) => setDialog({ kind: "record", installment })}
      >
        {isOpenDebt(debt) &&
          button(debt.balance > 0 ? t.receive : t.pay, debt, () =>
            setDialog({ kind: "pay", debt }),
          )}
        {isOpenDebt(debt) &&
          !installment &&
          button(t.plan, debt, () => setDialog({ kind: "plan", debt }))}
        {button(messages.common.edit, debt, () =>
          setDialog({ kind: "edit", debt }),
        )}
        {button(
          debt.archived ? messages.common.unarchive : messages.common.archive,
          debt,
          () =>
            mutate({
              method: "PATCH",
              path: `/finance/accounts/${debt.id}`,
              body: { archived: !debt.archived },
            }),
        )}
        {button(messages.common.delete, debt, () =>
          setDialog({ kind: "delete", debt }),
        )}
      </DebtItem>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-subtle">{t.description}</p>
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>
      <FormError message={error} />

      {open.length > 0 && <DebtTotals totals={debtTotals(debts)} />}
      {open.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>
          {debts.length === 0 ? t.empty : t.allSettled}
        </p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>{open.map(item)}</ul>
      )}
      {closed.length > 0 && (
        <details className={card}>
          <summary className="min-h-11 cursor-pointer rounded-xl p-3 font-medium">
            {t.closedTitle} ({toPersianDigits(closed.length)})
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {closed.map(item)}
          </ul>
        </details>
      )}

      {dialog?.kind === "create" && (
        <DebtForm accounts={own} today={today} onClose={close} />
      )}
      {dialog?.kind === "pay" && (
        <DebtPaymentForm
          debt={dialog.debt}
          accounts={own}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "plan" && (
        <InstallmentsForm
          debt={dialog.debt}
          accounts={own}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "record" && (
        <RecordForm
          planned={dialog.installment}
          accounts={accounts}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "edit" && (
        <DebtNameForm debt={dialog.debt} onClose={close} />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          conflict={t.deleteConflict}
          path={`/finance/accounts/${dialog.debt.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}
