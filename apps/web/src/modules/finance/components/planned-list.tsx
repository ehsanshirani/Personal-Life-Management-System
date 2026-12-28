"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate, type IsoDate } from "@plms/shared/calendar/jalali";
import {
  isOpen,
  type OpenPlanned,
  type PlannedTransaction,
} from "@plms/shared/finance/planned";
import type { Account, Category } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { DeleteDialog, Dialog } from "@/shared/components/dialog";
import { Form } from "@/shared/components/form";
import {
  card,
  primaryButton,
  quietButton,
  secondaryButton,
} from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { PlannedForm } from "./planned-form";
import { PlannedItem } from "./planned-item";
import { RecordForm } from "./record-form";

const t = messages.planned;

type OpenDialog =
  | { kind: "create" }
  | { kind: "edit" | "delete"; planned: PlannedTransaction }
  | { kind: "record" | "skip"; planned: OpenPlanned }
  | null;

interface PlannedListProps {
  planned: PlannedTransaction[];
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
}

export function PlannedList({
  planned,
  accounts,
  categories,
  today,
}: PlannedListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const open = planned.filter(isOpen);
  const finished = planned.filter((item) => !isOpen(item));

  if (!accounts.some((account) => !account.archived) && !planned.length) {
    return (
      <div className={`${card} flex flex-col items-center gap-4 p-8`}>
        <p>{messages.transactions.needAccount}</p>
        <Link href="/finance/accounts" className={primaryButton}>
          {messages.transactions.createAccount}
        </Link>
      </div>
    );
  }

  const changeButtons = (item: PlannedTransaction) => (
    <>
      <button
        type="button"
        className={quietButton}
        aria-label={`${messages.common.edit} ${item.title}`}
        onClick={() => setDialog({ kind: "edit", planned: item })}
      >
        {messages.common.edit}
      </button>
      <button
        type="button"
        className={quietButton}
        aria-label={`${messages.common.delete} ${item.title}`}
        onClick={() => setDialog({ kind: "delete", planned: item })}
      >
        {messages.common.delete}
      </button>
    </>
  );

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

      {open.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty}</p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {open.map((item) => (
            <PlannedItem
              key={item.id}
              planned={item}
              accounts={accounts}
              today={today}
            >
              <button
                type="button"
                className={secondaryButton}
                aria-label={`${t.record}: ${item.title}`}
                onClick={() => setDialog({ kind: "record", planned: item })}
              >
                {t.record}
              </button>
              <button
                type="button"
                className={quietButton}
                aria-label={`${t.skip}: ${item.title}`}
                onClick={() => setDialog({ kind: "skip", planned: item })}
              >
                {t.skip}
              </button>
              {changeButtons(item)}
            </PlannedItem>
          ))}
        </ul>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="finished">
          <h2 id="finished" className="mt-4 mb-3 text-lg font-bold">
            {t.finishedTitle}
          </h2>
          <ul className={`${card} divide-y divide-border`}>
            {finished.map((item) => (
              <PlannedItem
                key={item.id}
                planned={item}
                accounts={accounts}
                today={today}
              >
                {changeButtons(item)}
              </PlannedItem>
            ))}
          </ul>
        </section>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <PlannedForm
          planned={dialog.kind === "edit" ? dialog.planned : undefined}
          accounts={accounts}
          categories={categories}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "record" && (
        <RecordForm
          planned={dialog.planned}
          accounts={accounts}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "skip" && (
        <SkipDialog planned={dialog.planned} onClose={close} />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          path={`/finance/planned/${dialog.planned.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}

interface SkipDialogProps {
  planned: OpenPlanned;
  onClose: () => void;
}

function SkipDialog({ planned, onClose }: SkipDialogProps) {
  const { mutate, pending, error } = useMutation();

  async function submit() {
    const saved = await mutate({
      method: "POST",
      path: `/finance/planned/${planned.id}/skip`,
      body: { dueOn: planned.nextOn },
      conflict: t.settled,
    });
    if (saved) onClose();
  }

  return (
    <Dialog title={t.skipTitle} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        submitLabel={t.skip}
        pendingLabel={t.skipping}
        pending={pending}
        error={error}
      >
        <p className="font-medium wrap-anywhere">
          {planned.title}: {formatDate(planned.nextOn)}
        </p>
        <p>{t.skipBody}</p>
      </Form>
    </Dialog>
  );
}
