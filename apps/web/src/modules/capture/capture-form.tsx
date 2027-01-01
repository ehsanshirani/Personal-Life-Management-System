"use client";

import type { IsoDate } from "@plms/shared/calendar/jalali";
import { toEventInput, toTransactionInput } from "@plms/shared/capture/prefill";
import type { Capture } from "@plms/shared/capture/types";
import type { Account, Category } from "@plms/shared/finance/types";
import { EventForm } from "@/modules/events/components/event-form";
import { TransactionForm } from "@/modules/finance/components/transaction-form";
import { NoteForm } from "@/modules/notes/components/note-form";
import { TaskForm } from "@/modules/tasks/components/task-form";

interface CaptureFormProps {
  capture: Capture;
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
  onSaved: () => void;
  onClose: () => void;
}

/** The usual form of the kind, filled in. */
export function CaptureForm({
  capture,
  accounts,
  categories,
  today,
  ...callbacks
}: CaptureFormProps) {
  switch (capture.kind) {
    case "expense":
    case "income":
      return (
        <TransactionForm
          initial={toTransactionInput(capture, accounts, today)}
          accounts={accounts}
          categories={categories}
          today={today}
          {...callbacks}
        />
      );
    case "task":
      return (
        <TaskForm
          defaultTitle={capture.title}
          defaultDueOn={capture.date}
          today={today}
          {...callbacks}
        />
      );
    case "event":
      return (
        <EventForm
          initial={toEventInput(capture, today)}
          day={today}
          system="jalali"
          {...callbacks}
        />
      );
    case "note":
      return <NoteForm defaultTitle={capture.title} {...callbacks} />;
  }
}
