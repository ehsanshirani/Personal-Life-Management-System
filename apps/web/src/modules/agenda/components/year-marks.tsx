import messages from "@plms/shared/messages";

/** A shape and not only a color. The offset keeps it visible around today. */
export const HOLIDAY_RING = "outline-1 outline-offset-1 outline-holiday";

/** Keeps its place when it is not visible, so that all days are equally high. */
export function ItemDot({ isVisible = true }: { isVisible?: boolean }) {
  return (
    <span
      aria-hidden
      className={`size-1.5 shrink-0 rounded-full bg-primary ${isVisible ? "" : "invisible"}`}
    />
  );
}

/** What the signs in the small months mean. */
export function YearLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-subtle">
      <li className="flex items-center gap-2">
        <ItemDot />
        {messages.calendar.hasItems}
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden
          className={`ms-0.5 size-3 rounded-full ${HOLIDAY_RING}`}
        />
        {messages.calendar.officialHoliday}
      </li>
    </ul>
  );
}
