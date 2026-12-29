import type { ReactNode } from "react";

interface Column {
  key: string;
  /** Side by side. The fill is a set of classes. */
  bars: { key: string; value: number; fill: string }[];
  label: ReactNode;
  tooltip: ReactNode;
}

interface ColumnChartProps {
  /** Says where the exact numbers are, because the chart is one image. */
  label: string;
  /** From 0 to at least the highest value. */
  ticks: number[];
  formatTick: (tick: number) => string;
  axisWidth: string;
  columns: Column[];
}

/** Time runs from right to left, like the text. */
export function ColumnChart({
  label,
  ticks,
  formatTick,
  axisWidth,
  columns,
}: ColumnChartProps) {
  const top = ticks[ticks.length - 1];
  const percent = (value: number) => `${(value / top) * 100}%`;

  return (
    <div
      role="img"
      aria-label={label}
      className="flex gap-2 text-xs text-subtle"
    >
      <div className={`relative h-48 shrink-0 ${axisWidth}`}>
        {ticks.map((tick) => (
          <span
            key={tick}
            style={{ bottom: percent(tick) }}
            className="absolute end-0 translate-y-1/2 whitespace-nowrap"
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>
      <div className="relative flex min-w-0 grow">
        <div className="absolute inset-x-0 top-0 h-48">
          {ticks.map((tick) => (
            <div
              key={tick}
              style={{ bottom: percent(tick) }}
              className="absolute inset-x-0 border-b border-border"
            />
          ))}
        </div>
        {columns.map((column, index) => (
          <div key={column.key} className="group relative min-w-0 flex-1">
            <div className="flex h-48 items-end justify-center gap-0.5 px-px group-hover:bg-muted/60">
              {column.bars.map(({ key, value, fill }) => (
                <div
                  key={key}
                  style={{ height: percent(value) }}
                  className={`max-w-6 flex-1 rounded-t forced-color-adjust-none ${
                    value > 0 ? `border-2 border-b-0 ${fill}` : ""
                  }`}
                />
              ))}
            </div>
            <p className="pt-2 text-center">{column.label}</p>
            {/* Opens to the side with more room, so that a phone never scrolls. */}
            <div
              className={`invisible absolute bottom-full z-10 mb-1 w-max rounded-lg border border-border bg-surface p-2 text-foreground group-hover:visible ${
                index < columns.length / 3 ? "start-0" : "end-0"
              }`}
            >
              {column.tooltip}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
