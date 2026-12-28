import {
  daysInMonth,
  fromIsoDate,
  toIsoDate,
  type IsoDate,
  type JalaliDate,
} from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { Field, Picker, type Option } from "./fields";

const YEARS_AROUND = 10;
const t = messages.calendar;

const numbers = (from: number, to: number): Option<number>[] =>
  Array.from({ length: to - from + 1 }, (_, index) => ({
    value: from + index,
    label: toPersianDigits(from + index),
  }));
const months = t.months.map((label, index) => ({ value: index + 1, label }));

interface DateFieldProps {
  label: string;
  value: IsoDate;
  onChange: (value: IsoDate) => void;
  error?: string;
  hint?: ReactNode;
}

/** A Jalali date. The value is Gregorian, as the API stores it. */
export function DateField({
  label,
  value,
  onChange,
  error,
  hint,
}: DateFieldProps) {
  const date = fromIsoDate(value);

  function change(part: Partial<JalaliDate>) {
    const next = { ...date, ...part };
    onChange(
      toIsoDate({ ...next, day: Math.min(next.day, daysInMonth(next)) }),
    );
  }

  return (
    <Field label={label} error={error} hint={hint}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Picker
            label={`${label} (${t.day})`}
            value={date.day}
            options={numbers(1, daysInMonth(date))}
            onChange={(day) => change({ day })}
          />
        </View>
        <View style={{ flex: 1.6 }}>
          <Picker
            label={`${label} (${t.month})`}
            value={date.month}
            options={months}
            onChange={(month) => change({ month })}
          />
        </View>
        <View style={{ flex: 1.2 }}>
          <Picker
            label={`${label} (${t.year})`}
            value={date.year}
            options={numbers(
              date.year - YEARS_AROUND,
              date.year + YEARS_AROUND,
            )}
            onChange={(year) => change({ year })}
          />
        </View>
      </View>
    </Field>
  );
}

interface OptionalDateFieldProps {
  label: string;
  value: IsoDate | null;
  /** The date to start from when the user adds one. */
  initial: IsoDate;
  onChange: (value: IsoDate | null) => void;
  error?: string;
}

export function OptionalDateField({
  label,
  value,
  initial,
  onChange,
  error,
}: OptionalDateFieldProps) {
  if (value === null) {
    return (
      <Field label={label}>
        <Button
          label={t.setDate}
          accessibilityLabel={`${t.setDate}: ${label}`}
          onPress={() => onChange(initial)}
        />
      </Field>
    );
  }
  return (
    <DateField
      label={label}
      value={value}
      onChange={onChange}
      error={error}
      hint={
        <Button
          variant="quiet"
          label={t.clearDate}
          accessibilityLabel={`${t.clearDate}: ${label}`}
          onPress={() => onChange(null)}
        />
      }
    />
  );
}
