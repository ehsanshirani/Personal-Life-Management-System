import { describe, expect, it } from "vitest";
import type { AgendaItem } from "@plms/shared/agenda/agenda";
import messages from "@plms/shared/messages";
import { countKinds, dayInfo, dayLabel } from "./day-info";

const NOWRUZ = "2026-03-21";
const FRIDAY = "2027-01-01";
const TUESDAY = "2026-12-29";

// Only the kind is read.
const items = (["task", "event", "task"] as const).map(
  (kind) => ({ kind }) as AgendaItem,
);

describe("dayInfo", () => {
  it("knows holidays, and that Friday is a day off", () => {
    expect(dayInfo(NOWRUZ)).toMatchObject({ isHoliday: true, isDayOff: true });
    expect(dayInfo(FRIDAY)).toMatchObject({ isHoliday: false, isDayOff: true });
    expect(dayInfo(TUESDAY)).toMatchObject({ isDayOff: false });
  });
});

describe("countKinds", () => {
  it("leaves out the kinds that the day does not have", () => {
    expect(countKinds(items)).toEqual([
      { kind: "event", count: 1 },
      { kind: "task", count: 2 },
    ]);
  });
});

describe("dayLabel", () => {
  it("names the occasion, the day off, and the number of items", () => {
    const { holiday, names } = messages.occasions;
    expect(dayLabel(NOWRUZ, "jalali", [])).toContain(names.nowruz);
    expect(dayLabel(FRIDAY, "gregorian", [])).toContain(holiday);
    const label = dayLabel(TUESDAY, "jalali", items);
    expect(label).not.toContain(holiday);
    expect(label).toContain(`\u06f2 ${messages.agenda.kinds.task}`);
  });
});
