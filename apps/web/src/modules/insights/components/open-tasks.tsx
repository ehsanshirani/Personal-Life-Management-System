import Link from "next/link";
import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import type { TaskInsights } from "@plms/shared/insights/task-weeks";
import { TASK_PRIORITIES } from "@plms/shared/tasks/types";
import { tasksHref } from "@/modules/tasks/href";
import { card } from "@/shared/components/styles";

const t = messages.insights;

/** Undated tasks have no view of their own. They are the last ones of the open view. */
const COUNTS = [
  { key: "total", label: messages.tasks.views.open, href: tasksHref("open") },
  {
    key: "overdue",
    label: messages.tasks.views.overdue,
    href: tasksHref("overdue"),
  },
  { key: "undated", label: t.undated, href: tasksHref("open") },
] as const;

export function OpenTasks({ open }: { open: TaskInsights["open"] }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-3 gap-3">
        {COUNTS.map(({ key, label, href }) => (
          <li key={key}>
            <Link
              href={href}
              className={`${card} flex h-full flex-col p-3 transition-colors hover:bg-muted sm:p-4`}
            >
              <span className="mb-1 text-sm text-primary underline underline-offset-4">
                {label}
              </span>
              <span className="mt-auto text-xl font-bold">
                {toPersianDigits(open[key])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {open.total > 0 && (
        <div className={`${card} grid gap-6 p-4 sm:grid-cols-2`}>
          <Distribution
            title={t.byStatus}
            items={(["todo", "in_progress"] as const).map((status) => ({
              label: messages.tasks.statuses[status],
              count: open.byStatus[status],
            }))}
          />
          <Distribution
            title={t.byPriority}
            items={TASK_PRIORITIES.map((priority) => ({
              label: messages.tasks.priorities[priority],
              count: open.byPriority[priority],
            }))}
          />
        </div>
      )}
    </div>
  );
}

interface DistributionProps {
  title: string;
  items: { label: string; count: number }[];
}

/** Counts, because a percentage of a few tasks says less than their number. */
function Distribution({ title, items }: DistributionProps) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-medium text-subtle">{title}</h4>
      <dl className="flex flex-col gap-1 text-sm">
        {items.map(({ label, count }) => (
          <div key={label} className="flex justify-between gap-4">
            <dt>{label}</dt>
            <dd className="font-medium tabular-nums">
              {toPersianDigits(count)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
