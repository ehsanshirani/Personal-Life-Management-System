import Link from "next/link";
import { tasksHref } from "@/modules/tasks/href";
import {
  formatReminderDetails,
  type Reminder,
} from "@plms/shared/reminders/types";

export function ReminderText({ reminder }: { reminder: Reminder }) {
  const { source, startOn } = reminder;
  const isTask = source.type === "task";
  return (
    <div className="min-w-0 flex-1 basis-48">
      <Link
        href={isTask ? tasksHref("open") : `/calendar?day=${startOn}`}
        className="font-medium wrap-anywhere hover:underline"
      >
        {source.title}
      </Link>
      <p className="text-sm text-subtle">{formatReminderDetails(reminder)}</p>
    </div>
  );
}
