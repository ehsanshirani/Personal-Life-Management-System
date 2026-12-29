import messages from "@plms/shared/messages";
import { toPersianDigits } from "@plms/shared/digits";
import { formatWeek, type TaskWeek } from "@plms/shared/insights/task-weeks";

const t = messages.insights;

export function WeekTable({ weeks }: { weeks: TaskWeek[] }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="pb-2 text-start text-subtle">{t.lateNote}</caption>
      <thead>
        <tr className="border-b border-border text-subtle">
          <th scope="col" className="py-2 text-start font-medium">
            {messages.events.units.weekly}
          </th>
          <th scope="col" className="py-2 ps-2 text-end font-medium">
            {messages.tasks.views.done}
          </th>
          <th scope="col" className="py-2 ps-2 text-end font-medium">
            {t.late}
          </th>
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, index) => (
          <tr
            key={week.from}
            className="border-b border-border last:border-b-0"
          >
            <th scope="row" className="py-2 text-start font-medium">
              {formatWeek(week)}
              {index === weeks.length - 1 && (
                <span className="block text-xs font-normal text-subtle">
                  {t.currentWeek}
                </span>
              )}
            </th>
            <td className="ps-2 text-end">{toPersianDigits(week.completed)}</td>
            <td className="ps-2 text-end">{toPersianDigits(week.late)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
