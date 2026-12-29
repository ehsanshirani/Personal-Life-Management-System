interface ChartLegendProps {
  /** The fill is the same set of classes as in the chart. */
  items: { key: string; label: string; fill: string }[];
}

export function ChartLegend({ items }: ChartLegendProps) {
  return (
    <ul className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {items.map(({ key, label, fill }) => (
        <li key={key} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`size-3 rounded-sm border-2 forced-color-adjust-none ${fill}`}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}
