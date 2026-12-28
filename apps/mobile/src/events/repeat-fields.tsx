import type { IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import type { RepeatInput } from "@plms/shared/events/event-input";
import { FREQUENCIES } from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { OptionalDateField } from "@/ui/date-field";
import { PickerField } from "@/ui/fields";

const t = messages.events;
const INTERVALS = Array.from({ length: 12 }, (_, index) => index + 1);

interface RepeatFieldsProps {
  value: RepeatInput;
  onChange: (value: RepeatInput) => void;
  startOn: IsoDate;
  error?: string;
}

export function RepeatFields({
  value,
  onChange,
  startOn,
  error,
}: RepeatFieldsProps) {
  const { frequency, interval, until } = value;
  const change = (part: Partial<RepeatInput>) =>
    onChange({ ...value, ...part });

  return (
    <>
      <PickerField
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
          <PickerField
            label={t.interval}
            value={interval}
            onChange={(interval) => change({ interval })}
            options={INTERVALS.map((value) => ({
              value,
              label: `${toPersianDigits(value)} ${t.units[frequency]}`,
            }))}
          />
          <OptionalDateField
            label={t.lastDate}
            value={until}
            initial={startOn}
            onChange={(until) => change({ until })}
            error={error}
          />
        </>
      )}
    </>
  );
}
