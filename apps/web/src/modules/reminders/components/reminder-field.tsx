"use client";

import messages from "@plms/shared/messages";
import { CheckboxField } from "@/shared/components/form";
import {
  ALL_DAY_REMINDERS,
  formatOffset,
  TIMED_REMINDERS,
} from "@plms/shared/reminders/types";

interface ReminderFieldProps {
  /** Minutes before the start. */
  value: number[];
  allDay: boolean;
  onChange: (value: number[]) => void;
}

export function ReminderField({ value, allDay, onChange }: ReminderFieldProps) {
  const presets = allDay ? ALL_DAY_REMINDERS : TIMED_REMINDERS;
  // Another client may have saved a time that is not a preset.
  const options = [...new Set([...presets, ...value])].sort((a, b) => a - b);

  return (
    <fieldset>
      <legend className="text-sm font-medium">
        {messages.reminders.field}
      </legend>
      <div className="grid sm:grid-cols-2 sm:gap-x-4">
        {options.map((minutes) => (
          <CheckboxField
            key={minutes}
            label={formatOffset(minutes, allDay)}
            checked={value.includes(minutes)}
            onChange={(checked) =>
              onChange(
                checked
                  ? [...value, minutes]
                  : value.filter((item) => item !== minutes),
              )
            }
          />
        ))}
      </div>
    </fieldset>
  );
}
