"use client";

import {
  CALENDAR_SYSTEMS,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import {
  FREQUENCIES,
  isCalendarDependent,
  type Frequency,
  type Recurrence,
} from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { SelectField } from "@/shared/components/form";
import { OptionalJalaliDateField } from "./jalali-date-field";

const t = messages.events;
const INTERVALS = Array.from({ length: 12 }, (_, index) => index + 1);

/** The other choices stay while the user tries "none". */
export type RecurrenceInput = Omit<Recurrence, "frequency"> & {
  frequency: Frequency | "none";
};

/** The calendar is the one suggested for a new monthly or yearly rule. */
export function toRecurrenceInput(
  calendar: CalendarSystem,
  recurrence?: Recurrence | null,
): RecurrenceInput {
  return (
    recurrence ?? { frequency: "none", interval: 1, calendar, until: null }
  );
}

export function readRecurrence(input: RecurrenceInput): Recurrence | null {
  const { frequency } = input;
  return frequency === "none" ? null : { ...input, frequency };
}

export function checkUntil(
  input: RecurrenceInput,
  startOn: IsoDate,
): string | false {
  const until = readRecurrence(input)?.until;
  return Boolean(until && until < startOn) && t.untilBeforeStart;
}

interface RecurrenceFieldsProps {
  value: RecurrenceInput;
  onChange: (value: RecurrenceInput) => void;
  startOn: IsoDate;
  error?: string;
}

export function RecurrenceFields({
  value,
  onChange,
  startOn,
  error,
}: RecurrenceFieldsProps) {
  const { frequency, interval, calendar, until } = value;
  const change = (part: Partial<RecurrenceInput>) =>
    onChange({ ...value, ...part });

  return (
    <>
      <SelectField
        label={t.repeat}
        value={frequency}
        onChange={(frequency) => change({ frequency })}
        options={[
          { value: "none", label: t.noRepeat },
          ...FREQUENCIES.map((value) => ({
            value,
            label: t.frequencies[value],
          })),
        ]}
      />
      {frequency !== "none" && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label={t.interval}
              value={String(interval)}
              onChange={(value) => change({ interval: Number(value) })}
              options={[...new Set([...INTERVALS, interval])].map((value) => ({
                value: String(value),
                label: `${toPersianDigits(value)} ${t.units[frequency]}`,
              }))}
            />
            {isCalendarDependent(frequency) && (
              <SelectField
                label={t.ruleCalendar}
                value={calendar}
                onChange={(calendar) => change({ calendar })}
                options={CALENDAR_SYSTEMS.map((value) => ({
                  value,
                  label: messages.calendar.systems[value],
                }))}
              />
            )}
          </div>
          <OptionalJalaliDateField
            label={t.lastDate}
            value={until}
            initial={startOn}
            onChange={(until) => change({ until })}
          />
          <p role="alert" className="text-sm text-danger empty:hidden">
            {error}
          </p>
        </>
      )}
    </>
  );
}
