import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { View } from "react-native";
import { Field, Picker, type Option } from "./fields";
import { Text } from "./text";

const { hour: HOUR, minute: MINUTE } = messages.reminders.units;
const MINUTE_STEP = 5;

const toOption = (value: string): Option<string> => ({
  value,
  label: toPersianDigits(value),
});
const options = (count: number, step: number) =>
  Array.from({ length: count / step }, (_, index) =>
    toOption(String(index * step).padStart(2, "0")),
  );
const hours = options(24, 1);
const minutes = options(60, MINUTE_STEP);

/** A time such as 17:42 that was not chosen here keeps its own minute. */
const minutesWith = (minute: string) =>
  minutes.some(({ value }) => value === minute)
    ? minutes
    : [...minutes, toOption(minute)].sort((a, b) =>
        a.value.localeCompare(b.value),
      );

interface TimeFieldProps {
  label: string;
  /** HH:MM */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const [hour, minute] = value.split(":");
  return (
    <Field label={label} error={error}>
      {/* Reversed, because a clock has its hour on the left. */}
      <View
        style={{ flexDirection: "row-reverse", alignItems: "center", gap: 8 }}
      >
        <View style={{ flex: 1 }}>
          <Picker
            label={`${label} (${HOUR})`}
            value={hour}
            options={hours}
            onChange={(hour) => onChange(`${hour}:${minute}`)}
          />
        </View>
        <Text>:</Text>
        <View style={{ flex: 1 }}>
          <Picker
            label={`${label} (${MINUTE})`}
            value={minute}
            options={minutesWith(minute)}
            onChange={(minute) => onChange(`${hour}:${minute}`)}
          />
        </View>
      </View>
    </Field>
  );
}
