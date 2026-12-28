"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { PlannedTransaction } from "@plms/shared/finance/planned";
import {
  readMoney,
  toMoneyInput,
  type MoneyErrors,
} from "@plms/shared/finance/transaction-input";
import type { Account, Category } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import {
  checkUntil,
  readRecurrence,
  RecurrenceFields,
  toRecurrenceInput,
} from "@/modules/calendar/recurrence-fields";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import { MoneyFields } from "./money-fields";

const t = messages.planned;

interface PlannedFormProps {
  planned?: PlannedTransaction;
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
  onClose: () => void;
}

export function PlannedForm({
  planned,
  accounts,
  categories,
  today,
  onClose,
}: PlannedFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(planned?.title ?? "");
  const [money, setMoney] = useState(() => toMoneyInput(accounts, planned));
  const shownOn = planned ? (planned.nextOn ?? planned.startOn) : today;
  const [dueOn, setDueOn] = useState(shownOn);
  const [repeat, setRepeat] = useState(() =>
    toRecurrenceInput("jalali", planned?.recurrence),
  );
  const [reminders, setReminders] = useState(planned?.reminders ?? []);
  const [errors, setErrors] = useState<
    MoneyErrors & { title?: string; until?: string }
  >({});
  const { mutate, pending, error } = useMutation();

  async function submit() {
    // An unchanged date keeps the first one, from which the rule counts. The
    // 31st would otherwise become the 30th after a shorter month.
    const startOn = planned && dueOn === shownOn ? planned.startOn : dueOn;
    const { errors: moneyErrors, body } = readMoney(money, accounts);
    const until = checkUntil(repeat, startOn);
    setErrors({
      ...moneyErrors,
      ...(!title.trim() && { title: messages.errors.required }),
      ...(until && { until }),
    });
    if (!body || !title.trim() || until) return;

    const fields = {
      ...body,
      title,
      startOn,
      recurrence: readRecurrence(repeat),
      reminders,
    };
    const saved = planned
      ? await mutate({
          method: "PUT",
          path: `/finance/planned/${planned.id}`,
          body: fields,
        })
      : await mutate({
          method: "POST",
          path: "/finance/planned",
          body: { id: newId, ...fields },
          conflict: t.conflict,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={planned ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={title}
          onChange={setTitle}
          error={errors.title}
          maxLength={200}
        />
        <MoneyFields
          input={money}
          onChange={setMoney}
          stored={planned}
          accounts={accounts}
          categories={categories}
          errors={errors}
        />
        <div>
          <JalaliDateField
            label={planned?.nextOn ? t.nextOn : t.dueOn}
            value={dueOn}
            onChange={setDueOn}
          />
          {planned?.recurrence && (
            <p className="mt-1.5 text-sm text-subtle">{t.nextOnHint}</p>
          )}
        </div>
        <RecurrenceFields
          value={repeat}
          onChange={setRepeat}
          startOn={dueOn}
          error={errors.until}
        />
        <ReminderField allDay value={reminders} onChange={setReminders} />
      </Form>
    </Dialog>
  );
}
