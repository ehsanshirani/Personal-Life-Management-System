import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatOccasion,
  occasionsOn,
} from "@plms/shared/calendar/occasions/occasions";
import messages from "@plms/shared/messages";

/** The holidays and occasions under the date of a day, if it has any. */
export function DayOccasions({ day }: { day: IsoDate }) {
  const occasions = occasionsOn(day);
  if (occasions.length === 0) return null;

  return (
    <div className="text-sm text-subtle">
      <ul>
        {occasions.map((occasion) => (
          <li
            key={occasion.id}
            className={occasion.holiday ? "font-medium text-holiday" : ""}
          >
            {formatOccasion(occasion)}
          </li>
        ))}
      </ul>
      {occasions.some(({ estimated }) => estimated) && (
        <p>{messages.occasions.canMove}</p>
      )}
    </div>
  );
}
