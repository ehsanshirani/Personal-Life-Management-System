import messages from "@plms/shared/messages";
import { fromIsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { axisTicks } from "@plms/shared/finance/reports";
import {
  formatDay,
  formatWeek,
  type TaskWeek,
} from "@plms/shared/insights/task-weeks";
import { ChartLegend } from "@/shared/components/chart-legend";
import { ColumnChart } from "@/shared/components/column-chart";

const t = messages.insights;

/** The week that is not over is only outlined, so that it does not look like a drop. */
const FULL = "border-primary bg-primary";
const CURRENT = "border-primary bg-primary/20";

/** Each week is named by its first day. The table has the exact numbers. */
export function WeekChart({ weeks }: { weeks: TaskWeek[] }) {
  return (
    <div>
      <ChartLegend
        items={[
          { key: "full", label: t.fullWeeks, fill: FULL },
          { key: "current", label: t.currentWeek, fill: CURRENT },
        ]}
      />
      <ColumnChart
        label={t.completedChart}
        ticks={axisTicks(Math.max(...weeks.map(({ completed }) => completed)))}
        formatTick={toPersianDigits}
        axisWidth="w-6"
        columns={weeks.map((week, index) => {
          const { month, day } = fromIsoDate(week.from);
          return {
            key: week.from,
            bars: [
              {
                key: "completed",
                value: week.completed,
                fill: index === weeks.length - 1 ? CURRENT : FULL,
              },
            ],
            label: (
              <>
                <bdi dir="ltr" className="md:hidden">
                  {toPersianDigits(`${month}/${day}`)}
                </bdi>
                <span className="hidden md:inline">{formatDay(week.from)}</span>
              </>
            ),
            tooltip: (
              <>
                <p className="mb-1 font-bold">{formatWeek(week)}</p>
                <p>
                  <span className="text-subtle">
                    {messages.tasks.views.done}:
                  </span>{" "}
                  {toPersianDigits(week.completed)}
                </p>
                <p>
                  <span className="text-subtle">{t.late}:</span>{" "}
                  {toPersianDigits(week.late)}
                </p>
              </>
            ),
          };
        })}
      />
    </div>
  );
}
