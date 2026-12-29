import messages from "../../messages/fa.json";
import { addDays } from "../calendar-system";
import { fromIsoDate, type IsoDate } from "../jalali";
import { lunarDate } from "../lunar";
import { IRAN, type OccasionId } from "./iran";

export interface Occasion {
  id: OccasionId;
  name: string;
  holiday: boolean;
  /** Its lunar date is computed, so it can move by a day. */
  estimated: boolean;
}

const t = messages.occasions;

/** The holidays and occasions of a day in Iran, holidays first. */
export function occasionsOn(date: IsoDate): Occasion[] {
  if (date < IRAN.occasionsFrom) return [];
  const solar = fromIsoDate(date);
  const lunar = lunarDate(date);
  const isLastOfMonth = lunarDate(addDays(date, 1)).day === 1;

  const solarRules = IRAN.solar.filter(
    ({ month, day }) => month === solar.month && day === solar.day,
  );
  const lunarRules = IRAN.lunar.filter(
    ({ month, day }) =>
      month === lunar.month &&
      (day === "last" ? isLastOfMonth : day === lunar.day),
  );
  return [
    ...solarRules.map((rule) => ({ ...rule, estimated: false })),
    ...lunarRules.map((rule) => ({ ...rule, estimated: lunar.estimated })),
  ]
    .map(({ id, holiday, estimated }) => ({
      id,
      name: t.names[id],
      holiday,
      estimated,
    }))
    .sort((a, b) => Number(b.holiday) - Number(a.holiday));
}

/** The name, and in words that the day is a holiday. */
export function formatOccasion({ name, holiday }: Occasion): string {
  return holiday ? `${name} \u00b7 ${t.holiday}` : name;
}
