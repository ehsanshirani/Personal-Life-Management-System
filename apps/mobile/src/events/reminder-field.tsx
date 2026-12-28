import messages from "@plms/shared/messages";
import {
  ALL_DAY_REMINDERS,
  formatOffset,
  TIMED_REMINDERS,
} from "@plms/shared/reminders/types";
import { View } from "react-native";
import { CheckboxField, Field } from "@/ui/fields";

interface ReminderFieldProps {
  /** Minutes before the start. */
  value: number[];
  allDay: boolean;
  onChange: (value: number[]) => void;
}

export function ReminderField({ value, allDay, onChange }: ReminderFieldProps) {
  const options = allDay ? ALL_DAY_REMINDERS : TIMED_REMINDERS;
  return (
    <Field label={messages.reminders.field}>
      <View>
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
      </View>
    </Field>
  );
}
