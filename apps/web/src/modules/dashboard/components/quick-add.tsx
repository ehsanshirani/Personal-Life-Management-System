"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { EventForm } from "@/modules/events/components/event-form";
import { TransactionForm } from "@/modules/finance/components/transaction-form";
import type { Account, Category } from "@plms/shared/finance/types";
import { NoteForm } from "@/modules/notes/components/note-form";
import { TaskForm } from "@/modules/tasks/components/task-form";
import { secondaryButton } from "@/shared/components/styles";

interface QuickAddProps {
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
}

export function QuickAdd({ accounts, categories, today }: QuickAddProps) {
  const [open, setOpen] = useState<"transaction" | "task" | "event" | "note">();
  const close = () => setOpen(undefined);
  // A transaction needs an account.
  const canAddTransaction = accounts.some((account) => !account.archived);

  return (
    <div
      role="group"
      aria-label={messages.dashboard.quickAdd}
      className="flex flex-wrap gap-2"
    >
      {canAddTransaction && (
        <button
          type="button"
          className={secondaryButton}
          onClick={() => setOpen("transaction")}
        >
          {messages.transactions.new}
        </button>
      )}
      <button
        type="button"
        className={secondaryButton}
        onClick={() => setOpen("task")}
      >
        {messages.tasks.new}
      </button>
      <button
        type="button"
        className={secondaryButton}
        onClick={() => setOpen("event")}
      >
        {messages.events.new}
      </button>
      <button
        type="button"
        className={secondaryButton}
        onClick={() => setOpen("note")}
      >
        {messages.notes.new}
      </button>

      {open === "transaction" && (
        <TransactionForm
          accounts={accounts}
          categories={categories}
          today={today}
          onClose={close}
        />
      )}
      {open === "task" && (
        <TaskForm defaultDueOn={today} today={today} onClose={close} />
      )}
      {open === "event" && (
        <EventForm day={today} system="jalali" onClose={close} />
      )}
      {open === "note" && <NoteForm onClose={close} />}
    </div>
  );
}
