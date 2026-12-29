import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatOccasion,
  occasionsOn,
} from "@plms/shared/calendar/occasions/occasions";
import messages from "@plms/shared/messages";
import { Text } from "@/ui/text";

/** The holidays and occasions under the heading of a day, if it has any. */
export function DayOccasions({ day }: { day: IsoDate }) {
  const occasions = occasionsOn(day);
  return (
    <>
      {occasions.map((occasion) => (
        <Text
          key={occasion.id}
          size="small"
          weight={occasion.holiday ? "medium" : "regular"}
          color={occasion.holiday ? "holiday" : "subtle"}
        >
          {formatOccasion(occasion)}
        </Text>
      ))}
      {occasions.some(({ estimated }) => estimated) && (
        <Text size="small" color="subtle">
          {messages.occasions.canMove}
        </Text>
      )}
    </>
  );
}
