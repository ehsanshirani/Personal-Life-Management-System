"use client";

import messages from "@plms/shared/messages";
import {
  control,
  quietButton,
  secondaryButton,
} from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";
import {
  daysInMonth,
  fromIsoDate,
  toIsoDate,
  type IsoDate,
  type JalaliDate,
} from "@plms/shared/calendar/jalali";

const YEARS_AROUND = 10;

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

interface JalaliDateFieldProps {
  label: string;
  value: IsoDate;
  onChange: (value: IsoDate) => void;
}

export function JalaliDateField({
  label,
  value,
  onChange,
}: JalaliDateFieldProps) {
  const date = fromIsoDate(value);

  function change(part: Partial<JalaliDate>) {
    const next = { ...date, ...part };
    onChange(
      toIsoDate({ ...next, day: Math.min(next.day, daysInMonth(next)) }),
    );
  }

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
        <select
          aria-label={messages.calendar.day}
          className={control}
          value={date.day}
          onChange={(event) => change({ day: Number(event.target.value) })}
        >
          {range(1, daysInMonth(date)).map((day) => (
            <option key={day} value={day}>
              {toPersianDigits(day)}
            </option>
          ))}
        </select>
        <select
          aria-label={messages.calendar.month}
          className={control}
          value={date.month}
          onChange={(event) => change({ month: Number(event.target.value) })}
        >
          {messages.calendar.months.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label={messages.calendar.year}
          className={control}
          value={date.year}
          onChange={(event) => change({ year: Number(event.target.value) })}
        >
          {range(date.year - YEARS_AROUND, date.year + YEARS_AROUND).map(
            (year) => (
              <option key={year} value={year}>
                {toPersianDigits(year)}
              </option>
            ),
          )}
        </select>
      </div>
    </fieldset>
  );
}

interface OptionalJalaliDateFieldProps {
  label: string;
  value: IsoDate | null;
  /** The date to start from when the user adds one. */
  initial: IsoDate;
  onChange: (value: IsoDate | null) => void;
}

export function OptionalJalaliDateField({
  label,
  value,
  initial,
  onChange,
}: OptionalJalaliDateFieldProps) {
  if (value === null) {
    return (
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{label}</span>
        <button
          type="button"
          className={secondaryButton}
          aria-label={`${messages.calendar.setDate}: ${label}`}
          onClick={() => onChange(initial)}
        >
          {messages.calendar.setDate}
        </button>
      </div>
    );
  }
  return (
    <div>
      <JalaliDateField label={label} value={value} onChange={onChange} />
      <button
        type="button"
        className={quietButton}
        aria-label={`${messages.calendar.clearDate}: ${label}`}
        onClick={() => onChange(null)}
      >
        {messages.calendar.clearDate}
      </button>
    </div>
  );
}
