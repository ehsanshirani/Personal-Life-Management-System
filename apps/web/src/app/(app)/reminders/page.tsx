import type { Metadata } from "next";
import messages from "@plms/shared/messages";
import { DueReminders } from "@/modules/reminders/components/due-reminders";
import { ReminderText } from "@/modules/reminders/components/reminder-text";
import { getReminders } from "@/modules/reminders/queries";
import { formatInstant } from "@plms/shared/reminders/types";
import { PageFrame } from "@/shared/components/page-frame";
import { card } from "@/shared/components/styles";

const t = messages.reminders;

export const metadata: Metadata = { title: t.title };

export default function RemindersPage() {
  return (
    <PageFrame title={t.title}>
      <Reminders />
    </PageFrame>
  );
}

async function Reminders() {
  const { due, upcoming } = await getReminders();

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="due">
        <h2 id="due" className="mb-3 text-lg font-bold">
          {t.due}
        </h2>
        <DueReminders reminders={due} />
      </section>

      <section aria-labelledby="upcoming">
        <h2 id="upcoming" className="mb-3 text-lg font-bold">
          {t.upcoming}
        </h2>
        {upcoming.length === 0 ? (
          <p className={`${card} p-8 text-center text-subtle`}>
            {t.emptyUpcoming}
          </p>
        ) : (
          <ul className={`${card} divide-y divide-border`}>
            {upcoming.map((reminder) => (
              <li
                key={reminder.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
              >
                <ReminderText reminder={reminder} />
                <p className="text-sm text-subtle">
                  {t.remindAt}: {formatInstant(reminder.remindAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
