import Link from "next/link";
import messages from "@/messages/fa.json";
import { formatDate } from "@/modules/calendar/jalali";
import { formatTime } from "@/modules/events/types";
import { tasksHref } from "@/modules/tasks/types";
import type { Reminder } from "../types";

const t = messages.reminders;

export function ReminderText({ reminder }: { reminder: Reminder }) {
  const { source, startOn, endOn } = reminder;
  const isTask = source.type === "task";
  return (
    <div className="min-w-0 flex-1 basis-48">
      <Link
        href={isTask ? tasksHref("open") : `/calendar?day=${startOn}`}
        className="font-medium wrap-anywhere hover:underline"
      >
        {source.title}
      </Link>
      <p className="text-sm text-subtle">
        {isTask
          ? `${t.taskDue}: ${formatDate(startOn)}`
          : [
              // An event over several days has its dates in the time text.
              startOn === endOn && formatDate(startOn),
              formatTime(reminder),
            ]
              .filter(Boolean)
              .join(" · ")}
      </p>
    </div>
  );
}
