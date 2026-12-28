"use client";

import messages from "@/messages/fa.json";
import { FormError } from "@/shared/components/dialog";
import { card, secondaryButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import type { Reminder } from "../types";
import { ReminderText } from "./reminder-text";

const t = messages.reminders;

export function DueReminders({ reminders }: { reminders: Reminder[] }) {
  const { mutate, pending, error } = useMutation();

  if (reminders.length === 0) {
    return (
      <p className={`${card} p-8 text-center text-subtle`}>{t.emptyDue}</p>
    );
  }
  return (
    <>
      <ul className={`${card} divide-y divide-border`}>
        {reminders.map((reminder) => (
          <li
            key={reminder.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
          >
            <ReminderText reminder={reminder} />
            <button
              type="button"
              className={secondaryButton}
              disabled={pending}
              aria-label={`${t.dismiss}: ${reminder.source.title}`}
              onClick={() =>
                mutate({
                  method: "POST",
                  path: `/reminders/${reminder.id}/dismiss`,
                  body: { through: reminder.remindAt },
                })
              }
            >
              {t.dismiss}
            </button>
          </li>
        ))}
      </ul>
      <FormError message={error} />
    </>
  );
}
